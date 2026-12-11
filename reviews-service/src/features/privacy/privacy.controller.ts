// Archivo: src/features/privacy/privacy.controller.ts
import { Request, Response } from 'express';
import { PrivacyService } from './services/privacy.service';
import { AuthenticatedRequest } from '../../middleware/auth.middleware';
import { getClientIp } from '../../utils/client-ip';

export class PrivacyController {
    // Obtener aviso activo (público)
    static async getActiveNotice(req: Request, res: Response): Promise<void> {
        try {
            const notice = await PrivacyService.getActiveNotice();
            
            if (!notice) {
                res.status(404).json({ success: false, message: 'No hay aviso de privacidad activo' });
                return;
            }

            res.json({ success: true, data: notice });
        } catch (error) {
            console.error('[PrivacyController] Error al obtener aviso activo:', error);
            res.status(500).json({ success: false, message: 'Error interno del servidor' });
        }
    }

    // Obtener estado de privacidad del usuario autenticado
    static async getMyPrivacyStatus(req: AuthenticatedRequest, res: Response): Promise<void> {
        try {
            const userId = req.user?.userId;
            if (!userId) {
                res.status(401).json({ success: false, message: 'No autenticado' });
                return;
            }

            const status = await PrivacyService.getUserPrivacyStatus(userId);
            res.json({ success: true, data: status });
        } catch (error) {
            console.error('[PrivacyController] Error al obtener estado de privacidad:', error);
            res.status(500).json({ success: false, message: 'Error interno del servidor' });
        }
    }

    // Historial de consentimientos del usuario autenticado
    static async getMyConsents(req: AuthenticatedRequest, res: Response): Promise<void> {
        try {
            const userId = req.user?.userId;
            if (!userId) {
                res.status(401).json({ success: false, message: 'No autenticado' });
                return;
            }

            const consents = await PrivacyService.getUserConsentHistory(userId);
            res.json({ success: true, data: consents });
        } catch (error) {
            console.error('[PrivacyController] Error al obtener historial de consentimientos:', error);
            res.status(500).json({ success: false, message: 'Error interno del servidor' });
        }
    }

    // Aceptar aviso de privacidad
    static async acceptNotice(req: AuthenticatedRequest, res: Response): Promise<void> {
        try {
            const userId = req.user?.userId;
            if (!userId) {
                res.status(401).json({ success: false, message: 'No autenticado' });
                return;
            }

            const { noticeId, accepted } = req.body;

            if (!noticeId || accepted !== true) {
                res.status(400).json({ success: false, message: 'Debe aceptar el aviso de privacidad' });
                return;
            }

            const consent = await PrivacyService.recordConsent(
                { userId, noticeId, accepted: true },
                getClientIp(req),
                req.headers['user-agent']
            );

            res.json({ 
                success: true, 
                data: consent,
                message: 'Aviso de privacidad aceptado correctamente' 
            });
        } catch (error) {
            console.error('[PrivacyController] Error al aceptar aviso:', error);
            res.status(500).json({ success: false, message: 'Error interno del servidor' });
        }
    }

    // Admin: Listar todos los avisos
    static async getAllNotices(req: AuthenticatedRequest, res: Response): Promise<void> {
        try {
            const notices = await PrivacyService.getAllNotices();
            res.json({ success: true, data: notices });
        } catch (error) {
            console.error('[PrivacyController] Error al listar avisos:', error);
            res.status(500).json({ success: false, message: 'Error interno del servidor' });
        }
    }

    // Admin: Crear nuevo aviso
    static async createNotice(req: AuthenticatedRequest, res: Response): Promise<void> {
        try {
            const { versionCode, title, summaryText, contentText, lsmVideoUrl, effectiveDate, isActive } = req.body;
            const createdBy = req.user?.userId;

            if (!versionCode || !title || !summaryText || !contentText || !effectiveDate) {
                res.status(400).json({ success: false, message: 'Faltan campos requeridos' });
                return;
            }

            const notice = await PrivacyService.createNotice(
                { versionCode, title, summaryText, contentText, lsmVideoUrl, effectiveDate, isActive },
                createdBy!
            );

            res.status(201).json({ success: true, data: notice });
        } catch (error) {
            console.error('[PrivacyController] Error al crear aviso:', error);
            res.status(500).json({ success: false, message: 'Error interno del servidor' });
        }
    }
}