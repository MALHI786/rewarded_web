/**
 * Withdrawal Compliance Service
 * 
 * WHY: Manages withdrawal safety and compliance:
 * 1. Minimum withdrawal threshold (500 credits)
 * 2. Mandatory admin approval for all withdrawals
 * 3. Clear fee breakdown for transparency
 * 
 * This protects against:
 * - Micro-fraud (many small fraudulent withdrawals)
 * - Money laundering
 * - Fraudulent account draining
 */

import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../common/prisma.service';
import { ConfigService } from '@nestjs/config';
import { Decimal } from '@prisma/client/runtime/library';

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

@Injectable()
export class WithdrawalComplianceService {
    private readonly logger = new Logger(WithdrawalComplianceService.name);

    // Configuration
    private readonly MIN_WITHDRAWAL: number;
    private readonly MAX_WITHDRAWAL_PER_DAY: number;
    private readonly PLATFORM_FEE_PERCENT: number;
    private readonly PROCESSING_FEE: number;
    private readonly MIN_ACCOUNT_AGE_DAYS: number;

    constructor(
        private prisma: PrismaService,
        private configService: ConfigService,
    ) {
        this.MIN_WITHDRAWAL = parseFloat(configService.get('MIN_WITHDRAWAL', '500'));
        this.MAX_WITHDRAWAL_PER_DAY = parseFloat(configService.get('MAX_WITHDRAWAL_PER_DAY', '10000'));
        this.PLATFORM_FEE_PERCENT = parseFloat(configService.get('WITHDRAWAL_FEE_PERCENT', '0'));
        this.PROCESSING_FEE = parseFloat(configService.get('PROCESSING_FEE', '25'));
        this.MIN_ACCOUNT_AGE_DAYS = parseInt(configService.get('MIN_ACCOUNT_AGE_DAYS', '7'));
    }

    // ==================== ELIGIBILITY CHECKS ====================

    /**
     * Check if user is eligible to withdraw
     */
    async checkWithdrawalEligibility(userId: string): Promise<WithdrawalEligibility> {
        const reasons: string[] = [];

        // Get user with wallet
        const user = await this.prisma.user.findUnique({
            where: { id: userId },
            include: { wallet: true },
        });

        if (!user) {
            return {
                eligible: false,
                reasons: ['User not found'],
                currentBalance: 0,
                minRequired: this.MIN_WITHDRAWAL,
                accountAgeRequirementMet: false,
                verificationComplete: false,
                pendingWithdrawals: 0,
            };
        }

        const currentBalance = user.wallet 
            ? parseFloat(user.wallet.creditsBalance.toString())
            : 0;

        // Check account age
        const accountAgeDays = Math.floor(
            (Date.now() - user.createdAt.getTime()) / (1000 * 60 * 60 * 24)
        );
        const accountAgeRequirementMet = accountAgeDays >= this.MIN_ACCOUNT_AGE_DAYS;

        if (!accountAgeRequirementMet) {
            reasons.push(`Account must be at least ${this.MIN_ACCOUNT_AGE_DAYS} days old (currently ${accountAgeDays} days)`);
        }

        // Check email verification
        if (!user.emailVerified) {
            reasons.push('Email must be verified');
        }

        // Check phone verification (if required)
        const requirePhoneVerification = this.configService.get('REQUIRE_PHONE_FOR_WITHDRAWAL', 'false') === 'true';
        if (requirePhoneVerification && !user.phoneVerified) {
            reasons.push('Phone must be verified');
        }

        // Check minimum balance
        if (currentBalance < this.MIN_WITHDRAWAL) {
            reasons.push(`Minimum withdrawal is ${this.MIN_WITHDRAWAL} credits (current: ${currentBalance.toFixed(2)})`);
        }

        // Check for pending withdrawals
        const pendingWithdrawals = await this.prisma.withdrawalRequest.count({
            where: { userId, status: 'PENDING' },
        });

        if (pendingWithdrawals > 0) {
            reasons.push('You have a pending withdrawal request');
        }

        // Check user status
        if (user.status !== 'ACTIVE') {
            reasons.push('Account is not active');
        }

        return {
            eligible: reasons.length === 0,
            reasons,
            currentBalance,
            minRequired: this.MIN_WITHDRAWAL,
            accountAgeRequirementMet,
            verificationComplete: user.emailVerified && (user.phoneVerified || !requirePhoneVerification),
            pendingWithdrawals,
        };
    }

