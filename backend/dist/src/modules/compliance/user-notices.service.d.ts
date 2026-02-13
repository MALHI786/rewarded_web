export interface UserNotice {
    id: string;
    type: 'warning' | 'info' | 'legal' | 'disclaimer';
    title: string;
    message: string;
    showOn: string[];
    priority: number;
    acknowledged?: boolean;
}
export interface LegalDisclaimer {
    id: string;
    title: string;
    content: string;
    version: string;
    lastUpdated: Date;
    requiresAcknowledgment: boolean;
}
export declare class UserNoticesService {
    getEarningNotices(): UserNotice[];
    getWithdrawalNotices(): UserNotice[];
    getAdNotices(): UserNotice[];
    getLegalDisclaimers(): LegalDisclaimer[];
    getNoticesForPage(pageType: string): UserNotice[];
    getCriticalNotices(): UserNotice[];
    getShortDisclaimer(): string;
    getMandatoryAcknowledgments(): UserNotice[];
}
