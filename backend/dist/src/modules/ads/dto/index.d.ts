import { AdUnitType, RewardStatus } from '../types';
export declare class StartAdSessionDto {
    adUnitId: string;
    deviceFingerprint?: string;
}
export declare class RecordAdClickDto {
    adUnitId: string;
    sessionId: string;
    viewDuration?: number;
    deviceFingerprint?: string;
}
export declare class RecordAdCompletionDto {
    adUnitId: string;
    sessionId: string;
    deviceFingerprint?: string;
}
export declare class GetAdUnitsQueryDto {
    category?: string;
    type?: AdUnitType;
    page?: number;
    limit?: number;
}
export declare class GetRewardHistoryQueryDto {
    status?: RewardStatus;
    page?: number;
    limit?: number;
}
export declare class AdDisplayResponseDto {
    adUnit: {
        id: string;
        title: string;
        description?: string;
        iconUrl?: string;
        instructions?: string;
        type: string;
        youWillEarn: number;
        minViewDuration: number;
    };
    disclaimer: string;
    sponsorLabel: string;
    sessionId: string;
    trackingUrl: string;
    policyReminder: string;
}
export declare class AdEventResponseDto {
    success: boolean;
    isValid: boolean;
    fraudScore?: number;
    reason?: string;
    rewardClaimId?: string;
    pendingAmount?: number;
}
export declare class RewardSummaryResponseDto {
    available: number;
    pending: number;
    lifetime: number;
    todayEarned: number;
    thisWeekEarned: number;
    thisMonthEarned: number;
    pendingClaims: number;
    totalClaims: number;
    rejectedClaims: number;
    platformCutPercent: number;
    userSharePercent: number;
}
export declare class RewardClaimResponseDto {
    id: string;
    grossAmount: number;
    platformCut: number;
    userAmount: number;
    status: string;
    pendingAt?: Date;
    confirmedAt?: Date;
    creditedAt?: Date;
    rejectionReason?: string;
    adUnitName?: string;
    networkName?: string;
}
export declare class RewardHistoryResponseDto {
    claims: RewardClaimResponseDto[];
    total: number;
    page: number;
    pages: number;
}
export declare class RateLimitStatusResponseDto {
    views: {
        used: number;
        limit: number;
        resetAt: Date;
    };
    clicks: {
        used: number;
        limit: number;
        resetAt: Date;
    };
    completions: {
        used: number;
        limit: number;
        resetAt: Date;
    };
}
export declare class EarningsTransparencyResponseDto {
    example: {
        advertiserPays: number;
        platformCut: number;
        platformCutPercent: string;
        youReceive: number;
        youReceivePercent: string;
    };
    disclosure: string;
}
