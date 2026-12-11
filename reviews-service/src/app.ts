// Archivo: src/app.ts
// Construye la app de Express. La levantan src/index.ts (local) y api/index.ts (Vercel).
import express, { Application } from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import dotenv from 'dotenv';
import { envs } from './config/envs';
import { authRouter } from './features/auth/auth.routes';
import { privacyRouter } from './features/privacy/privacy.routes';
import { requireInternalKey } from './middleware/internal-key.middleware';

// Cargar variables de entorno ANTES de usar cualquier otra cosa
dotenv.config();

const app: Application = express();

// En local las peticiones llegan del API Gateway en localhost: confiar en su
// X-Forwarded-For para registrar la IP real del usuario en consent_logs.
// Desplegado, la IP llega en X-Client-IP (ver utils/client-ip.ts).
app.set('trust proxy', envs.TRUST_PROXY);

// Middlewares Globales
app.use(express.json());
app.use(cookieParser());
app.use(cors({
    origin: envs.FRONTEND_URL,
    credentials: true // Importante para cookies
}));

// Rutas de salud
app.get('/health', (req, res) => {
    res.json({ success: true, message: 'Reviews Service OK', timestamp: new Date().toISOString() });
});

// Solo el API Gateway puede llamar a /api/*
app.use('/api', requireInternalKey);

// Montaje de Rutas
app.use('/api/auth', authRouter);
app.use('/api/privacy', privacyRouter);

// Manejo de rutas no encontradas (404)
app.use((req, res) => {
    res.status(404).json({ success: false, message: 'Ruta no encontrada en Reviews Service' });
});

// Manejo global de errores
app.use((err: Error, req: express.Request, res: express.Response, next: express.NextFunction) => {
    console.error('[Reviews Service] Error no manejado:', err);
    res.status(500).json({ success: false, message: 'Error interno del servidor' });
});

export default app;
