// Archivo: src/features/privacy/services/privacy.service.ts
import { query, getClient } from '../../../config/database';
import { PrivacyNoticeDTO, ConsentDTO, ConsentLogDTO, PrivacyStatusDTO } from '../dto/privacy.dto';

export class PrivacyService {
    // Obtener aviso de privacidad activo
    static async getActiveNotice(): Promise<PrivacyNoticeDTO | null> {
        const result = await query(
            `SELECT notice_id, version_code, title, summary_text, content_text, 
                    lsm_video_url, effective_date, is_active
             FROM privacy_notices 
             WHERE is_active = TRUE`,
            []
        );

        if (result.rows.length === 0) return null;

        const n = result.rows[0];
        return {
            noticeId: n.notice_id,
            versionCode: n.version_code,
            title: n.title,
            summaryText: n.summary_text,
            contentText: n.content_text,
            lsmVideoUrl: n.lsm_video_url,
            effectiveDate: n.effective_date,
            isActive: n.is_active
        };
    }

    // Obtener aviso por ID
    static async getNoticeById(noticeId: number): Promise<PrivacyNoticeDTO | null> {
        const result = await query(
            `SELECT notice_id, version_code, title, summary_text, content_text, 
                    lsm_video_url, effective_date, is_active
             FROM privacy_notices 
             WHERE notice_id = $1`,
            [noticeId]
        );

        if (result.rows.length === 0) return null;

        const n = result.rows[0];
        return {
            noticeId: n.notice_id,
            versionCode: n.version_code,
            title: n.title,
            summaryText: n.summary_text,
            contentText: n.content_text,
            lsmVideoUrl: n.lsm_video_url,
            effectiveDate: n.effective_date,
            isActive: n.is_active
        };
    }

    // Obtener estado de privacidad del usuario
    static async getUserPrivacyStatus(userId: number): Promise<PrivacyStatusDTO> {
        const activeNotice = await this.getActiveNotice();
        
        if (!activeNotice) {
            return {
                hasAccepted: true, // Si no hay aviso activo, no se requiere consentimiento
                notice: null,
                consentLog: null
            };
        }

        const result = await query(
            `SELECT cl.consent_id, cl.user_id, cl.notice_id, cl.accepted, cl.accepted_at,
                    pn.version_code
             FROM consent_logs cl
             JOIN privacy_notices pn ON pn.notice_id = cl.notice_id
             WHERE cl.user_id = $1 AND cl.notice_id = $2`,
            [userId, activeNotice.noticeId]
        );

        const hasAccepted = result.rows.length > 0 && result.rows[0].accepted === true;

        let consentLog: ConsentLogDTO | null = null;
        if (result.rows.length > 0) {
            const cl = result.rows[0];
            consentLog = {
                consentId: cl.consent_id,
                userId: cl.user_id,
                noticeId: cl.notice_id,
                versionCode: cl.version_code,
                accepted: cl.accepted,
                acceptedAt: cl.accepted_at
            };
        }

        return {
            hasAccepted,
            notice: activeNotice,
            consentLog
        };
    }

    // Historial de consentimientos del usuario (más reciente primero)
    static async getUserConsentHistory(userId: number): Promise<ConsentLogDTO[]> {
        const result = await query(
            `SELECT cl.consent_id, cl.user_id, cl.notice_id, cl.accepted, cl.accepted_at,
                    pn.version_code
             FROM consent_logs cl
             JOIN privacy_notices pn ON pn.notice_id = cl.notice_id
             WHERE cl.user_id = $1
             ORDER BY cl.accepted_at DESC`,
            [userId]
        );

        return result.rows.map((cl: any) => ({
            consentId: cl.consent_id,
            userId: cl.user_id,
            noticeId: cl.notice_id,
            versionCode: cl.version_code,
            accepted: cl.accepted,
            acceptedAt: cl.accepted_at
        }));
    }

