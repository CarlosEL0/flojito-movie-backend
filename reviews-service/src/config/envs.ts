// Archivo: src/config/envs.ts
import dotenv from 'dotenv';
dotenv.config();

export const envs = {
    PORT: process.env.PORT || 4002,
    DB_HOST: process.env.DB_HOST || 'localhost',
    DB_PORT: parseInt(process.env.DB_PORT || '5434'),
    DB_USER: process.env.DB_USER || 'postgres',
    DB_PASSWORD: process.env.DB_PASSWORD || 'postgres',
    DB_NAME: process.env.DB_NAME || 'flojito_movies',
    JWT_SECRET: process.env.JWT_SECRET || 'flojito-super-secret-jwt-key-change-in-production',
    JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '24h',
    FRONTEND_URL: process.env.FRONTEND_URL || 'http://localhost:3000'
};