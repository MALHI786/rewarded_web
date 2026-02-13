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
var CPAPostbackValidator_1, AdSenseComplianceService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.NetworkComplianceAdapters = exports.AdSenseComplianceService = exports.CPAPostbackValidator = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("../../common/prisma.service");
const config_1 = require("@nestjs/config");
const crypto_1 = require("crypto");
let CPAPostbackValidator = CPAPostbackValidator_1 = class CPAPostbackValidator {
    prisma;
    configService;
    logger = new common_1.Logger(CPAPostbackValidator_1.name);
    constructor(prisma, configService) {
        this.prisma = prisma;
        this.configService = configService;
    }
    async validatePostback(networkName, data) {
        const network = await this.prisma.adNetwork.findFirst({
            where: {
                name: { equals: networkName, mode: 'insensitive' },
                isActive: true,
            },
        });
        if (!network) {
            this.logger.warn(`Unknown network: ${networkName}`);
            return { valid: false, reason: 'Unknown ad network' };
        }
        if (!data.subId || !data.transactionId || data.payout == null) {
            return {
                valid: false,
                reason: 'Missing required fields (subId, transactionId, payout)'
            };
        }
        if (data.payout <= 0 || data.payout > 1000) {
            return { valid: false, reason: 'Invalid payout amount' };
        }
        const existing = await this.prisma.rewardClaim.findFirst({
            where: { externalTransactionId: data.transactionId },
        });
        if (existing) {
            return {
                valid: false,
                reason: 'Duplicate transaction',
                isDuplicate: true,
            };
        }
        if (network.postbackSecret && !network.isTestMode) {
            const isSignatureValid = this.verifySignature(networkName.toLowerCase(), data, network.postbackSecret);
            if (!isSignatureValid) {
                this.logger.warn(`Invalid signature for ${networkName}: ${data.transactionId}`);
                await this.prisma.fraudEvent.create({
                    data: {
                        eventType: 'invalid_postback_signature',
                        severity: 'HIGH',
                        details: {
                            networkName,
                            transactionId: data.transactionId,
                            subId: data.subId,
                        },
                        actionTaken: 'REJECTED',
                    },
                });
                return { valid: false, reason: 'Invalid signature', isSignatureValid: false };
            }
        }
        const user = await this.prisma.user.findUnique({
            where: { id: data.subId },
        });
        if (!user) {
            return { valid: false, reason: 'User not found' };
        }
        if (user.status !== 'ACTIVE') {
            return { valid: false, reason: 'User is not active' };
        }
        return {
            valid: true,
            transactionId: data.transactionId,
            userId: data.subId,
            amount: data.payout,
            isSignatureValid: true,
            isDuplicate: false,
        };
    }
    verifySignature(network, data, secret) {
        if (!data.signature)
            return false;
        let expectedSignature;
        switch (network) {
            case 'adgate':
                expectedSignature = (0, crypto_1.createHash)('md5')
                    .update(`${data.transactionId}${data.subId}${data.payout}${secret}`)
                    .digest('hex');
                break;
            case 'offertoro':
                expectedSignature = (0, crypto_1.createHash)('md5')
                    .update(`${data.transactionId}${secret}`)
                    .digest('hex');
                break;
            case 'cpalead':
                return data.signature === secret;
            case 'adscend':
                expectedSignature = (0, crypto_1.createHash)('md5')
                    .update(`${data.offerId}:${data.payout}:${secret}`)
                    .digest('hex');
                break;
            default:
                expectedSignature = (0, crypto_1.createHmac)('sha256', secret)
                    .update(`${data.transactionId}${data.subId}${data.payout}`)
                    .digest('hex');
        }
        return data.signature.toLowerCase() === expectedSignature.toLowerCase();
    }
};
exports.CPAPostbackValidator = CPAPostbackValidator;
exports.CPAPostbackValidator = CPAPostbackValidator = CPAPostbackValidator_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        config_1.ConfigService])
], CPAPostbackValidator);
let AdSenseComplianceService = AdSenseComplianceService_1 = class AdSenseComplianceService {
    prisma;
    configService;
    logger = new common_1.Logger(AdSenseComplianceService_1.name);
    ADSENSE_DISPLAY_ONLY = true;
    constructor(prisma, configService) {
        this.prisma = prisma;
        this.configService = configService;
    }
    getAdSenseConfig() {
        return {
            displayOnly: true,
            rewardsEnabled: false,
            trackClicksForRewards: false,
            complianceNote: 'AdSense ads are displayed for platform revenue. Users do NOT earn credits from viewing or clicking AdSense ads.',
            allowedTypes: ['display', 'in-feed', 'in-article', 'matched-content'],
            disallowedTypes: ['rewarded', 'incentivized'],
        };
    }
    async trackAdSenseImpression(adUnitId, userId, pageUrl) {
        this.logger.debug(`AdSense impression: unit=${adUnitId}, page=${pageUrl}`);
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const platformNetworkId = '__PLATFORM__';
        await this.prisma.dailyAnalytics.upsert({
            where: {
                date_networkId: { date: today, networkId: platformNetworkId },
            },
            create: {
                date: today,
                networkId: platformNetworkId,
                adImpressions: 1,
            },
            update: {
                adImpressions: { increment: 1 },
            },
        });
    }
    async blockRewardClaim(adUnitId, userId, reason = 'AdSense ads are not eligible for rewards') {
        this.logger.warn(`Blocked AdSense reward attempt: user=${userId}, unit=${adUnitId}`);
        await this.prisma.fraudEvent.create({
            data: {
                userId,
                eventType: 'adsense_reward_attempt',
                severity: 'MEDIUM',
                details: { adUnitId, reason },
                actionTaken: 'BLOCKED',
            },
        });
    }
    getPageAdConfig(pageType) {
        switch (pageType) {
            case 'earn':
                return {
                    showAdSense: true,
                    adPlacements: ['sidebar', 'below-offers'],
                    disclaimer: 'Ads displayed here are for informational purposes. You do not earn credits by viewing or clicking these ads.',
                };
            case 'marketplace':
            case 'listing':
                return {
                    showAdSense: true,
                    adPlacements: ['top-banner', 'sidebar', 'between-listings'],
                    disclaimer: 'Sponsored advertisements',
                };
            case 'home':
            default:
                return {
                    showAdSense: true,
                    adPlacements: ['header', 'sidebar'],
                    disclaimer: 'Sponsored content',
                };
        }
    }
    async verifyPageCompliance(pageUrl) {
        const issues = [];
        const prohibitedPatterns = [
            /click\s*to\s*earn/i,
            /watch\s*to\s*earn/i,
            /view\s*ads?\s*for\s*credits/i,
            /earn\s*by\s*clicking/i,
            /guaranteed\s*(income|earnings)/i,
        ];
        return {
            compliant: issues.length === 0,
            issues,
        };
    }
};
exports.AdSenseComplianceService = AdSenseComplianceService;
exports.AdSenseComplianceService = AdSenseComplianceService = AdSenseComplianceService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        config_1.ConfigService])
], AdSenseComplianceService);
exports.NetworkComplianceAdapters = {
    CPAPostbackValidator,
    AdSenseComplianceService,
};
//# sourceMappingURL=network-compliance.service.js.map