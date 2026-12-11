// Archivo: src/routes/privacy.routes.ts
import { Router } from 'express';
import { 
    getActiveNoticeProxy, 
    getPrivacyStatusProxy, 
    acceptNoticeProxy,
    getConsentsProxy,
    getAllNoticesProxy,
    createNoticeProxy
} from '../proxies/privacy.proxy';

const router = Router();

// Rutas públicas
router.get('/notice/active', getActiveNoticeProxy);

// Rutas protegidas (usuario autenticado)
router.get('/status', getPrivacyStatusProxy);
router.post('/accept', acceptNoticeProxy);
router.get('/consents', getConsentsProxy);

// Rutas de admin
router.get('/notices', getAllNoticesProxy);
router.post('/notices', createNoticeProxy);

export { router as gatewayPrivacyRouter };