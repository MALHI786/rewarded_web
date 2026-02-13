"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var WithdrawalComplianceService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.WithdrawalComplianceService = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("../../common/prisma.service");
const config_1 = require("@nestjs/config");
const library_1 = require("@prisma/client/runtime/library");
let WithdrawalComplianceService = WithdrawalComplianceService_1 = class WithdrawalComplianceService {
    prisma;
    configService;
    logger = new common_1.Logger(WithdrawalComplianceService_1.name);
    MIN_WITHDRAWAL;
    MAX_WITHDRAWAL_PER_DAY;
    PLATFORM_FEE_PERCENT;
    PROCESSING_FEE;
    MIN_ACCOUNT_AGE_DAYS;
    constructor(prisma, configService) {
        this.prisma = prisma;
        this.configService = configService;
        this.MIN_WITHDRAWAL = parseFloat(configService.get('MIN_WITHDRAWAL', '500'));
        this.MAX_WITHDRAWAL_PER_DAY = parseFloat(configService.get('MAX_WITHDRAWAL_PER_DAY', '10000'));
        this.PLATFORM_FEE_PERCENT = parseFloat(configService.get('WITHDRAWAL_FEE_PERCENT', '0'));
        this.PROCESSING_FEE = parseFloat(configService.get('PROCESSING_FEE', '25'));
        this.MIN_ACCOUNT_AGE_DAYS = parseInt(configService.get('MIN_ACCOUNT_AGE_DAYS', '7'));
    }
    async checkWithdrawalEligibility(userId) {
        const reasons = [];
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
        const accountAgeDays = Math.floor((Date.now() - user.createdAt.getTime()) / (1000 * 60 * 60 * 24));
        const accountAgeRequirementMet = accountAgeDays >= this.MIN_ACCOUNT_AGE_DAYS;
        if (!accountAgeRequirementMet) {
            reasons.push(`Account must be at least ${this.MIN_ACCOUNT_AGE_DAYS} days old (currently ${accountAgeDays} days)`);
        }
        if (!user.emailVerified) {
            reasons.push('Email must be verified');
        }
        const requirePhoneVerification = this.configService.get('REQUIRE_PHONE_FOR_WITHDRAWAL', 'false') === 'true';
        if (requirePhoneVerification && !user.phoneVerified) {
            reasons.push('Phone must be verified');
        }
        if (currentBalance < this.MIN_WITHDRAWAL) {
            reasons.push(`Minimum withdrawal is ${this.MIN_WITHDRAWAL} credits (current: ${currentBalance.toFixed(2)})`);
        }
        const pendingWithdrawals = await this.prisma.withdrawalRequest.count({
            where: { userId, status: 'PENDING' },
        });
        if (pendingWithdrawals > 0) {
            reasons.push('You have a pending withdrawal request');
        }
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
    calculateFeeBreakdown(grossAmount) {
        const breakdown = [];
        const platformFee = Math.round(grossAmount * this.PLATFORM_FEE_PERCENT * 100) / 100;
        if (platformFee > 0) {
            breakdown.push({
                name: 'Platform Fee',
                amount: -platformFee,
                description: `${(this.PLATFORM_FEE_PERCENT * 100).toFixed(0)}% platform processing fee`,
            });
        }
        const processingFee = this.PROCESSING_FEE;
        breakdown.push({
            name: 'Processing Fee',
            amount: -processingFee,
            description: 'Fixed payment processing fee',
        });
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
    async analyzeWithdrawalRisk(userId, amount) {
        const flags = [];
        let riskLevel = 'LOW';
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
        const accountAgeDays = Math.floor((Date.now() - user.createdAt.getTime()) / (1000 * 60 * 60 * 24));
        if (accountAgeDays < 14) {
            flags.push('NEW_ACCOUNT');
            riskLevel = 'MEDIUM';
        }
        const previousWithdrawals = await this.prisma.withdrawalRequest.count({
            where: { userId, status: 'COMPLETED' },
        });
        if (previousWithdrawals === 0) {
            flags.push('FIRST_WITHDRAWAL');
            if (riskLevel === 'LOW')
                riskLevel = 'MEDIUM';
        }
        const lifetimeEarned = user.wallet
            ? parseFloat(user.wallet.lifetimeEarned.toString())
            : 0;
        if (amount > lifetimeEarned * 0.5 && amount > 1000) {
            flags.push('LARGE_AMOUNT');
            riskLevel = 'HIGH';
        }
        const lastWeekEarnings = await this.getRecentEarnings(userId, 7);
        if (lastWeekEarnings > lifetimeEarned * 0.7) {
            flags.push('RAPID_EARNINGS');
            riskLevel = 'HIGH';
        }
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
        const requiresManualReview = riskLevel === 'HIGH' || flags.length >= 2;
        return {
            approved: riskLevel !== 'HIGH',
            reason: riskLevel === 'HIGH' ? 'High risk - requires manual review' : undefined,
            riskLevel,
            flags,
            requiresManualReview,
        };
    }
    async getRecentEarnings(userId, days) {
        const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
        const wallet = await this.prisma.wallet.findUnique({
            where: { userId },
        });
        if (!wallet)
            return 0;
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
    async processWithdrawalRequest(userId, amount, paymentMethod, paymentDetails) {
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
        if (amount < this.MIN_WITHDRAWAL) {
            throw new common_1.BadRequestException(`Minimum withdrawal is ${this.MIN_WITHDRAWAL} credits`);
        }
        if (amount > eligibility.currentBalance) {
            throw new common_1.BadRequestException('Insufficient balance');
        }
        const feeBreakdown = this.calculateFeeBreakdown(amount);
        const riskAnalysis = await this.analyzeWithdrawalRisk(userId, amount);
        const wallet = await this.prisma.wallet.findUnique({
            where: { userId },
        });
        if (!wallet) {
            throw new common_1.BadRequestException('Wallet not found');
        }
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
                    amount: new library_1.Decimal(amount),
                    fee: new library_1.Decimal(feeBreakdown.processingFee + feeBreakdown.platformFee),
                    netAmount: new library_1.Decimal(feeBreakdown.netAmount),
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
        this.logger.log(`Withdrawal request ${withdrawal.id} created: ${amount} credits, risk: ${riskAnalysis.riskLevel}`);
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
};
exports.WithdrawalComplianceService = WithdrawalComplianceService;
exports.WithdrawalComplianceService = WithdrawalComplianceService = WithdrawalComplianceService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        config_1.ConfigService])
], WithdrawalComplianceService);
//# sourceMappingURL=withdrawal-compliance.service.js.map