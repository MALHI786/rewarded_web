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
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AdsController = void 0;
const common_1 = require("@nestjs/common");
const ad_event_service_1 = require("./services/ad-event.service");
const reward_lifecycle_service_1 = require("./services/reward-lifecycle.service");
const rate_limiting_service_1 = require("./services/rate-limiting.service");
const ad_fraud_service_1 = require("./services/ad-fraud.service");
const network_registry_1 = require("./adapters/network-registry");
const decorators_1 = require("../auth/decorators");
const types_1 = require("./types");
const dto_1 = require("./dto");
let AdsController = class AdsController {
    adEventService;
    rewardLifecycleService;
    rateLimitingService;
    fraudService;
    networkRegistry;
    constructor(adEventService, rewardLifecycleService, rateLimitingService, fraudService, networkRegistry) {
        this.adEventService = adEventService;
        this.rewardLifecycleService = rewardLifecycleService;
        this.rateLimitingService = rateLimitingService;
        this.fraudService = fraudService;
        this.networkRegistry = networkRegistry;
    }
    async getAvailableAdUnits(userId, query) {
        const adUnits = await this.adEventService.getAvailableAdUnits(userId, query.category, query.type);
        return {
            adUnits,
            disclaimer: 'All offers are sponsored. Complete only if genuinely interested.',
            termsUrl: '/terms',
        };
    }
    async startAdSession(userId, dto, ipAddress, userAgent) {
        const result = await this.adEventService.startAdSession(userId, dto.adUnitId, ipAddress, dto.deviceFingerprint, userAgent);
        return result;
    }
    async recordAdClick(userId, dto, ipAddress, userAgent) {
        const result = await this.adEventService.recordClick({
            userId,
            adUnitId: dto.adUnitId,
            sessionId: dto.sessionId,
            eventType: types_1.AdEventType.AD_CLICK,
            viewDuration: dto.viewDuration,
            ipAddress,
            deviceFingerprint: dto.deviceFingerprint,
            userAgent,
        });
        return {
            success: result.isValid,
            fraudScore: result.fraudScore,
            reason: result.reason,
        };
    }
    async recordAdCompletion(userId, dto, ipAddress, userAgent) {
        const result = await this.adEventService.recordCompletion({
            userId,
            adUnitId: dto.adUnitId,
            sessionId: dto.sessionId,
            eventType: types_1.AdEventType.AD_COMPLETION,
            ipAddress,
            deviceFingerprint: dto.deviceFingerprint,
            userAgent,
        });
        return {
            success: true,
            isValid: result.isValid,
            fraudScore: result.fraudScore,
            rewardClaimId: result.rewardClaimId,
            pendingAmount: result.pendingAmount,
            reason: result.reason,
            message: result.isValid
                ? 'Completion recorded. Reward pending verification.'
                : 'Completion recorded but flagged for review.',
        };
    }
    async getEarningSummary(userId) {
        const summary = await this.rewardLifecycleService.getUserRewardSummary(userId);
        return {
            ...summary,
            platformCutPercent: 30,
            userSharePercent: 70,
        };
    }
    getEarningsTransparency() {
        return {
            example: {
                advertiserPays: 100,
                platformCut: 30,
                platformCutPercent: '30%',
                youReceive: 70,
                youReceivePercent: '70%',
            },
            disclosure: `
                When you complete sponsored offers, advertisers pay for your action.
                We share 70% of this payment with you as credits.
                The remaining 30% covers platform operations, fraud prevention, and development.
                
                All earnings are subject to:
                - Verification by the ad network (usually instant, sometimes up to 24 hours)
                - Fraud checks to protect the platform
                - Our Terms of Service
                
                Pending earnings may be rejected if:
                - The advertiser reports the action as invalid
                - Fraud is detected
                - Terms of Service are violated
            `.trim(),
        };
    }
    async getRewardHistory(userId, query) {
        return this.rewardLifecycleService.getUserRewardHistory(userId, query.status, query.page, query.limit);
    }
    async getRewardDetails(userId, claimId) {
        return this.rewardLifecycleService.getClaimDetails(claimId, userId);
    }
    async getRateLimitStatus(userId) {
        return this.rateLimitingService.getUserRateLimitStatus(userId);
    }
    async handlePostbackGet(network, subId, subIdAlt, userId, transactionId, transactionIdAlt, payout, amount, signature, sigAlt, allParams, ipAddress) {
        const normalizedSubId = subId || subIdAlt || userId || allParams.subid;
        const normalizedTransactionId = transactionId || transactionIdAlt || allParams.trans_id || allParams.lead_id;
        const normalizedPayout = parseFloat(payout || amount || allParams.points || '0');
        const normalizedSignature = signature || sigAlt || allParams.hash;
        if (!normalizedSubId || !normalizedTransactionId) {
            return { status: 'error', message: 'Missing required parameters' };
        }
        const result = await this.rewardLifecycleService.handleNetworkPostback(network, normalizedTransactionId, normalizedSubId, normalizedPayout, { ...allParams, signature: normalizedSignature, ipAddress });
        return { status: result.status, message: 'OK' };
    }
    async handlePostbackPost(network, body, headerSignature, ipAddress) {
        const subId = body.subId || body.sub_id || body.user_id || body.subid;
        const transactionId = body.transactionId || body.transaction_id || body.trans_id;
        const payout = parseFloat(body.payout || body.amount || '0');
        const signature = body.signature || body.sig || headerSignature;
        if (!subId || !transactionId) {
            return { status: 'error', message: 'Missing required parameters' };
        }
        const result = await this.rewardLifecycleService.handleNetworkPostback(network, transactionId, subId, payout, { ...body, signature, ipAddress });
        return { status: result.status, message: 'OK' };
    }
    async getRegisteredNetworks() {
        return {
            networks: this.networkRegistry.getRegisteredNetworks(),
        };
    }
    async adminConfirmReward(claimId) {
        await this.rewardLifecycleService.confirmReward(claimId);
        await this.rewardLifecycleService.creditToWallet(claimId);
        return { success: true, message: 'Reward confirmed and credited' };
    }
    async adminRejectReward(claimId, reason) {
        await this.rewardLifecycleService.rejectReward(claimId, reason);
        return { success: true, message: 'Reward rejected' };
    }
    async adminClawbackReward(claimId, reason) {
        await this.rewardLifecycleService.clawBackReward(claimId, reason);
        return { success: true, message: 'Reward clawed back' };
    }
    async processConfirmedRewards() {
        const result = await this.rewardLifecycleService.processConfirmedRewards();
        return {
            success: true,
            processed: result.processed,
            failed: result.failed,
        };
    }
    async cleanupRateLimits() {
        const cleaned = await this.rateLimitingService.cleanupOldEntries();
        return { success: true, cleaned };
    }
};
exports.AdsController = AdsController;
__decorate([
    (0, common_1.Get)('units'),
    __param(0, (0, decorators_1.CurrentUser)('id')),
    __param(1, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, dto_1.GetAdUnitsQueryDto]),
    __metadata("design:returntype", Promise)
], AdsController.prototype, "getAvailableAdUnits", null);
__decorate([
    (0, common_1.Post)('start'),
    __param(0, (0, decorators_1.CurrentUser)('id')),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Ip)()),
    __param(3, (0, common_1.Headers)('user-agent')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, dto_1.StartAdSessionDto, String, String]),
    __metadata("design:returntype", Promise)
], AdsController.prototype, "startAdSession", null);
__decorate([
    (0, common_1.Post)('click'),
    __param(0, (0, decorators_1.CurrentUser)('id')),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Ip)()),
    __param(3, (0, common_1.Headers)('user-agent')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, dto_1.RecordAdClickDto, String, String]),
    __metadata("design:returntype", Promise)
], AdsController.prototype, "recordAdClick", null);
__decorate([
    (0, common_1.Post)('complete'),
    __param(0, (0, decorators_1.CurrentUser)('id')),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Ip)()),
    __param(3, (0, common_1.Headers)('user-agent')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, dto_1.RecordAdCompletionDto, String, String]),
    __metadata("design:returntype", Promise)
], AdsController.prototype, "recordAdCompletion", null);
__decorate([
    (0, common_1.Get)('earnings'),
    __param(0, (0, decorators_1.CurrentUser)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], AdsController.prototype, "getEarningSummary", null);
__decorate([
    (0, common_1.Get)('earnings/transparency'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", dto_1.EarningsTransparencyResponseDto)
], AdsController.prototype, "getEarningsTransparency", null);
__decorate([
    (0, common_1.Get)('rewards'),
    __param(0, (0, decorators_1.CurrentUser)('id')),
    __param(1, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, dto_1.GetRewardHistoryQueryDto]),
    __metadata("design:returntype", Promise)
], AdsController.prototype, "getRewardHistory", null);
__decorate([
    (0, common_1.Get)('rewards/:id'),
    __param(0, (0, decorators_1.CurrentUser)('id')),
    __param(1, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", Promise)
], AdsController.prototype, "getRewardDetails", null);
__decorate([
    (0, common_1.Get)('limits'),
    __param(0, (0, decorators_1.CurrentUser)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], AdsController.prototype, "getRateLimitStatus", null);
__decorate([
    (0, decorators_1.Public)(),
    (0, common_1.Get)('postback/:network'),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    __param(0, (0, common_1.Param)('network')),
    __param(1, (0, common_1.Query)('subId')),
    __param(2, (0, common_1.Query)('sub_id')),
    __param(3, (0, common_1.Query)('user_id')),
    __param(4, (0, common_1.Query)('transactionId')),
    __param(5, (0, common_1.Query)('transaction_id')),
    __param(6, (0, common_1.Query)('payout')),
    __param(7, (0, common_1.Query)('amount')),
    __param(8, (0, common_1.Query)('signature')),
    __param(9, (0, common_1.Query)('sig')),
    __param(10, (0, common_1.Query)()),
    __param(11, (0, common_1.Ip)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String, String, String, String, String, String, String, String, Object, String]),
    __metadata("design:returntype", Promise)
], AdsController.prototype, "handlePostbackGet", null);
__decorate([
    (0, decorators_1.Public)(),
    (0, common_1.Post)('postback/:network'),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    __param(0, (0, common_1.Param)('network')),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Headers)('x-signature')),
    __param(3, (0, common_1.Ip)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object, String, String]),
    __metadata("design:returntype", Promise)
], AdsController.prototype, "handlePostbackPost", null);
__decorate([
    (0, common_1.Get)('admin/networks'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], AdsController.prototype, "getRegisteredNetworks", null);
__decorate([
    (0, common_1.Post)('admin/rewards/:id/confirm'),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], AdsController.prototype, "adminConfirmReward", null);
__decorate([
    (0, common_1.Post)('admin/rewards/:id/reject'),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)('reason')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", Promise)
], AdsController.prototype, "adminRejectReward", null);
__decorate([
    (0, common_1.Post)('admin/rewards/:id/clawback'),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)('reason')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", Promise)
], AdsController.prototype, "adminClawbackReward", null);
__decorate([
    (0, common_1.Post)('admin/process-confirmed'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], AdsController.prototype, "processConfirmedRewards", null);
__decorate([
    (0, common_1.Post)('admin/cleanup-rate-limits'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], AdsController.prototype, "cleanupRateLimits", null);
exports.AdsController = AdsController = __decorate([
    (0, common_1.Controller)('ads'),
    __metadata("design:paramtypes", [ad_event_service_1.AdEventService,
        reward_lifecycle_service_1.RewardLifecycleService,
        rate_limiting_service_1.RateLimitingService,
        ad_fraud_service_1.AdFraudService,
        network_registry_1.AdNetworkRegistry])
], AdsController);
//# sourceMappingURL=ads.controller.js.map