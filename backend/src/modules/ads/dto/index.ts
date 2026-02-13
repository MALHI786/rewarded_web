/**
 * DTOs for Ad Monetization API
 * 
 * WHY: Defining clear request/response shapes for:
 * 1. Input validation
 * 2. API documentation
 * 3. Type safety
 */

import { IsString, IsOptional, IsNumber, IsEnum, Min, Max, IsUUID } from 'class-validator';
import { AdEventType, AdUnitType, RewardStatus } from '../types';

// ==================== Request DTOs ====================

export class StartAdSessionDto {
    @IsUUID()
    adUnitId: string;

    @IsOptional()
    @IsString()
    deviceFingerprint?: string;
}

export class RecordAdClickDto {
    @IsUUID()
    adUnitId: string;

    @IsString()
    sessionId: string;

    @IsOptional()
    @IsNumber()
    @Min(0)
    viewDuration?: number;

    @IsOptional()
    @IsString()
    deviceFingerprint?: string;
}

export class RecordAdCompletionDto {
    @IsUUID()
    adUnitId: string;

    @IsString()
    sessionId: string;

    @IsOptional()
    @IsString()
    deviceFingerprint?: string;
}

export class GetAdUnitsQueryDto {
    @IsOptional()
    @IsString()
    category?: string;

    @IsOptional()
    @IsEnum(AdUnitType)
    type?: AdUnitType;

    @IsOptional()
    @IsNumber()
    @Min(1)
    page?: number;

    @IsOptional()
    @IsNumber()
    @Min(1)
    @Max(50)
    limit?: number;
}

export class GetRewardHistoryQueryDto {
    @IsOptional()
    @IsEnum(RewardStatus)
    status?: RewardStatus;

    @IsOptional()
    @IsNumber()
    @Min(1)
    page?: number;

    @IsOptional()
    @IsNumber()
    @Min(1)
    @Max(100)
    limit?: number;
}

// ==================== Response DTOs ====================

export class AdDisplayResponseDto {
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

export class AdEventResponseDto {
    success: boolean;
    isValid: boolean;
    fraudScore?: number;
    reason?: string;
    rewardClaimId?: string;
    pendingAmount?: number;
}

export class RewardSummaryResponseDto {
    available: number;
    pending: number;
    lifetime: number;
    todayEarned: number;
    thisWeekEarned: number;
    thisMonthEarned: number;
    pendingClaims: number;
    totalClaims: number;
    rejectedClaims: number;
    
    // Transparency: Show platform split
    platformCutPercent: number;
    userSharePercent: number;
}

export class RewardClaimResponseDto {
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

export class RewardHistoryResponseDto {
    claims: RewardClaimResponseDto[];
    total: number;
    page: number;
    pages: number;
}

export class RateLimitStatusResponseDto {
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

export class EarningsTransparencyResponseDto {
    // This response shows users exactly how earnings are calculated
    // Building trust and meeting compliance requirements
    
    example: {
        advertiserPays: number;
        platformCut: number;
        platformCutPercent: string;
        youReceive: number;
        youReceivePercent: string;
    };
    
    disclosure: string;
}