    // Registrar consentimiento
    static async recordConsent(data: ConsentDTO, ipAddress?: string, userAgent?: string): Promise<ConsentLogDTO> {
        const client = await getClient();
        try {
            await client.query('BEGIN');

            // Verificar que el aviso existe
            const notice = await this.getNoticeById(data.noticeId);
            if (!notice) {
                throw new Error('Aviso de privacidad no encontrado');
            }

            // Sólo se puede aceptar el aviso vigente
            if (!notice.isActive) {
                throw new Error('Sólo se puede aceptar el aviso de privacidad vigente');
            }

            // consent_logs es inmutable: si ya existe la aceptación de esta
            // versión, se conserva la original (no se sobrescribe).
            let result = await client.query(
                `INSERT INTO consent_logs (user_id, notice_id, accepted, ip_address, user_agent)
                 VALUES ($1, $2, $3, $4, $5)
                 ON CONFLICT (user_id, notice_id) DO NOTHING
                 RETURNING consent_id, user_id, notice_id, accepted, accepted_at`,
                [data.userId, data.noticeId, data.accepted, ipAddress || null, userAgent || null]
            );
            if (result.rows.length === 0) {
                result = await client.query(
                    `SELECT consent_id, user_id, notice_id, accepted, accepted_at
                     FROM consent_logs WHERE user_id = $1 AND notice_id = $2`,
                    [data.userId, data.noticeId]
                );
            }

            await client.query('COMMIT');

            const cl = result.rows[0];
            return {
                consentId: cl.consent_id,
                userId: cl.user_id,
                noticeId: cl.notice_id,
                versionCode: notice.versionCode,
                accepted: cl.accepted,
                acceptedAt: cl.accepted_at
            };
        } catch (error) {
            await client.query('ROLLBACK');
            throw error;
        } finally {
            client.release();
        }
    }

    // Obtener todos los avisos (para admin)
    static async getAllNotices(): Promise<PrivacyNoticeDTO[]> {
        const result = await query(
            `SELECT notice_id, version_code, title, summary_text, content_text, 
                    lsm_video_url, effective_date, is_active
             FROM privacy_notices 
             ORDER BY created_at DESC`,
            []
        );

        return result.rows.map((n: any) => ({
            noticeId: n.notice_id,
            versionCode: n.version_code,
            title: n.title,
            summaryText: n.summary_text,
            contentText: n.content_text,
            lsmVideoUrl: n.lsm_video_url,
            effectiveDate: n.effective_date,
            isActive: n.is_active
        }));
    }

    // Crear nueva versión de aviso (admin)
    static async createNotice(data: Omit<PrivacyNoticeDTO, 'noticeId'>, createdBy: number): Promise<PrivacyNoticeDTO> {
        const client = await getClient();
        try {
            await client.query('BEGIN');

            // Si se marca como activo, desactivar el anterior
            if (data.isActive) {
                await client.query(
                    `UPDATE privacy_notices SET is_active = FALSE WHERE is_active = TRUE`
                );
            }

            const result = await client.query(
                `INSERT INTO privacy_notices (version_code, title, summary_text, content_text, lsm_video_url, effective_date, is_active, created_by)
                 VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
                 RETURNING notice_id, version_code, title, summary_text, content_text, lsm_video_url, effective_date, is_active`,
                [data.versionCode, data.title, data.summaryText, data.contentText, data.lsmVideoUrl, data.effectiveDate, data.isActive, createdBy]
            );

            await client.query('COMMIT');

            const n = result.rows[0];
            return {
                noticeId: n.notice_id,
                versionCode: n.version_code,
                title: n.title,
                summaryText: n.summary_text,
                contentText: n.content_text,
                lsmVideoUrl: n.lsm_video_url,
                effectiveDate: n.effective_date,
                isActive: n.is_active
            };
        } catch (error) {
            await client.query('ROLLBACK');
            throw error;
        } finally {
            client.release();
        }
    }
}