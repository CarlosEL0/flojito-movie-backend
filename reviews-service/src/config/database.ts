// Archivo: src/config/database.ts
import { Pool, PoolConfig } from 'pg';
import { envs } from './envs';

const poolConfig: PoolConfig = {
    ...(envs.DATABASE_URL
        ? { connectionString: envs.DATABASE_URL }
        : {
            host: envs.DB_HOST,
            port: envs.DB_PORT,
            user: envs.DB_USER,
            password: envs.DB_PASSWORD,
            database: envs.DB_NAME,
        }),
    ...(envs.DB_SSL && { ssl: { rejectUnauthorized: false } }),
    max: 20,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 5000,
};

export const pool = new Pool(poolConfig);

// Test connection on startup
pool.on('connect', () => {
    console.log('[Database] Nueva conexión establecida');
});

pool.on('error', (err) => {
    console.error('[Database] Error inesperado en cliente idle', err);
});

// Helper para queries
export const query = async (text: string, params?: any[]) => {
    const start = Date.now();
    const res = await pool.query(text, params);
    const duration = Date.now() - start;
    console.log('[Database] Query ejecutada', { duration: `${duration}ms`, rows: res.rowCount });
    return res;
};

// Helper para transacciones
export const getClient = () => pool.connect();