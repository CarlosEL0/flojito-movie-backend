// Archivo: src/proxies/privacy.proxy.ts
import axios from 'axios';
import { Request, Response } from 'express';
import { envs } from '../config/envs';

const createPrivacyProxy = (endpoint: string) => {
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
                url: `${envs.REVIEWS_SERVICE_URL}/api/privacy${endpoint}`,
                data: req.body,
                params: req.query,
                headers,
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
            console.error('[API Gateway] Error en privacy proxy:', error.message);
            const status = error.response?.status || 500;
            const data = error.response?.data || { 
                success: false, 
                message: 'Error de comunicación con Privacy Service' 
            };
            res.status(status).json(data);
        }
    };
};

// Rutas públicas
export const getActiveNoticeProxy = createPrivacyProxy('/notice/active');

// Rutas protegidas (requieren autenticación)
export const getPrivacyStatusProxy = createPrivacyProxy('/status');
export const acceptNoticeProxy = createPrivacyProxy('/accept');
export const getConsentsProxy = createPrivacyProxy('/consents');

// Rutas de admin
export const getAllNoticesProxy = createPrivacyProxy('/notices');
export const createNoticeProxy = createPrivacyProxy('/notices');