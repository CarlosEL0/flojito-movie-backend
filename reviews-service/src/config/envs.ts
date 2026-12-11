// Archivo: src/config/envs.ts
import dotenv from 'dotenv';
dotenv.config();

// "1", "2"... = número de proxies de confianza; otro texto = lista de IPs/subredes
const parseTrustProxy = (value: string): number | string =>
    /^\d+$/.test(value) ? Number(value) : value;

const isProduction = process.env.NODE_ENV === 'production';

// En producción el secreto del JWT es obligatorio: con un valor por defecto
// conocido, cualquiera podría firmar tokens válidos.
if (isProduction && !process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET es obligatorio en producción');
}

export const envs = {
    NODE_ENV: process.env.NODE_ENV || 'development',
    PORT: process.env.PORT || 4002,
    // Neon, Railway y otros PaaS entregan la conexión completa en DATABASE_URL.
    // Si existe, tiene prioridad sobre las variables DB_* individuales.
    DATABASE_URL: process.env.DATABASE_URL,
    DB_SSL: process.env.DB_SSL === 'true',
    DB_HOST: process.env.DB_HOST || 'localhost',
    DB_PORT: parseInt(process.env.DB_PORT || '5434'),
    DB_USER: process.env.DB_USER || 'postgres',
    DB_PASSWORD: process.env.DB_PASSWORD || 'postgres',
    DB_NAME: process.env.DB_NAME || 'flojito_movies',
    JWT_SECRET: process.env.JWT_SECRET || 'dev-only-secret-not-for-production',
    JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '24h',
    FRONTEND_URL: process.env.FRONTEND_URL || 'http://localhost:3000',
    // De quién aceptar X-Forwarded-For (para guardar la IP real en consent_logs).
    // Por defecto: localhost y redes privadas.
    TRUST_PROXY: parseTrustProxy(process.env.TRUST_PROXY || 'loopback, linklocal, uniquelocal')
};
