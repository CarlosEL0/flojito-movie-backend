// Archivo: src/app.ts
// Construye la app de Express. La levantan src/index.ts (local) y api/index.ts (Vercel).
import express, { Application } from 'express';
import cors from 'cors';
import { envs } from './config/envs';
import { gatewayMoviesRouter } from './routes/movies.routes';
import { gatewayAuthRouter } from './routes/auth.routes';
import { gatewayPrivacyRouter } from './routes/privacy.routes';

const app: Application = express();

// Para obtener la IP real del usuario detrás del proxy de la plataforma
app.set('trust proxy', envs.TRUST_PROXY);

// Configuración estricta de CORS (Buena Práctica de Seguridad)
// Solo permitiremos peticiones que vengan de tu Frontend en Next.js
app.use(cors({
    origin: envs.FRONTEND_URL.split(',').map(o => o.trim()),
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    credentials: true
}));

app.use(express.json());

// Health check
app.get('/health', (req, res) => {
    res.json({ success: true, service: 'api-gateway', timestamp: new Date().toISOString() });
});

// Montaje de rutas del Gateway
app.use('/api/movies', gatewayMoviesRouter);
app.use('/api/auth', gatewayAuthRouter);
app.use('/api/privacy', gatewayPrivacyRouter);

// Manejo de rutas no encontradas (404)
app.use((req, res) => {
    res.status(404).json({ success: false, message: 'Ruta no encontrada en el Gateway' });
});

export default app;
