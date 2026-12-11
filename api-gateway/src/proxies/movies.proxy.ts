// Archivo: src/proxies/movies.proxy.ts
import axios from 'axios';
import { Request, Response } from 'express';
import { envs } from '../config/envs';

const createMoviesProxy = (endpoint: string) => {
    return async (req: Request, res: Response): Promise<void> => {
        try {
            // Replace path parameters
            let finalEndpoint = endpoint;
            if (req.params) {
                Object.keys(req.params).forEach(key => {
                    const paramValue = req.params[key];
                    const value = Array.isArray(paramValue) ? paramValue[0] : paramValue;
                    finalEndpoint = finalEndpoint.replace(`:${key}`, value);
                });
            }
            
            const response = await axios({
                method: req.method,
                url: `${envs.MOVIES_SERVICE_URL}/api/movies${finalEndpoint}`,
                data: req.body,
                params: req.query,
                headers: {
                    'Content-Type': 'application/json',
                    ...(req.headers.cookie && { Cookie: req.headers.cookie }),
                    ...(req.headers.authorization && { Authorization: req.headers.authorization }),
                    ...(envs.INTERNAL_API_KEY && { 'X-Internal-Key': envs.INTERNAL_API_KEY })
                },
                withCredentials: true,
                validateStatus: () => true
            });

            // Reenviar cookies de respuesta
            const setCookie = response.headers['set-cookie'];
            if (setCookie) {
                res.setHeader('Set-Cookie', setCookie);
            }

            res.status(response.status).json(response.data);
        } catch (error: any) {
            console.error('[API Gateway] Error en movies proxy:', error.message);
            const status = error.response?.status || 500;
            const data = error.response?.data || { 
                success: false, 
                message: 'Error de comunicación con Movies Service' 
            };
            
            res.status(status).json(data);
        }
    };
};

// GET /api/movies/popular - con query params
export const getPopularMoviesProxy = createMoviesProxy('/popular');

// GET /api/movies/genres
export const getGenresProxy = createMoviesProxy('/genres');

// GET /api/movies/:id/details
export const getMovieDetailsProxy = createMoviesProxy('/:id/details');