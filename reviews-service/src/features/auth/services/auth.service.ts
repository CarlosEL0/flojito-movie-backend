// Archivo: src/features/auth/services/auth.service.ts
import { PoolClient } from 'pg';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { query, getClient } from '../../../config/database';
import { envs } from '../../../config/envs';
import { LoginDTO, RegisterDTO, AuthResponseDTO, JWTPayload, ConsentAuditInfo } from '../dto/auth.dto';

export class AuthService {
    private static readonly SALT_ROUNDS = 10;

    static async login(credentials: LoginDTO): Promise<AuthResponseDTO> {
        const result = await query(
            `SELECT user_id, email, password_hash, full_name, role, is_active 
             FROM users WHERE email = $1`,
            [credentials.email.toLowerCase()]
        );

        if (result.rows.length === 0) {
            return { success: false, message: 'Credenciales inválidas' };
        }

        const user = result.rows[0];

        if (!user.is_active) {
            return { success: false, message: 'Cuenta desactivada' };
        }

        const validPassword = await bcrypt.compare(credentials.password, user.password_hash);
        if (!validPassword) {
            return { success: false, message: 'Credenciales inválidas' };
        }

        // Actualizar último login
        await query(
            `UPDATE users SET last_login_at = CURRENT_TIMESTAMP WHERE user_id = $1`,
            [user.user_id]
        );

        const token = this.generateToken({
            userId: user.user_id,
            email: user.email,
            role: user.role
        });

        return {
            success: true,
            data: {
                user: {
                    userId: user.user_id,
                    email: user.email,
                    fullName: user.full_name,
                    role: user.role
                },
                token
            }
        };
    }

    // Crea la cuenta y registra el consentimiento en UNA sola transacción:
    // no puede existir una cuenta sin la prueba de que aceptó el aviso vigente.
    static async register(data: RegisterDTO, audit: ConsentAuditInfo = {}): Promise<AuthResponseDTO> {
        const client = await getClient();
        try {
            await client.query('BEGIN');

            // Verificar si email existe
            const existing = await client.query(
                `SELECT user_id FROM users WHERE email = $1`,
                [data.email.toLowerCase()]
            );

            if (existing.rows.length > 0) {
                await client.query('ROLLBACK');
                return { success: false, message: 'El email ya está registrado' };
            }

            // Verificar que aceptó el aviso de privacidad VIGENTE
            const notice = await client.query(
                `SELECT notice_id FROM privacy_notices WHERE is_active = TRUE`
            );
            if (notice.rows.length === 0 || notice.rows[0].notice_id !== Number(data.privacyNoticeId)) {
                await client.query('ROLLBACK');
                return {
                    success: false,
                    message: 'El aviso de privacidad cambió. Recarga la página y acepta la versión vigente.'
                };
            }

            // Hashear contraseña
            const passwordHash = await bcrypt.hash(data.password, this.SALT_ROUNDS);

            // Crear usuario
            const result = await client.query(
                `INSERT INTO users (email, password_hash, full_name, role)
                 VALUES ($1, $2, $3, 'user')
                 RETURNING user_id, email, full_name, role`,
                [data.email.toLowerCase(), passwordHash, data.fullName.trim()]
            );

            // Registro inmutable del consentimiento (hora del servidor)
            await client.query(
                `INSERT INTO consent_logs (user_id, notice_id, accepted, ip_address, user_agent)
                 VALUES ($1, $2, TRUE, $3, $4)`,
                [result.rows[0].user_id, notice.rows[0].notice_id, audit.ipAddress || null, audit.userAgent || null]
            );

            await client.query('COMMIT');

            const user = result.rows[0];
            const token = this.generateToken({
                userId: user.user_id,
                email: user.email,
                role: user.role
            });

            return {
                success: true,
                data: {
                    user: {
                        userId: user.user_id,
                        email: user.email,
                        fullName: user.full_name,
                        role: user.role
                    },
                    token
                }
            };
        } catch (error) {
            await client.query('ROLLBACK');
            console.error('[AuthService] Error en registro:', error);
            return { success: false, message: 'Error al registrar usuario' };
        } finally {
            client.release();
        }
    }

    static async getProfile(userId: number): Promise<AuthResponseDTO> {
        const result = await query(
            `SELECT user_id, email, full_name, role, created_at, last_login_at
             FROM users WHERE user_id = $1 AND is_active = TRUE`,
            [userId]
        );

        if (result.rows.length === 0) {
            return { success: false, message: 'Usuario no encontrado' };
        }

        const user = result.rows[0];
        return {
            success: true,
            data: {
                user: {
                    userId: user.user_id,
                    email: user.email,
                    fullName: user.full_name,
                    role: user.role
                },
                token: '' // No se devuelve token en profile
            }
        };
    }

