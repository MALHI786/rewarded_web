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
var RewardLifecycleService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.RewardLifecycleService = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("../../../common/prisma.service");
const wallet_service_1 = require("../../wallet/wallet.service");
const library_1 = require("@prisma/client/runtime/library");
let RewardLifecycleService = RewardLifecycleService_1 = class RewardLifecycleService {
    prisma;
    walletService;
    logger = new common_1.Logger(RewardLifecycleService_1.name);
    constructor(prisma, walletService) {
        this.prisma = prisma;
        this.walletService = walletService;
    }
    async startValidation(rewardClaimId) {
        const claim = await this.prisma.rewardClaim.findUnique({
            where: { id: rewardClaimId },
            include: { adUnit: true, network: true },
        });
        if (!claim) {
            throw new common_1.NotFoundException('Reward claim not found');
        }
        if (claim.status !== 'PENDING') {
            throw new common_1.BadRequestException(`Cannot validate claim in ${claim.status} status`);
        }
        const updated = await this.prisma.rewardClaim.update({
            where: { id: rewardClaimId },
            data: {
                status: 'VALIDATING',
                validatingAt: new Date(),
            },
            include: { adUnit: true, network: true },
        });
        this.logger.log(`Reward ${rewardClaimId} moved to VALIDATING`);
        return this.mapToClaimInfo(updated);
    }
    async confirmReward(rewardClaimId, networkPostbackData) {
        const claim = await this.prisma.rewardClaim.findUnique({
            where: { id: rewardClaimId },
            include: { adUnit: true, network: true },
        });
        if (!claim) {
            throw new common_1.NotFoundException('Reward claim not found');
        }
        if (!['PENDING', 'VALIDATING'].includes(claim.status)) {
            throw new common_1.BadRequestException(`Cannot confirm claim in ${claim.status} status`);
        }
        const updated = await this.prisma.rewardClaim.update({
            where: { id: rewardClaimId },
            data: {
                status: 'CONFIRMED',
                confirmedAt: new Date(),
                networkPostbackData: networkPostbackData || claim.networkPostbackData,
            },
            include: { adUnit: true, network: true },
        });
        this.logger.log(`Reward ${rewardClaimId} CONFIRMED`);
        return this.mapToClaimInfo(updated);
    }
    async creditToWallet(rewardClaimId) {
        const claim = await this.prisma.rewardClaim.findUnique({
            where: { id: rewardClaimId },
            include: { adUnit: true, network: true },
        });
        if (!claim) {
            throw new common_1.NotFoundException('Reward claim not found');
        }
        if (claim.status !== 'CONFIRMED') {
            throw new common_1.BadRequestException(`Cannot credit claim in ${claim.status} status. Must be CONFIRMED first.`);
        }
        const userAmount = parseFloat(claim.userAmount.toString());
        const { transaction } = await this.walletService.creditReward(claim.userId, userAmount, 'reward_claim', claim.id, `Reward: ${claim.adUnit.title} (70% of ${claim.grossAmount} credits)`);
        const updated = await this.prisma.rewardClaim.update({
            where: { id: rewardClaimId },
            data: {
                status: 'CREDITED',
                creditedAt: new Date(),
                walletTransactionId: transaction.id,
            },
            include: { adUnit: true, network: true },
        });
        this.logger.log(`Reward ${rewardClaimId} CREDITED: ${userAmount} credits to user ${claim.userId}. ` +
            `Platform cut: ${claim.platformCut} credits`);
        return this.mapToClaimInfo(updated);
    }
    async rejectReward(rewardClaimId, reason) {
        const claim = await this.prisma.rewardClaim.findUnique({
            where: { id: rewardClaimId },
            include: { adUnit: true, network: true },
        });
        if (!claim) {
            throw new common_1.NotFoundException('Reward claim not found');
        }
        if (claim.status === 'CREDITED' || claim.status === 'CLAWED_BACK') {
            throw new common_1.BadRequestException(`Cannot reject claim in ${claim.status} status`);
        }
        const updated = await this.prisma.rewardClaim.update({
            where: { id: rewardClaimId },
            data: {
                status: 'REJECTED',
                rejectedAt: new Date(),
                rejectionReason: reason,
            },
            include: { adUnit: true, network: true },
        });
        this.logger.warn(`Reward ${rewardClaimId} REJECTED: ${reason}`);
        return this.mapToClaimInfo(updated);
    }
    async clawBackReward(rewardClaimId, reason) {
        const claim = await this.prisma.rewardClaim.findUnique({
            where: { id: rewardClaimId },
            include: { adUnit: true, network: true },
        });
        if (!claim) {
            throw new common_1.NotFoundException('Reward claim not found');
        }
        if (claim.status !== 'CREDITED') {
            throw new common_1.BadRequestException(`Can only claw back CREDITED claims`);
        }
        const userAmount = parseFloat(claim.userAmount.toString());
        try {
            await this.walletService.debitCredits(claim.userId, userAmount, 'reward_clawback', claim.id, `Clawback: ${reason}`);
        }
        catch (error) {
            this.logger.warn(`Could not debit clawback amount: ${error.message}`);
        }
        const updated = await this.prisma.rewardClaim.update({
            where: { id: rewardClaimId },
            data: {
                status: 'CLAWED_BACK',
                clawedBackAt: new Date(),
                rejectionReason: `Clawback: ${reason}`,
            },
            include: { adUnit: true, network: true },
        });
        this.logger.warn(`Reward ${rewardClaimId} CLAWED_BACK: ${reason}`);
        return this.mapToClaimInfo(updated);
    }
    async processConfirmedRewards() {
        const confirmedClaims = await this.prisma.rewardClaim.findMany({
            where: { status: 'CONFIRMED' },
            take: 100,
        });
        let processed = 0;
        let failed = 0;
        for (const claim of confirmedClaims) {
            try {
                await this.creditToWallet(claim.id);
                processed++;
            }
            catch (error) {
                this.logger.error(`Failed to credit reward ${claim.id}: ${error.message}`);
                failed++;
            }
        }
        return { processed, failed };
    }
    async handleNetworkPostback(networkName, transactionId, userId, payout, postbackData) {
        let claim = await this.prisma.rewardClaim.findUnique({
            where: { externalTransactionId: transactionId },
        });
        if (claim) {
            if (claim.status === 'PENDING' || claim.status === 'VALIDATING') {
                await this.confirmReward(claim.id, postbackData);
                await this.creditToWallet(claim.id);
                return { status: 'credited', rewardClaimId: claim.id };
            }
            return { status: 'already_processed', rewardClaimId: claim.id };
        }
        const network = await this.prisma.adNetwork.findUnique({
            where: { name: networkName },
        });
        if (!network) {
            this.logger.warn(`Unknown network: ${networkName}`);
            return { status: 'unknown_network' };
        }
        const platformCut = payout * parseFloat(network.defaultPlatformSplit.toString());
        const userAmount = payout - platformCut;
        let adUnit = await this.prisma.adUnit.findFirst({
            where: { networkId: network.id, externalId: postbackData.offerId || 'generic' },
        });
        if (!adUnit) {
            adUnit = await this.prisma.adUnit.create({
                data: {
                    networkId: network.id,
                    externalId: postbackData.offerId || `${networkName}-generic`,
                    name: `${networkName} Offer`,
                    type: 'OFFER_WALL',
                    title: `${networkName} Offer`,
                    payoutAmount: new library_1.Decimal(payout),
                    userPayout: new library_1.Decimal(userAmount),
                    platformPayout: new library_1.Decimal(platformCut),
                },
            });
        }
        claim = await this.prisma.rewardClaim.create({
            data: {
                userId,
                adUnitId: adUnit.id,
                networkId: network.id,
                externalTransactionId: transactionId,
                sessionId: `postback-${transactionId}`,
                grossAmount: new library_1.Decimal(payout),
                platformCut: new library_1.Decimal(platformCut),
                userAmount: new library_1.Decimal(userAmount),
                status: 'CONFIRMED',
                confirmedAt: new Date(),
                networkPostbackData: postbackData,
            },
        });
        await this.creditToWallet(claim.id);
        this.logger.log(`Postback processed: user=${userId}, amount=${userAmount}, transactionId=${transactionId}`);
        return { status: 'credited', rewardClaimId: claim.id };
    }
    async getUserRewardSummary(userId) {
        const now = new Date();
        const todayStart = new Date(now);
        todayStart.setHours(0, 0, 0, 0);
        const weekStart = new Date(now);
        weekStart.setDate(weekStart.getDate() - 7);
        const monthStart = new Date(now);
        monthStart.setMonth(monthStart.getMonth() - 1);
        const claims = await this.prisma.rewardClaim.findMany({
            where: { userId },
        });
        const credited = claims.filter(c => c.status === 'CREDITED');
        const pending = claims.filter(c => ['PENDING', 'VALIDATING', 'CONFIRMED'].includes(c.status));
        const rejected = claims.filter(c => ['REJECTED', 'CLAWED_BACK'].includes(c.status));
        const sumUserAmount = (arr) => arr.reduce((sum, c) => sum + parseFloat(c.userAmount.toString()), 0);
        const todayCredited = credited.filter(c => c.creditedAt && c.creditedAt >= todayStart);
        const weekCredited = credited.filter(c => c.creditedAt && c.creditedAt >= weekStart);
        const monthCredited = credited.filter(c => c.creditedAt && c.creditedAt >= monthStart);
        return {
            available: sumUserAmount(credited),
            pending: sumUserAmount(pending),
            lifetime: sumUserAmount(credited),
            todayEarned: sumUserAmount(todayCredited),
            thisWeekEarned: sumUserAmount(weekCredited),
            thisMonthEarned: sumUserAmount(monthCredited),
            pendingClaims: pending.length,
            totalClaims: claims.length,
            rejectedClaims: rejected.length,
        };
    }
    async getUserRewardHistory(userId, status, page = 1, limit = 20) {
        const where = { userId };
        if (status)
            where.status = status;
        const [claims, total] = await Promise.all([
            this.prisma.rewardClaim.findMany({
                where,
                include: { adUnit: true, network: true },
                orderBy: { createdAt: 'desc' },
                skip: (page - 1) * limit,
                take: limit,
            }),
            this.prisma.rewardClaim.count({ where }),
        ]);
        return {
            claims: claims.map(c => this.mapToClaimInfo(c)),
            total,
            page,
            pages: Math.ceil(total / limit),
        };
    }
    async getClaimDetails(claimId, userId) {
        const where = { id: claimId };
        if (userId)
            where.userId = userId;
        const claim = await this.prisma.rewardClaim.findFirst({
            where,
            include: { adUnit: true, network: true },
        });
        if (!claim) {
            throw new common_1.NotFoundException('Reward claim not found');
        }
        return this.mapToClaimInfo(claim);
    }
    mapToClaimInfo(claim) {
        return {
            id: claim.id,
            userId: claim.userId,
            grossAmount: parseFloat(claim.grossAmount.toString()),
            platformCut: parseFloat(claim.platformCut.toString()),
            userAmount: parseFloat(claim.userAmount.toString()),
            status: claim.status,
            pendingAt: claim.pendingAt,
            confirmedAt: claim.confirmedAt,
            creditedAt: claim.creditedAt,
            rejectedAt: claim.rejectedAt,
            rejectionReason: claim.rejectionReason,
            adUnitName: claim.adUnit?.title,
            networkName: claim.network?.displayName,
        };
    }
};
exports.RewardLifecycleService = RewardLifecycleService;
exports.RewardLifecycleService = RewardLifecycleService = RewardLifecycleService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        wallet_service_1.WalletService])
], RewardLifecycleService);
//# sourceMappingURL=reward-lifecycle.service.js.map