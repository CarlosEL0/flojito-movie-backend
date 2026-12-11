// Archivo: src/features/privacy/privacy.routes.ts
import { Router } from 'express';
import { PrivacyController } from './privacy.controller';
import { authenticateToken, requireRole } from '../../middleware/auth.middleware';

const router = Router();

// Rutas públicas
router.get('/notice/active', PrivacyController.getActiveNotice);

// Rutas protegidas (usuario autenticado)
router.get('/status', authenticateToken, PrivacyController.getMyPrivacyStatus);
router.post('/accept', authenticateToken, PrivacyController.acceptNotice);
router.get('/consents', authenticateToken, PrivacyController.getMyConsents);

// Rutas de admin
router.get('/notices', authenticateToken, requireRole('admin'), PrivacyController.getAllNotices);
router.post('/notices', authenticateToken, requireRole('admin'), PrivacyController.createNotice);

export { router as privacyRouter };