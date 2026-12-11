// Archivo: src/middleware/auth.middleware.ts
import { Request, Response, NextFunction } from 'express';
import { AuthService } from '../features/auth/services/auth.service';

export interface AuthenticatedRequest extends Request {
    user?: {
        userId: number;
        email: string;
        role: string;
    };
}

export const authenticateToken = (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    // Intentar obtener token de cookie o header Authorization
    const token = req.cookies?.token || req.headers.authorization?.replace('Bearer ', '');

    if (!token) {
        res.status(401).json({ success: false, message: 'Token de acceso requerido' });
        return;
    }

    const decoded = AuthService.verifyToken(token);
    if (!decoded) {
        res.status(403).json({ success: false, message: 'Token inválido o expirado' });
        return;
    }

    req.user = decoded;
    next();
};

export const requireRole = (...roles: string[]) => {
    return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
        if (!req.user) {
            res.status(401).json({ success: false, message: 'No autenticado' });
            return;
        }

        if (!roles.includes(req.user.role)) {
            res.status(403).json({ success: false, message: 'Permisos insuficientes' });
            return;
        }

        next();
    };
};