import { AdEventService } from './services/ad-event.service';
import { RewardLifecycleService } from './services/reward-lifecycle.service';
import { RateLimitingService } from './services/rate-limiting.service';
import { AdFraudService } from './services/ad-fraud.service';
import { AdNetworkRegistry } from './adapters/network-registry';
import { StartAdSessionDto, RecordAdClickDto, RecordAdCompletionDto, GetAdUnitsQueryDto, GetRewardHistoryQueryDto, AdDisplayResponseDto, RewardSummaryResponseDto, EarningsTransparencyResponseDto } from './dto';
export declare class AdsController {
    private adEventService;
    private rewardLifecycleService;
    private rateLimitingService;
    private fraudService;
    private networkRegistry;
    constructor(adEventService: AdEventService, rewardLifecycleService: RewardLifecycleService, rateLimitingService: RateLimitingService, fraudService: AdFraudService, networkRegistry: AdNetworkRegistry);
    getAvailableAdUnits(userId: string, query: GetAdUnitsQueryDto): Promise<{
        adUnits: import("./types").AdDisplayData[];
        disclaimer: string;
        termsUrl: string;
    }>;
    startAdSession(userId: string, dto: StartAdSessionDto, ipAddress: string, userAgent: string): Promise<AdDisplayResponseDto>;
    recordAdClick(userId: string, dto: RecordAdClickDto, ipAddress: string, userAgent: string): Promise<{
        success: boolean;
        fraudScore: number;
        reason: string | undefined;
    }>;
    recordAdCompletion(userId: string, dto: RecordAdCompletionDto, ipAddress: string, userAgent: string): Promise<{
        success: boolean;
        isValid: boolean;
        fraudScore: number;
        rewardClaimId: string | undefined;
        pendingAmount: number | undefined;
        reason: string | undefined;
        message: string;
    }>;
    getEarningSummary(userId: string): Promise<RewardSummaryResponseDto>;
    getEarningsTransparency(): EarningsTransparencyResponseDto;
    getRewardHistory(userId: string, query: GetRewardHistoryQueryDto): Promise<{
        claims: import("./types").RewardClaimInfo[];
        total: number;
        page: number;
        pages: number;
    }>;
    getRewardDetails(userId: string, claimId: string): Promise<import("./types").RewardClaimInfo>;
    getRateLimitStatus(userId: string): Promise<{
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
    }>;
    handlePostbackGet(network: string, subId: string, subIdAlt: string, userId: string, transactionId: string, transactionIdAlt: string, payout: string, amount: string, signature: string, sigAlt: string, allParams: Record<string, any>, ipAddress: string): Promise<{
        status: string;
        message: string;
    }>;
    handlePostbackPost(network: string, body: any, headerSignature: string, ipAddress: string): Promise<{
        status: string;
        message: string;
    }>;
    getRegisteredNetworks(): Promise<{
        networks: string[];
    }>;
    adminConfirmReward(claimId: string): Promise<{
        success: boolean;
        message: string;
    }>;
    adminRejectReward(claimId: string, reason: string): Promise<{
        success: boolean;
        message: string;
    }>;
    adminClawbackReward(claimId: string, reason: string): Promise<{
        success: boolean;
        message: string;
    }>;
    processConfirmedRewards(): Promise<{
        success: boolean;
        processed: number;
        failed: number;
    }>;
    cleanupRateLimits(): Promise<{
        success: boolean;
        cleaned: number;
    }>;
}
