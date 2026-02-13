import { PrismaService } from '../../../common/prisma.service';
import { WalletService } from '../../wallet/wallet.service';
import { RewardStatus, RewardClaimInfo, RewardSummary } from '../types';
export declare class RewardLifecycleService {
    private prisma;
    private walletService;
    private readonly logger;
    constructor(prisma: PrismaService, walletService: WalletService);
    startValidation(rewardClaimId: string): Promise<RewardClaimInfo>;
    confirmReward(rewardClaimId: string, networkPostbackData?: any): Promise<RewardClaimInfo>;
    creditToWallet(rewardClaimId: string): Promise<RewardClaimInfo>;
    rejectReward(rewardClaimId: string, reason: string): Promise<RewardClaimInfo>;
    clawBackReward(rewardClaimId: string, reason: string): Promise<RewardClaimInfo>;
    processConfirmedRewards(): Promise<{
        processed: number;
        failed: number;
    }>;
    handleNetworkPostback(networkName: string, transactionId: string, userId: string, payout: number, postbackData: any): Promise<{
        status: string;
        rewardClaimId?: string;
    }>;
    getUserRewardSummary(userId: string): Promise<RewardSummary>;
    getUserRewardHistory(userId: string, status?: RewardStatus, page?: number, limit?: number): Promise<{
        claims: RewardClaimInfo[];
        total: number;
        page: number;
        pages: number;
    }>;
    getClaimDetails(claimId: string, userId?: string): Promise<RewardClaimInfo>;
    private mapToClaimInfo;
}
