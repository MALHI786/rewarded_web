import { ProductionSafetyService } from './production-safety.service';
import { ComplianceGuardsService } from './compliance-guards.service';
import { WithdrawalComplianceService } from './withdrawal-compliance.service';
import { CPAPostbackValidator, AdSenseComplianceService } from './network-compliance.service';
import { UserNoticesService } from './user-notices.service';
export declare class ComplianceController {
    private productionSafety;
    private complianceGuards;
    private withdrawalCompliance;
    private cpaValidator;
    private adSenseCompliance;
    private userNotices;
    constructor(productionSafety: ProductionSafetyService, complianceGuards: ComplianceGuardsService, withdrawalCompliance: WithdrawalComplianceService, cpaValidator: CPAPostbackValidator, adSenseCompliance: AdSenseComplianceService, userNotices: UserNoticesService);
    getNoticesForPage(pageType: string): import("./user-notices.service").UserNotice[];
    getDisclaimers(): import("./user-notices.service").LegalDisclaimer[];
    getCriticalNotices(): import("./user-notices.service").UserNotice[];
    getShortDisclaimer(): {
        disclaimer: string;
    };
    getWithdrawalEligibility(req: any): Promise<import("./withdrawal-compliance.service").WithdrawalEligibility>;
    getWithdrawalFees(amount: string): import("./withdrawal-compliance.service").FeeBreakdown;
    getRewardDelays(): {
        AD_VIEW: import("./compliance-guards.service").RewardDelayConfig;
        OFFER_COMPLETION: import("./compliance-guards.service").RewardDelayConfig;
        REFERRAL: import("./compliance-guards.service").RewardDelayConfig;
        SURVEY: import("./compliance-guards.service").RewardDelayConfig;
    };
    getAdSenseConfig(): {
        displayOnly: boolean;
        rewardsEnabled: boolean;
        trackClicksForRewards: boolean;
        complianceNote: string;
        allowedTypes: string[];
        disallowedTypes: string[];
    };
    getAdPlacements(pageType: 'home' | 'earn' | 'marketplace' | 'listing'): {
        showAdSense: boolean;
        adPlacements: string[];
        disclaimer: string;
    };
    getSafetyStatus(): Promise<import("./production-safety.service").SafetyStatus>;
    checkSuspiciousActivity(): Promise<import("./production-safety.service").SuspiciousActivityAlert[]>;
    disableAds(req: any, reason: string): Promise<{
        success: boolean;
        message: string;
    }>;
    enableAds(req: any): Promise<{
        success: boolean;
        message: string;
    }>;
    disableRewards(req: any, reason: string): Promise<{
        success: boolean;
        message: string;
    }>;
    enableRewards(req: any): Promise<{
        success: boolean;
        message: string;
    }>;
    disableWithdrawals(req: any, reason: string): Promise<{
        success: boolean;
        message: string;
    }>;
    enableWithdrawals(req: any): Promise<{
        success: boolean;
        message: string;
    }>;
    handlePostback(network: string, query: any): Promise<{
        status: string;
        message: string | undefined;
    }>;
}
