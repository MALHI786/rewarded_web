import { PrismaService } from '../../../common/prisma.service';
import { AdEventInput, AdEventValidationResult, AdDisplayData, AdUnitType } from '../types';
import { RateLimitingService } from './rate-limiting.service';
import { AdFraudService } from './ad-fraud.service';
export declare class AdEventService {
    private prisma;
    private rateLimiting;
    private fraudService;
    private readonly logger;
    private readonly MIN_VIEW_DURATION_SECONDS;
    private readonly MIN_CLICK_DELAY_SECONDS;
    private readonly MIN_COMPLETION_DELAY_SECONDS;
    constructor(prisma: PrismaService, rateLimiting: RateLimitingService, fraudService: AdFraudService);
    recordView(input: AdEventInput): Promise<{
        sessionId: string;
        success: boolean;
    }>;
    recordClick(input: AdEventInput): Promise<AdEventValidationResult>;
    recordCompletion(input: AdEventInput): Promise<{
        isValid: boolean;
        rewardClaimId?: string;
        pendingAmount?: number;
        fraudScore: number;
        reason?: string;
    }>;
    getAvailableAdUnits(userId: string, category?: string, type?: AdUnitType): Promise<AdDisplayData[]>;
    startAdSession(userId: string, adUnitId: string, ipAddress: string, deviceFingerprint?: string, userAgent?: string): Promise<AdDisplayData>;
}
