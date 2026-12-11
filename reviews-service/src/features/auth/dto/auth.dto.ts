// Archivo: src/features/auth/dto/auth.dto.ts
export interface LoginDTO {
    email: string;
    password: string;
}

export interface RegisterDTO {
    email: string;
    password: string;
    fullName: string;
    /** Aviso de privacidad que la persona aceptó en el formulario de registro */
    privacyNoticeId: number;
}

export interface ConsentAuditInfo {
    ipAddress?: string;
    userAgent?: string;
}

export interface AuthResponseDTO {
    success: boolean;
    data?: {
        user: {
            userId: number;
            email: string;
            fullName: string | null;
            role: string;
        };
        token: string;
    };
    message?: string;
}

export interface JWTPayload {
    userId: number;
    email: string;
    role: string;
}