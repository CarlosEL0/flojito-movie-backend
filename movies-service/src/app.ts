// Archivo: src/app.ts
// Construye la app de Express. La levantan src/index.ts (local) y api/index.ts (Vercel).
// IMPORTANTE: dotenv DEBE cargarse ANTES de cualquier otro import
// porque los imports de ES modules se ejecutan antes que el código
import dotenv from 'dotenv';
dotenv.config();

// Ahora sí, el resto de imports
import express, { Application } from 'express';
import cors from 'cors';
import { moviesRouter } from './features/movies/movies.routes';
import { requireInternalKey } from './middleware/internal-key.middleware';

const app: Application = express();

// Middlewares Globales
app.use(express.json()); // Para parsear el body a JSON
app.use(cors()); // Seguridad CORS requerida por la rúbrica

// Health check
app.get('/health', (req, res) => {
    res.json({ success: true, service: 'movies-service', timestamp: new Date().toISOString() });
});

// Solo el API Gateway puede llamar a /api/*
app.use('/api', requireInternalKey);

// Montaje de Rutas
// Todas las rutas de películas tendrán el prefijo /api/movies
app.use('/api/movies', moviesRouter);

// Manejo de rutas no encontradas (404)
app.use((req, res) => {
    res.status(404).json({ success: false, message: 'Ruta no encontrada' });
});

export default app;
