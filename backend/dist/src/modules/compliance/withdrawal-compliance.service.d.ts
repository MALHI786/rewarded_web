import { PrismaService } from '../../common/prisma.service';
import { ConfigService } from '@nestjs/config';
export interface WithdrawalEligibility {
    eligible: boolean;
    reasons: string[];
    currentBalance: number;
    minRequired: number;
    accountAgeRequirementMet: boolean;
    verificationComplete: boolean;
    pendingWithdrawals: number;
}
export interface FeeBreakdown {
    grossAmount: number;
    platformFee: number;
    processingFee: number;
    taxWithholding: number;
    netAmount: number;
    breakdown: {
        name: string;
        amount: number;
        description: string;
    }[];
}
export interface WithdrawalApprovalResult {
    approved: boolean;
    reason?: string;
    riskLevel: 'LOW' | 'MEDIUM' | 'HIGH';
    flags: string[];
    requiresManualReview: boolean;
}
export declare class WithdrawalComplianceService {
    private prisma;
    private configService;
    private readonly logger;
    private readonly MIN_WITHDRAWAL;
    private readonly MAX_WITHDRAWAL_PER_DAY;
    private readonly PLATFORM_FEE_PERCENT;
    private readonly PROCESSING_FEE;
    private readonly MIN_ACCOUNT_AGE_DAYS;
    constructor(prisma: PrismaService, configService: ConfigService);
    checkWithdrawalEligibility(userId: string): Promise<WithdrawalEligibility>;
    calculateFeeBreakdown(grossAmount: number): FeeBreakdown;
    analyzeWithdrawalRisk(userId: string, amount: number): Promise<WithdrawalApprovalResult>;
    private getRecentEarnings;
    processWithdrawalRequest(userId: string, amount: number, paymentMethod: string, paymentDetails: any): Promise<{
        success: boolean;
        withdrawalId?: string;
        feeBreakdown: FeeBreakdown;
        riskAnalysis: WithdrawalApprovalResult;
        message: string;
    }>;
}
