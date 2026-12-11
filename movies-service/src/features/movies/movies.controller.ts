// Archivo: src/features/movies/movies.controller.ts
import { Request, Response } from 'express';
import { IMoviesService } from './services/movies.service';

export class MoviesController {
    constructor(private moviesService: IMoviesService) {}

    getPopularMovies = async (req: Request, res: Response): Promise<void> => {
        console.log('[MoviesController] GET /api/movies/popular - Request received', req.query);
        try {
            const query = req.query as Record<string, string | string[] | undefined>;
            const getQueryParam = (key: string): string | undefined => {
                const value = query[key];
                if (Array.isArray(value)) return value[0];
                return value;
            };

            const params = {
                page: parseInt(getQueryParam('page') || '1') || 1,
                genreId: getQueryParam('genre_id') ? parseInt(getQueryParam('genre_id')!) : undefined,
                searchQuery: getQueryParam('query'),
                sortBy: getQueryParam('sort_by'),
                minRating: getQueryParam('min_rating') ? parseFloat(getQueryParam('min_rating')!) : undefined
            };

            const result = await this.moviesService.getPopularMovies(params);
            
            console.log('[MoviesController] Success, returning', result.data.length, 'movies');
            res.status(200).json({
                success: true,
                data: result.data,
                totalPages: result.totalPages,
                totalResults: result.totalResults
            });
        } catch (error: any) {
            console.error('[MoviesController] ERROR:', error.message);
            res.status(500).json({
                success: false,
                message: error.message || 'Error interno del servidor'
            });
        }
    };

    getGenres = async (req: Request, res: Response): Promise<void> => {
        console.log('[MoviesController] GET /api/movies/genres');
        try {
            const genres = await this.moviesService.getGenres();
            res.status(200).json({
                success: true,
                data: genres
            });
        } catch (error: any) {
            console.error('[MoviesController] ERROR getting genres:', error.message);
            res.status(500).json({
                success: false,
                message: error.message || 'Error interno del servidor'
            });
        }
    };

    getMovieDetails = async (req: Request, res: Response): Promise<void> => {
        const idParam = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
        const id = parseInt(idParam);
        console.log('[MoviesController] GET /api/movies/:id/details - ID:', id);
        
        if (isNaN(id)) {
            res.status(400).json({ success: false, message: 'ID de película inválido' });
            return;
        }

        try {
            const details = await this.moviesService.getMovieDetails(id);
            
            if (!details) {
                res.status(404).json({ success: false, message: 'Película no encontrada' });
                return;
            }

            res.status(200).json({
                success: true,
                data: details
            });
        } catch (error: any) {
            console.error('[MoviesController] ERROR getting details:', error.message);
            res.status(500).json({
                success: false,
                message: error.message || 'Error interno del servidor'
            });
        }
    };
}