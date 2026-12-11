// Archivo: src/index.ts
// IMPORTANTE: dotenv DEBE cargarse ANTES de cualquier otro import
// porque los imports de ES modules se ejecutan antes que el código
import dotenv from 'dotenv';
dotenv.config();

// Ahora sí, el resto de imports
import express, { Application } from 'express';
import cors from 'cors';
import { moviesRouter } from './features/movies/movies.routes';

const app: Application = express();
const PORT = process.env.PORT || 4001;

// Middlewares Globales
app.use(express.json()); // Para parsear el body a JSON
app.use(cors()); // Seguridad CORS requerida por la rúbrica

// Health check (lo usa Railway para saber si el servicio está listo)
app.get('/health', (req, res) => {
    res.json({ success: true, service: 'movies-service', timestamp: new Date().toISOString() });
});

// Montaje de Rutas
// Todas las rutas de películas tendrán el prefijo /api/movies
app.use('/api/movies', moviesRouter);

// Manejo de rutas no encontradas (404)
app.use((req, res) => {
    res.status(404).json({ success: false, message: 'Ruta no encontrada' });
});

// Levantar el servidor
app.listen(PORT, () => {
    console.log(`🚀 Movies Service corriendo en http://localhost:${PORT}`);
});