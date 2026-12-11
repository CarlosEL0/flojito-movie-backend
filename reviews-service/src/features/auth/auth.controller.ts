// Archivo: src/features/auth/auth.controller.ts
import { Request, Response } from 'express';
import { AuthService } from './services/auth.service';
import { LoginDTO, RegisterDTO } from './dto/auth.dto';
import { getClientIp } from '../../utils/client-ip';

export class AuthController {
    static async login(req: Request, res: Response): Promise<void> {
        try {
            const { email, password } = req.body as LoginDTO;

            if (!email || !password) {
                res.status(400).json({ success: false, message: 'Email y contraseña son requeridos' });
                return;
            }

            const result = await AuthService.login({ email, password });

            if (!result.success) {
                res.status(401).json(result);
                return;
            }

            // Set httpOnly cookie
            res.cookie('token', result.data!.token, {
                httpOnly: true,
                secure: process.env.NODE_ENV === 'production',
                sameSite: 'lax',
                maxAge: 24 * 60 * 60 * 1000 // 24 horas
            });

            res.json(result);
        } catch (error) {
            console.error('[AuthController] Error en login:', error);
            res.status(500).json({ success: false, message: 'Error interno del servidor' });
        }
    }

    static async register(req: Request, res: Response): Promise<void> {
        try {
            const { email, password, fullName, privacyNoticeId } = req.body as RegisterDTO;
            const privacyAccepted = req.body?.privacyAccepted === true;

            if (!email || !password || !fullName?.trim()) {
                res.status(400).json({ success: false, message: 'Todos los campos son requeridos' });
                return;
            }

            if (!privacyAccepted || !privacyNoticeId) {
                res.status(400).json({ success: false, message: 'Debes leer y aceptar el Aviso de Privacidad para crear tu cuenta' });
                return;
            }

            if (password.length < 8) {
                res.status(400).json({ success: false, message: 'La contraseña debe tener al menos 8 caracteres' });
                return;
            }

            const result = await AuthService.register(
                { email, password, fullName, privacyNoticeId: Number(privacyNoticeId) },
                { ipAddress: getClientIp(req), userAgent: req.headers['user-agent'] }
            );

            if (!result.success) {
                res.status(400).json(result);
                return;
            }

            res.cookie('token', result.data!.token, {
                httpOnly: true,
                secure: process.env.NODE_ENV === 'production',
                sameSite: 'lax',
                maxAge: 24 * 60 * 60 * 1000
            });

            res.status(201).json(result);
        } catch (error) {
            console.error('[AuthController] Error en registro:', error);
            res.status(500).json({ success: false, message: 'Error interno del servidor' });
        }
    }

    static async logout(req: Request, res: Response): Promise<void> {
        res.clearCookie('token', {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax'
        });
        res.json({ success: true, message: 'Sesión cerrada correctamente' });
    }

    static async profile(req: Request, res: Response): Promise<void> {
        try {
            // El userId viene del middleware de autenticación
            const userId = (req as any).user?.userId;
            
            if (!userId) {
                res.status(401).json({ success: false, message: 'No autenticado' });
                return;
            }

            const result = await AuthService.getProfile(userId);
            res.json(result);
        } catch (error) {
            console.error('[AuthController] Error en profile:', error);
            res.status(500).json({ success: false, message: 'Error interno del servidor' });
        }
    }

    static async updateProfile(req: Request, res: Response): Promise<void> {
        try {
            const userId = (req as any).user?.userId;
            if (!userId) {
                res.status(401).json({ success: false, message: 'No autenticado' });
                return;
            }

            const { fullName, email } = req.body || {};
            const result = await AuthService.updateProfile(userId, { fullName, email });

            if (!result.success) {
                res.status(400).json(result);
                return;
            }

            // Renovar cookie con el token nuevo (contiene el email actualizado)
            res.cookie('token', result.data!.token, {
                httpOnly: true,
                secure: process.env.NODE_ENV === 'production',
                sameSite: 'lax',
                maxAge: 24 * 60 * 60 * 1000
            });

            res.json(result);
        } catch (error) {
            console.error('[AuthController] Error en updateProfile:', error);
            res.status(500).json({ success: false, message: 'Error interno del servidor' });
        }
    }

    static async changePassword(req: Request, res: Response): Promise<void> {
        try {
            const userId = (req as any).user?.userId;
            if (!userId) {
                res.status(401).json({ success: false, message: 'No autenticado' });
                return;
            }

            const { currentPassword, newPassword } = req.body || {};
            if (!currentPassword || !newPassword) {
                res.status(400).json({ success: false, message: 'Ambas contraseñas son requeridas' });
                return;
            }
            if (String(newPassword).length < 8) {
                res.status(400).json({ success: false, message: 'La nueva contraseña debe tener al menos 8 caracteres' });
                return;
            }

            const result = await AuthService.changePassword(userId, currentPassword, newPassword);
            res.status(result.success ? 200 : 400).json(result);
        } catch (error) {
            console.error('[AuthController] Error en changePassword:', error);
            res.status(500).json({ success: false, message: 'Error interno del servidor' });
        }
    }

    static async deleteAccount(req: Request, res: Response): Promise<void> {
        try {
            const userId = (req as any).user?.userId;
            if (!userId) {
                res.status(401).json({ success: false, message: 'No autenticado' });
                return;
            }

            const { password } = req.body || {};
            if (!password) {
                res.status(400).json({ success: false, message: 'Confirma con tu contraseña' });
                return;
            }

            const result = await AuthService.deleteAccount(userId, password);
            if (!result.success) {
                res.status(400).json(result);
                return;
            }

            res.clearCookie('token', {
                httpOnly: true,
                secure: process.env.NODE_ENV === 'production',
                sameSite: 'lax'
            });
            res.json(result);
        } catch (error) {
            console.error('[AuthController] Error en deleteAccount:', error);
            res.status(500).json({ success: false, message: 'Error interno del servidor' });
        }
    }
}