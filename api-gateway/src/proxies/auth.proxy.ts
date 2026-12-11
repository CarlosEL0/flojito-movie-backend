// Archivo: src/proxies/auth.proxy.ts
import axios from 'axios';
import { Request, Response } from 'express';
import { envs } from '../config/envs';

const createAuthProxy = (endpoint: string) => {
    return async (req: Request, res: Response): Promise<void> => {
        try {
            // Reenviar cookies y Authorization header
            const cookieHeader = req.headers.cookie;
            const authHeader = req.headers.authorization;
            
            const headers: Record<string, string> = {
                'Content-Type': 'application/json'
            };
            if (cookieHeader) headers['Cookie'] = cookieHeader;
            if (authHeader) headers['Authorization'] = authHeader;
            // IP y navegador reales del usuario (evidencia del consentimiento)
            headers['X-Forwarded-For'] = req.ip || '';
            headers['X-Client-IP'] = req.ip || '';
            if (envs.INTERNAL_API_KEY) headers['X-Internal-Key'] = envs.INTERNAL_API_KEY;
            if (req.headers['user-agent']) headers['User-Agent'] = req.headers['user-agent'];
            
            const response = await axios({
                method: req.method,
                url: `${envs.REVIEWS_SERVICE_URL}/api/auth${endpoint}`,
                data: req.body,
                params: req.query,
                headers,
                withCredentials: true,
                validateStatus: () => true // No lanzar error en códigos 4xx/5xx
            });

            // Reenviar cookies de respuesta (Set-Cookie)
            const setCookie = response.headers['set-cookie'];
            if (setCookie) {
                res.setHeader('Set-Cookie', setCookie);
            }

            res.status(response.status).json(response.data);
        } catch (error: any) {
            console.error('[API Gateway] Error en auth proxy:', error.message);
            const status = error.response?.status || 500;
            const data = error.response?.data || { 
                success: false, 
                message: 'Error de comunicación con Auth Service' 
            };
            res.status(status).json(data);
        }
    };
};

export const loginProxy = createAuthProxy('/login');
export const registerProxy = createAuthProxy('/register');
export const logoutProxy = createAuthProxy('/logout');
export const profileProxy = createAuthProxy('/profile');
export const passwordProxy = createAuthProxy('/password');
export const accountProxy = createAuthProxy('/account');