    // Actualizar nombre y/o email. Devuelve un token nuevo porque el email va dentro del JWT.
    static async updateProfile(userId: number, data: { fullName?: string; email?: string }): Promise<AuthResponseDTO> {
        const fullName = data.fullName?.trim();
        const email = data.email?.trim().toLowerCase();

        if (!fullName) {
            return { success: false, message: 'El nombre es requerido' };
        }
        if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            return { success: false, message: 'Ingresa un correo electrónico válido' };
        }

        const existing = await query(
            `SELECT user_id FROM users WHERE email = $1 AND user_id <> $2`,
            [email, userId]
        );
        if (existing.rows.length > 0) {
            return { success: false, message: 'Ese correo ya está registrado por otra cuenta' };
        }

        const result = await query(
            `UPDATE users SET full_name = $1, email = $2, updated_at = CURRENT_TIMESTAMP
             WHERE user_id = $3 AND is_active = TRUE
             RETURNING user_id, email, full_name, role`,
            [fullName, email, userId]
        );

        if (result.rows.length === 0) {
            return { success: false, message: 'Usuario no encontrado' };
        }

        const user = result.rows[0];
        return {
            success: true,
            message: 'Perfil actualizado correctamente',
            data: {
                user: {
                    userId: user.user_id,
                    email: user.email,
                    fullName: user.full_name,
                    role: user.role
                },
                token: this.generateToken({ userId: user.user_id, email: user.email, role: user.role })
            }
        };
    }

    static async changePassword(userId: number, currentPassword: string, newPassword: string): Promise<{ success: boolean; message: string }> {
        const result = await query(
            `SELECT password_hash FROM users WHERE user_id = $1 AND is_active = TRUE`,
            [userId]
        );
        if (result.rows.length === 0) {
            return { success: false, message: 'Usuario no encontrado' };
        }

        const valid = await bcrypt.compare(currentPassword, result.rows[0].password_hash);
        if (!valid) {
            return { success: false, message: 'La contraseña actual es incorrecta' };
        }

        const sameAsBefore = await bcrypt.compare(newPassword, result.rows[0].password_hash);
        if (sameAsBefore) {
            return { success: false, message: 'La nueva contraseña debe ser distinta de la actual' };
        }

        const newHash = await bcrypt.hash(newPassword, this.SALT_ROUNDS);
        await query(
            `UPDATE users SET password_hash = $1, updated_at = CURRENT_TIMESTAMP WHERE user_id = $2`,
            [newHash, userId]
        );

        return { success: true, message: 'Contraseña actualizada correctamente' };
    }

    // "Eliminar" cuenta: se borran los datos personales (anonimización) y se desactiva.
    // No se hace DELETE físico porque consent_logs es un registro de auditoría
    // (FK ON DELETE RESTRICT); el consentimiento queda ligado a un usuario anónimo.
    static async deleteAccount(userId: number, password: string): Promise<{ success: boolean; message: string }> {
        const result = await query(
            `SELECT password_hash FROM users WHERE user_id = $1 AND is_active = TRUE`,
            [userId]
        );
        if (result.rows.length === 0) {
            return { success: false, message: 'Usuario no encontrado' };
        }

        const valid = await bcrypt.compare(password || '', result.rows[0].password_hash);
        if (!valid) {
            return { success: false, message: 'La contraseña es incorrecta' };
        }

        const randomHash = await bcrypt.hash(`${Date.now()}-${Math.random()}`, this.SALT_ROUNDS);
        await query(
            `UPDATE users
             SET email = $1, full_name = NULL, password_hash = $2,
                 is_active = FALSE, updated_at = CURRENT_TIMESTAMP
             WHERE user_id = $3`,
            [`deleted-${userId}@deleted.local`, randomHash, userId]
        );

        return { success: true, message: 'Cuenta eliminada correctamente' };
    }

    static generateToken(payload: JWTPayload): string {
        return jwt.sign(payload, envs.JWT_SECRET, { expiresIn: envs.JWT_EXPIRES_IN as any });
    }

    static verifyToken(token: string): JWTPayload | null {
        try {
            return jwt.verify(token, envs.JWT_SECRET) as JWTPayload;
        } catch {
            return null;
        }
    }
}