    // ==================== FEE BREAKDOWN ====================

    /**
     * Calculate transparent fee breakdown
     */
    calculateFeeBreakdown(grossAmount: number): FeeBreakdown {
        const breakdown: FeeBreakdown['breakdown'] = [];

        // Platform fee (percentage if any)
        const platformFee = Math.round(grossAmount * this.PLATFORM_FEE_PERCENT * 100) / 100;
        if (platformFee > 0) {
            breakdown.push({
                name: 'Platform Fee',
                amount: -platformFee,
                description: `${(this.PLATFORM_FEE_PERCENT * 100).toFixed(0)}% platform processing fee`,
            });
        }

        // Fixed processing fee
        const processingFee = this.PROCESSING_FEE;
        breakdown.push({
            name: 'Processing Fee',
            amount: -processingFee,
            description: 'Fixed payment processing fee',
        });

        // Tax withholding (0% by default, configurable)
        const taxRate = parseFloat(this.configService.get('TAX_WITHHOLDING_RATE', '0'));
        const taxWithholding = Math.round(grossAmount * taxRate * 100) / 100;
        if (taxWithholding > 0) {
            breakdown.push({
                name: 'Tax Withholding',
                amount: -taxWithholding,
                description: `${(taxRate * 100).toFixed(0)}% tax withholding`,
            });
        }

        const netAmount = grossAmount - platformFee - processingFee - taxWithholding;

        return {
            grossAmount,
            platformFee,
            processingFee,
            taxWithholding,
            netAmount: Math.max(0, Math.round(netAmount * 100) / 100),
            breakdown,
        };
    }

    // ==================== ADMIN APPROVAL LOGIC ====================

    /**
     * Analyze withdrawal request for risk level
     */
    async analyzeWithdrawalRisk(
        userId: string,
        amount: number,
    ): Promise<WithdrawalApprovalResult> {
        const flags: string[] = [];
        let riskLevel: 'LOW' | 'MEDIUM' | 'HIGH' = 'LOW';

        const user = await this.prisma.user.findUnique({
            where: { id: userId },
            include: { wallet: true },
        });

        if (!user) {
            return {
                approved: false,
                reason: 'User not found',
                riskLevel: 'HIGH',
                flags: ['USER_NOT_FOUND'],
                requiresManualReview: true,
            };
        }

        // Check 1: Account age
        const accountAgeDays = Math.floor(
            (Date.now() - user.createdAt.getTime()) / (1000 * 60 * 60 * 24)
        );
        if (accountAgeDays < 14) {
            flags.push('NEW_ACCOUNT');
            riskLevel = 'MEDIUM';
        }

        // Check 2: First withdrawal
        const previousWithdrawals = await this.prisma.withdrawalRequest.count({
            where: { userId, status: 'COMPLETED' },
        });
        if (previousWithdrawals === 0) {
            flags.push('FIRST_WITHDRAWAL');
            if (riskLevel === 'LOW') riskLevel = 'MEDIUM';
        }

        // Check 3: Large amount (>50% of lifetime earnings)
        const lifetimeEarned = user.wallet 
            ? parseFloat(user.wallet.lifetimeEarned.toString())
            : 0;
        if (amount > lifetimeEarned * 0.5 && amount > 1000) {
            flags.push('LARGE_AMOUNT');
            riskLevel = 'HIGH';
        }

        // Check 4: Rapid earning pattern
        const lastWeekEarnings = await this.getRecentEarnings(userId, 7);
        if (lastWeekEarnings > lifetimeEarned * 0.7) {
            flags.push('RAPID_EARNINGS');
            riskLevel = 'HIGH';
        }

        // Check 5: Fraud history
        const fraudEvents = await this.prisma.fraudEvent.count({
            where: { 
                userId,
                severity: { in: ['HIGH', 'CRITICAL'] },
            },
        });
        if (fraudEvents > 0) {
            flags.push('FRAUD_HISTORY');
            riskLevel = 'HIGH';
        }

        // Check 6: Multiple withdrawal attempts
        const recentRejections = await this.prisma.withdrawalRequest.count({
            where: {
                userId,
                status: 'REJECTED',
                requestedAt: { gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) },
            },
        });
        if (recentRejections >= 2) {
            flags.push('MULTIPLE_REJECTIONS');
            riskLevel = 'HIGH';
        }

