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
exports.RewardsController = void 0;
const common_1 = require("@nestjs/common");
const rewards_service_1 = require("./rewards.service");
const dto_1 = require("./dto");
const decorators_1 = require("../auth/decorators");
let RewardsController = class RewardsController {
    rewardsService;
    constructor(rewardsService) {
        this.rewardsService = rewardsService;
    }
    async getOffers(category, page, limit) {
        return this.rewardsService.getOffers(category, parseInt(page || '1'), parseInt(limit || '20'));
    }
    async getOffer(id) {
        return this.rewardsService.getOffer(id);
    }
    async startOffer(offerId, userId, ipAddress, userAgent, dto) {
        return this.rewardsService.startOffer(userId, offerId, ipAddress, dto.deviceFingerprint, userAgent);
    }
    async getRewardHistory(userId, page, limit) {
        return this.rewardsService.getUserRewardHistory(userId, parseInt(page || '1'), parseInt(limit || '20'));
    }
    async getRewardStats(userId) {
        return this.rewardsService.getUserStats(userId);
    }
    async handlePostbackGet(network, subId, offerId, transactionId, payout, status, signature, ipAddress, userAgent) {
        return this.rewardsService.handlePostback(network, {
            subId,
            offerId,
            transactionId,
            payout: parseFloat(payout),
            status,
            signature,
            ipAddress,
            userAgent,
        });
    }
    async handlePostbackPost(network, body, ipAddress, userAgent) {
        return this.rewardsService.handlePostback(network, {
            ...body,
            payout: parseFloat(body.payout),
            ipAddress,
            userAgent,
        });
    }
};
exports.RewardsController = RewardsController;
__decorate([
    (0, common_1.Get)('offers'),
    __param(0, (0, common_1.Query)('category')),
    __param(1, (0, common_1.Query)('page')),
    __param(2, (0, common_1.Query)('limit')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String]),
    __metadata("design:returntype", Promise)
], RewardsController.prototype, "getOffers", null);
__decorate([
    (0, common_1.Get)('offers/:id'),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], RewardsController.prototype, "getOffer", null);
__decorate([
    (0, common_1.Post)('offers/:id/start'),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, decorators_1.CurrentUser)('id')),
    __param(2, (0, common_1.Ip)()),
    __param(3, (0, common_1.Headers)('user-agent')),
    __param(4, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String, String, dto_1.StartOfferDto]),
    __metadata("design:returntype", Promise)
], RewardsController.prototype, "startOffer", null);
__decorate([
    (0, common_1.Get)('rewards/history'),
    __param(0, (0, decorators_1.CurrentUser)('id')),
    __param(1, (0, common_1.Query)('page')),
    __param(2, (0, common_1.Query)('limit')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String]),
    __metadata("design:returntype", Promise)
], RewardsController.prototype, "getRewardHistory", null);
__decorate([
    (0, common_1.Get)('rewards/stats'),
    __param(0, (0, decorators_1.CurrentUser)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], RewardsController.prototype, "getRewardStats", null);
__decorate([
    (0, decorators_1.Public)(),
    (0, common_1.Get)('postback/:network'),
    __param(0, (0, common_1.Param)('network')),
    __param(1, (0, common_1.Query)('subId')),
    __param(2, (0, common_1.Query)('offerId')),
    __param(3, (0, common_1.Query)('transactionId')),
    __param(4, (0, common_1.Query)('payout')),
    __param(5, (0, common_1.Query)('status')),
    __param(6, (0, common_1.Query)('signature')),
    __param(7, (0, common_1.Ip)()),
    __param(8, (0, common_1.Headers)('user-agent')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String, String, String, String, String, String, String]),
    __metadata("design:returntype", Promise)
], RewardsController.prototype, "handlePostbackGet", null);
__decorate([
    (0, decorators_1.Public)(),
    (0, common_1.Post)('postback/:network'),
    __param(0, (0, common_1.Param)('network')),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Ip)()),
    __param(3, (0, common_1.Headers)('user-agent')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object, String, String]),
    __metadata("design:returntype", Promise)
], RewardsController.prototype, "handlePostbackPost", null);
exports.RewardsController = RewardsController = __decorate([
    (0, common_1.Controller)(),
    __metadata("design:paramtypes", [rewards_service_1.RewardsService])
], RewardsController);
//# sourceMappingURL=rewards.controller.js.map