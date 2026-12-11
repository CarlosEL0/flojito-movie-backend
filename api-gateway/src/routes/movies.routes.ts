// Archivo: src/routes/movies.routes.ts
import { Router } from 'express';
import { getPopularMoviesProxy, getGenresProxy, getMovieDetailsProxy } from '../proxies/movies.proxy';

const router = Router();

// Endpoints expuestos al Frontend
router.get('/popular', getPopularMoviesProxy);
router.get('/genres', getGenresProxy);
router.get('/:id/details', getMovieDetailsProxy);

export { router as gatewayMoviesRouter };