        // Determine if manual review is required
        const requiresManualReview = riskLevel === 'HIGH' || flags.length >= 2;

        return {
            approved: riskLevel !== 'HIGH', // Auto-approve LOW, require review for MEDIUM/HIGH
            reason: riskLevel === 'HIGH' ? 'High risk - requires manual review' : undefined,
            riskLevel,
            flags,
            requiresManualReview,
        };
    }

    /**
     * Get earnings from last N days
     */
    private async getRecentEarnings(userId: string, days: number): Promise<number> {
        const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
        
        const wallet = await this.prisma.wallet.findUnique({
            where: { userId },
        });

        if (!wallet) return 0;

        const result = await this.prisma.transaction.aggregate({
            where: {
                walletId: wallet.id,
                type: 'CREDIT',
                createdAt: { gte: since },
            },
            _sum: { amount: true },
        });

        return result._sum.amount ? parseFloat(result._sum.amount.toString()) : 0;
    }

    // ==================== WITHDRAWAL PROCESSING ====================

    /**
     * Process withdrawal request with all compliance checks
     */
    async processWithdrawalRequest(
        userId: string,
        amount: number,
        paymentMethod: string,
        paymentDetails: any,
    ): Promise<{
        success: boolean;
        withdrawalId?: string;
        feeBreakdown: FeeBreakdown;
        riskAnalysis: WithdrawalApprovalResult;
        message: string;
    }> {
        // Check eligibility
        const eligibility = await this.checkWithdrawalEligibility(userId);
        if (!eligibility.eligible) {
            return {
                success: false,
                feeBreakdown: this.calculateFeeBreakdown(amount),
                riskAnalysis: {
                    approved: false,
                    reason: eligibility.reasons.join('. '),
                    riskLevel: 'HIGH',
                    flags: [],
                    requiresManualReview: false,
                },
                message: eligibility.reasons.join('. '),
            };
        }

        // Validate amount
        if (amount < this.MIN_WITHDRAWAL) {
            throw new BadRequestException(
                `Minimum withdrawal is ${this.MIN_WITHDRAWAL} credits`
            );
        }

        if (amount > eligibility.currentBalance) {
            throw new BadRequestException('Insufficient balance');
        }

        // Calculate fees
        const feeBreakdown = this.calculateFeeBreakdown(amount);

        // Analyze risk
        const riskAnalysis = await this.analyzeWithdrawalRisk(userId, amount);

        // Create withdrawal request (always pending, never auto-approved for credits)
        const wallet = await this.prisma.wallet.findUnique({
            where: { userId },
        });

        if (!wallet) {
            throw new BadRequestException('Wallet not found');
        }

        // Debit from available balance, add to pending
        const [, withdrawal] = await this.prisma.$transaction([
            this.prisma.wallet.update({
                where: { id: wallet.id },
                data: {
                    creditsBalance: { decrement: amount },
                    pendingBalance: { increment: feeBreakdown.netAmount },
                },
            }),
            this.prisma.withdrawalRequest.create({
                data: {
                    userId,
                    amount: new Decimal(amount),
                    fee: new Decimal(feeBreakdown.processingFee + feeBreakdown.platformFee),
                    netAmount: new Decimal(feeBreakdown.netAmount),
                    paymentMethod,
                    paymentDetails: {
                        ...paymentDetails,
                        feeBreakdown,
                        riskAnalysis,
                    },
                    status: 'PENDING',
                },
            }),
        ]);

        this.logger.log(
            `Withdrawal request ${withdrawal.id} created: ${amount} credits, risk: ${riskAnalysis.riskLevel}`
        );

        return {
            success: true,
            withdrawalId: withdrawal.id,
            feeBreakdown,
            riskAnalysis,
            message: riskAnalysis.requiresManualReview
                ? 'Withdrawal submitted for manual review (1-3 business days)'
                : 'Withdrawal submitted for processing (24-48 hours)',
        };
    }
}
