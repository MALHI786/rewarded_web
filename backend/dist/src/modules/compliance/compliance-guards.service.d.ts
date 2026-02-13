import { PrismaService } from '../../common/prisma.service';
import { ConfigService } from '@nestjs/config';
export interface ComplianceCheckResult {
    passed: boolean;
    reason?: string;
    violations: string[];
    requiresReview: boolean;
}
export interface RewardDelayConfig {
    minDelayMinutes: number;
    maxDelayMinutes: number;
    description: string;
}
export declare class ComplianceGuardsService {
    private prisma;
    private configService;
    private readonly logger;
    private readonly REWARD_DELAYS;
    private readonly MAX_ACCOUNTS_PER_DEVICE;
    private readonly MAX_ACCOUNTS_PER_IP_PER_DAY;
    constructor(prisma: PrismaService, configService: ConfigService);
    getRewardDelay(rewardType: string): RewardDelayConfig;
    calculateCreditTime(rewardType: string): Date;
    canCreditReward(createdAt: Date, rewardType: string): boolean;
    checkSelfReferral(referrerId: string, newUserId: string, ipAddress?: string, deviceFingerprint?: string): Promise<ComplianceCheckResult>;
    private getEmailBase;
    checkMultiAccount(userId: string, ipAddress?: string, deviceFingerprint?: string): Promise<ComplianceCheckResult>;
    blockMultiAccountUser(userId: string, deviceFingerprint: string, adminId?: string): Promise<void>;
    runRewardComplianceChecks(userId: string, rewardType: string, ipAddress?: string, deviceFingerprint?: string): Promise<ComplianceCheckResult>;
}
