// Archivo: src/features/privacy/dto/privacy.dto.ts
export interface PrivacyNoticeDTO {
    noticeId: number;
    versionCode: string;
    title: string;
    summaryText: string;
    contentText: string;
    lsmVideoUrl: string | null;
    effectiveDate: string;
    isActive: boolean;
}

export interface ConsentDTO {
    userId: number;
    noticeId: number;
    accepted: boolean;
}

export interface ConsentLogDTO {
    consentId: number;
    userId: number;
    noticeId: number;
    versionCode: string;
    accepted: boolean;
    acceptedAt: string;
}

export interface PrivacyStatusDTO {
    hasAccepted: boolean;
    notice: PrivacyNoticeDTO | null;
    consentLog: ConsentLogDTO | null;
}