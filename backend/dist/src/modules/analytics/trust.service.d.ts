import { PrismaService } from '../../common/prisma.service';
export interface EarningsDisclaimer {
    title: string;
    content: string;
}
export interface RewardStatusExplanation {
    status: string;
    title: string;
    description: string;
    estimatedTime: string;
    userAction: string | null;
}
export interface TransparentEarnings {
    pendingRewards: number;
    confirmedRewards: number;
    creditedBalance: number;
    estimatedPendingTime: string;
    earningsBreakdown: {
        grossAmount: number;
        platformFee: number;
        platformFeePercent: number;
        yourEarnings: number;
    };
}
export declare class TrustService {
    private prisma;
    constructor(prisma: PrismaService);
    getEarningsDisclaimers(): EarningsDisclaimer[];
    getRewardStatusExplanations(): RewardStatusExplanation[];
    getUserTransparentEarnings(userId: string): Promise<TransparentEarnings>;
    getOfferDisclaimer(offerType: string): string;
    getPlatformPolicies(): {
        noGuaranteedIncome: string;
        fraudPrevention: string;
        rewardTiming: string;
        withdrawalPolicy: string;
        accountTermination: string;
    };
    getUserTrustBadges(userId: string): Promise<Array<{
        badge: string;
        title: string;
        description: string;
        earned: boolean;
    }>>;
}
