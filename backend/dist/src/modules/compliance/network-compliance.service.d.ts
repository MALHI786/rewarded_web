import { PrismaService } from '../../common/prisma.service';
import { ConfigService } from '@nestjs/config';
export interface PostbackValidationResult {
    valid: boolean;
    reason?: string;
    transactionId?: string;
    userId?: string;
    amount?: number;
    isDuplicate?: boolean;
    isSignatureValid?: boolean;
}
export interface CPAPostbackData {
    subId: string;
    transactionId: string;
    offerId?: string;
    payout: number;
    status?: string;
    signature?: string;
    ip?: string;
    timestamp?: string;
}
export declare class CPAPostbackValidator {
    private prisma;
    private configService;
    private readonly logger;
    constructor(prisma: PrismaService, configService: ConfigService);
    validatePostback(networkName: string, data: CPAPostbackData): Promise<PostbackValidationResult>;
    private verifySignature;
}
export declare class AdSenseComplianceService {
    private prisma;
    private configService;
    private readonly logger;
    private readonly ADSENSE_DISPLAY_ONLY;
    constructor(prisma: PrismaService, configService: ConfigService);
    getAdSenseConfig(): {
        displayOnly: boolean;
        rewardsEnabled: boolean;
        trackClicksForRewards: boolean;
        complianceNote: string;
        allowedTypes: string[];
        disallowedTypes: string[];
    };
    trackAdSenseImpression(adUnitId: string, userId?: string, pageUrl?: string): Promise<void>;
    blockRewardClaim(adUnitId: string, userId: string, reason?: string): Promise<void>;
    getPageAdConfig(pageType: 'home' | 'earn' | 'marketplace' | 'listing'): {
        showAdSense: boolean;
        adPlacements: string[];
        disclaimer: string;
    };
    verifyPageCompliance(pageUrl: string): Promise<{
        compliant: boolean;
        issues: string[];
    }>;
}
export declare const NetworkComplianceAdapters: {
    CPAPostbackValidator: typeof CPAPostbackValidator;
    AdSenseComplianceService: typeof AdSenseComplianceService;
};
