// Archivo: src/middleware/internal-key.middleware.ts
import { Request, Response, NextFunction } from 'express';
import { timingSafeEqual } from 'crypto';

/**
 * En producción los microservicios tienen URL pública (Vercel), así que solo
 * aceptan peticiones que traigan la clave compartida con el API Gateway.
 * Sin INTERNAL_API_KEY (desarrollo local) no se exige nada.
 */
export const requireInternalKey = (req: Request, res: Response, next: NextFunction): void => {
    const expected = process.env.INTERNAL_API_KEY;
    if (!expected) {
        if (process.env.NODE_ENV === 'production') {
            res.status(500).json({ success: false, message: 'Servicio sin INTERNAL_API_KEY configurada' });
            return;
        }
        return next();
    }

    const received = Buffer.from(req.get('x-internal-key') || '');
    const secret = Buffer.from(expected);
    if (received.length === secret.length && timingSafeEqual(received, secret)) {
        return next();
    }
    res.status(403).json({ success: false, message: 'Acceso permitido solo a través del API Gateway' });
};
