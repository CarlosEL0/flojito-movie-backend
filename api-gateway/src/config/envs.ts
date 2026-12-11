// Archivo: src/config/envs.ts
import dotenv from 'dotenv';
dotenv.config();

// "1", "2"... = número de proxies de confianza; cualquier otro texto = lista de IPs/subredes
const parseTrustProxy = (value: string): number | string =>
    /^\d+$/.test(value) ? Number(value) : value;

export const envs = {
    PORT: process.env.PORT || 4000,
    MOVIES_SERVICE_URL: process.env.MOVIES_SERVICE_URL || 'http://localhost:4001',
    REVIEWS_SERVICE_URL: process.env.REVIEWS_SERVICE_URL || 'http://localhost:4002',
    // Orígenes permitidos por CORS, separados por coma
    FRONTEND_URL: process.env.FRONTEND_URL || 'http://localhost:3000',
    // Clave compartida con los microservicios (obligatoria si están expuestos)
    INTERNAL_API_KEY: process.env.INTERNAL_API_KEY || '',
    // Desplegado hay 1 proxy (el edge de la plataforma) delante del gateway: TRUST_PROXY=1
    TRUST_PROXY: parseTrustProxy(process.env.TRUST_PROXY || 'loopback')
};
