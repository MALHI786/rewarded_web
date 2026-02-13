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
var RewardsService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.RewardsService = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const library_1 = require("@prisma/client/runtime/library");
const prisma_service_1 = require("../../common/prisma.service");
const fraud_service_1 = require("../fraud/fraud.service");
const wallet_service_1 = require("../wallet/wallet.service");
let RewardsService = RewardsService_1 = class RewardsService {
    prisma;
    configService;
    fraudService;
    walletService;
    logger = new common_1.Logger(RewardsService_1.name);
    platformCommission;
    constructor(prisma, configService, fraudService, walletService) {
        this.prisma = prisma;
        this.configService = configService;
        this.fraudService = fraudService;
        this.walletService = walletService;
        this.platformCommission = parseFloat(this.configService.get('PLATFORM_COMMISSION', '0.30'));
    }
    calculateRewardSplit(advertiserPayout) {
        const platformRevenue = advertiserPayout * this.platformCommission;
        const userCredits = advertiserPayout - platformRevenue;
        return {
            userCredits: Math.round(userCredits * 100) / 100,
            platformRevenue: Math.round(platformRevenue * 100) / 100,
            totalPayout: advertiserPayout,
        };
    }
    async getOffers(category, page = 1, limit = 20) {
        const where = { isActive: true };
        if (category) {
            where.category = category;
        }
        const [offers, total] = await Promise.all([
            this.prisma.offer.findMany({
                where,
                skip: (page - 1) * limit,
                take: limit,
                orderBy: { payoutUser: 'desc' },
            }),
            this.prisma.offer.count({ where }),
        ]);
        return {
            offers,
            pagination: {
                page,
                limit,
                total,
                pages: Math.ceil(total / limit),
            },
        };
    }
    async getOffer(id) {
        const offer = await this.prisma.offer.findUnique({ where: { id } });
        if (!offer) {
            throw new common_1.NotFoundException('Offer not found');
        }
        return offer;
    }
    async startOffer(userId, offerId, ipAddress, deviceFingerprint, userAgent) {
        const offer = await this.getOffer(offerId);
        const fraudCheck = await this.fraudService.checkOfferStartAllowed(userId, ipAddress, deviceFingerprint);
        if (!fraudCheck.allowed) {
            throw new common_1.BadRequestException(fraudCheck.reason);
        }
        if (deviceFingerprint) {
            await this.fraudService.trackDevice(userId, deviceFingerprint, ipAddress, userAgent);
        }
        const trackingUrl = `${offer.targetUrl}?subId=${userId}&offerId=${offer.externalId}`;
        return {
            trackingUrl,
            offer: {
                id: offer.id,
                title: offer.title,
                payout: offer.payoutUser,
                instructions: offer.instructions,
            },
        };
    }
    async handlePostback(network, data) {
        this.logger.log(`Postback received from ${network}: ${JSON.stringify(data)}`);
        const isValid = this.verifyPostbackSignature(network, data);
        if (!isValid) {
            this.logger.warn(`Invalid postback signature from ${network}`);
            throw new common_1.BadRequestException('Invalid postback signature');
        }
        const existingCompletion = await this.prisma.offerCompletion.findUnique({
            where: { transactionId: data.transactionId },
        });
        if (existingCompletion) {
            this.logger.log(`Duplicate postback: ${data.transactionId}`);
            return { status: 'duplicate', message: 'Transaction already processed' };
        }
        const user = await this.prisma.user.findUnique({
            where: { id: data.subId },
            include: { wallet: true },
        });
        if (!user) {
            this.logger.warn(`User not found for postback: ${data.subId}`);
            return { status: 'error', message: 'User not found' };
        }
        let offer = await this.prisma.offer.findFirst({
            where: { externalId: data.offerId || 'unknown', network },
        });
        if (!offer) {
            const split = this.calculateRewardSplit(data.payout);
            offer = await this.prisma.offer.create({
                data: {
                    externalId: data.offerId || `${network}-${Date.now()}`,
                    network,
                    title: `${network} Offer`,
                    targetUrl: '',
                    payoutAdvertiser: new library_1.Decimal(data.payout),
                    payoutUser: new library_1.Decimal(split.userCredits),
                    payoutPlatform: new library_1.Decimal(split.platformRevenue),
                },
            });
        }
        const fraudResult = await this.fraudService.runPostbackFraudChecks(user.id, data.ipAddress, offer.id);
        if (fraudResult.blocked) {
            this.logger.warn(`Postback blocked by fraud check: ${fraudResult.reason}`);
            await this.prisma.offerCompletion.create({
                data: {
                    userId: user.id,
                    offerId: offer.id,
                    transactionId: data.transactionId,
                    earnedCredits: new library_1.Decimal(0),
                    status: 'REJECTED',
                    ipAddress: data.ipAddress,
                    userAgent: data.userAgent,
                    postbackData: data,
                },
            });
            return {
                status: 'blocked',
                reason: fraudResult.reason,
            };
        }
        const split = this.calculateRewardSplit(data.payout);
        const completion = await this.prisma.offerCompletion.create({
            data: {
                userId: user.id,
                offerId: offer.id,
                transactionId: data.transactionId,
                earnedCredits: new library_1.Decimal(split.userCredits),
                status: fraudResult.requiresReview ? 'PENDING' : 'APPROVED',
                ipAddress: data.ipAddress,
                userAgent: data.userAgent,
                postbackData: data,
                verifiedAt: fraudResult.requiresReview ? null : new Date(),
            },
        });
        if (!fraudResult.requiresReview) {
            await this.walletService.creditReward(user.id, split.userCredits, 'offer_completion', completion.id, `Reward for completing offer: ${offer.title}`);
        }
        this.logger.log(`Postback processed: User ${user.id} earned ${split.userCredits} credits`);
        return {
            status: fraudResult.requiresReview ? 'pending_review' : 'success',
            credited: fraudResult.requiresReview ? 0 : split.userCredits,
        };
    }
    verifyPostbackSignature(network, data) {
        const secrets = {
            adgate: this.configService.get('ADGATE_SECRET', ''),
            offertoro: this.configService.get('OFFERTORO_SECRET', ''),
            cpalead: this.configService.get('CPALEAD_SECRET', ''),
        };
        const secret = secrets[network.toLowerCase()];
        if (!secret && this.configService.get('NODE_ENV') === 'development') {
            return true;
        }
        if (data.signature) {
            return data.signature === secret;
        }
        return true;
    }
    async getUserRewardHistory(userId, page = 1, limit = 20) {
        const [completions, total] = await Promise.all([
            this.prisma.offerCompletion.findMany({
                where: { userId },
                include: { offer: true },
                orderBy: { completedAt: 'desc' },
                skip: (page - 1) * limit,
                take: limit,
            }),
            this.prisma.offerCompletion.count({ where: { userId } }),
        ]);
        return {
            completions,
            pagination: {
                page,
                limit,
                total,
                pages: Math.ceil(total / limit),
            },
        };
    }
    async getUserStats(userId) {
        const [allCompletions, approvedCompletions] = await Promise.all([
            this.prisma.offerCompletion.findMany({
                where: { userId },
            }),
            this.prisma.offerCompletion.findMany({
                where: { userId, status: 'APPROVED' },
            }),
        ]);
        const totalEarned = approvedCompletions.reduce((sum, c) => sum + parseFloat(c.earnedCredits.toString()), 0);
        const pendingEarnings = allCompletions
            .filter((c) => c.status === 'PENDING')
            .reduce((sum, c) => sum + parseFloat(c.earnedCredits.toString()), 0);
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const todayCompletions = approvedCompletions.filter((c) => c.completedAt >= today);
        const todayEarned = todayCompletions.reduce((sum, c) => sum + parseFloat(c.earnedCredits.toString()), 0);
        return {
            totalEarned,
            totalCompleted: allCompletions.length,
            totalApproved: approvedCompletions.length,
            totalPending: allCompletions.filter((c) => c.status === 'PENDING').length,
            pendingEarnings,
            todayEarned,
            todayCompletions: todayCompletions.length,
        };
    }
};
exports.RewardsService = RewardsService;
exports.RewardsService = RewardsService = RewardsService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        config_1.ConfigService,
        fraud_service_1.FraudService,
        wallet_service_1.WalletService])
], RewardsService);
//# sourceMappingURL=rewards.service.js.map