// Archivo: src/routes/auth.routes.ts
import { Router } from 'express';
import { loginProxy, registerProxy, logoutProxy, profileProxy, passwordProxy, accountProxy } from '../proxies/auth.proxy';

const router = Router();

// Rutas públicas de autenticación
router.post('/login', loginProxy);
router.post('/register', registerProxy);
router.post('/logout', logoutProxy);

// Rutas protegidas
router.get('/profile', profileProxy);
router.put('/profile', profileProxy);
router.put('/password', passwordProxy);
router.delete('/account', accountProxy);

export { router as gatewayAuthRouter };