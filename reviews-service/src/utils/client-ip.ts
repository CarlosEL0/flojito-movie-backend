// Archivo: src/utils/client-ip.ts
import { Request } from 'express';

/**
 * IP del usuario final para la evidencia del consentimiento.
 * Detrás del gateway desplegado, req.ip sería la IP del gateway; por eso el
 * gateway la envía en X-Client-IP. Solo se confía en ese encabezado cuando hay
 * INTERNAL_API_KEY, porque entonces requireInternalKey ya validó el origen.
 */
export const getClientIp = (req: Request): string | undefined =>
    (process.env.INTERNAL_API_KEY && req.get('x-client-ip')) || req.ip;
