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
exports.ComplianceController = void 0;
const common_1 = require("@nestjs/common");
const jwt_auth_guard_1 = require("../auth/guards/jwt-auth.guard");
const roles_guard_1 = require("../auth/guards/roles.guard");
const roles_decorator_1 = require("../auth/decorators/roles.decorator");
const public_decorator_1 = require("../auth/decorators/public.decorator");
const production_safety_service_1 = require("./production-safety.service");
const compliance_guards_service_1 = require("./compliance-guards.service");
const withdrawal_compliance_service_1 = require("./withdrawal-compliance.service");
const network_compliance_service_1 = require("./network-compliance.service");
const user_notices_service_1 = require("./user-notices.service");
let ComplianceController = class ComplianceController {
    productionSafety;
    complianceGuards;
    withdrawalCompliance;
    cpaValidator;
    adSenseCompliance;
    userNotices;
    constructor(productionSafety, complianceGuards, withdrawalCompliance, cpaValidator, adSenseCompliance, userNotices) {
        this.productionSafety = productionSafety;
        this.complianceGuards = complianceGuards;
        this.withdrawalCompliance = withdrawalCompliance;
        this.cpaValidator = cpaValidator;
        this.adSenseCompliance = adSenseCompliance;
        this.userNotices = userNotices;
    }
    getNoticesForPage(pageType) {
        return this.userNotices.getNoticesForPage(pageType);
    }
    getDisclaimers() {
        return this.userNotices.getLegalDisclaimers();
    }
    getCriticalNotices() {
        return this.userNotices.getCriticalNotices();
    }
    getShortDisclaimer() {
        return { disclaimer: this.userNotices.getShortDisclaimer() };
    }
    async getWithdrawalEligibility(req) {
        return this.withdrawalCompliance.checkWithdrawalEligibility(req.user.id);
    }
    getWithdrawalFees(amount) {
        return this.withdrawalCompliance.calculateFeeBreakdown(parseFloat(amount) || 0);
    }
    getRewardDelays() {
        return {
            AD_VIEW: this.complianceGuards.getRewardDelay('AD_VIEW'),
            OFFER_COMPLETION: this.complianceGuards.getRewardDelay('OFFER_COMPLETION'),
            REFERRAL: this.complianceGuards.getRewardDelay('REFERRAL'),
            SURVEY: this.complianceGuards.getRewardDelay('SURVEY'),
        };
    }
    getAdSenseConfig() {
        return this.adSenseCompliance.getAdSenseConfig();
    }
    getAdPlacements(pageType) {
        return this.adSenseCompliance.getPageAdConfig(pageType);
    }
    async getSafetyStatus() {
        return this.productionSafety.getSafetyStatus();
    }
    async checkSuspiciousActivity() {
        return this.productionSafety.checkSuspiciousActivity();
    }
    async disableAds(req, reason) {
        await this.productionSafety.disableAds(reason, req.user.id);
        return { success: true, message: 'Ads disabled' };
    }
    async enableAds(req) {
        await this.productionSafety.enableAds(req.user.id);
        return { success: true, message: 'Ads enabled' };
    }
    async disableRewards(req, reason) {
        await this.productionSafety.disableRewards(reason, req.user.id);
        return { success: true, message: 'Rewards disabled' };
    }
    async enableRewards(req) {
        await this.productionSafety.enableRewards(req.user.id);
        return { success: true, message: 'Rewards enabled' };
    }
    async disableWithdrawals(req, reason) {
        await this.productionSafety.disableWithdrawals(reason, req.user.id);
        return { success: true, message: 'Withdrawals disabled' };
    }
    async enableWithdrawals(req) {
        await this.productionSafety.enableWithdrawals(req.user.id);
        return { success: true, message: 'Withdrawals enabled' };
    }
    async handlePostback(network, query) {
        const result = await this.cpaValidator.validatePostback(network, {
            subId: query.subId || query.sub_id || query.userId,
            transactionId: query.transactionId || query.transaction_id || query.txn,
            offerId: query.offerId || query.offer_id,
            payout: parseFloat(query.payout || query.amount || '0'),
            status: query.status,
            signature: query.signature || query.sig || query.hash,
            ip: query.ip,
            timestamp: query.timestamp,
        });
        if (result.valid) {
            return { status: 'ok', message: 'Postback received' };
        }
        else {
            return { status: 'error', message: result.reason };
        }
    }
};
exports.ComplianceController = ComplianceController;
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Get)('notices/:pageType'),
    __param(0, (0, common_1.Param)('pageType')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], ComplianceController.prototype, "getNoticesForPage", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Get)('disclaimers'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], ComplianceController.prototype, "getDisclaimers", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Get)('notices/critical'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], ComplianceController.prototype, "getCriticalNotices", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Get)('disclaimer/short'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], ComplianceController.prototype, "getShortDisclaimer", null);
__decorate([
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard),
    (0, common_1.Get)('withdrawal/eligibility'),
    __param(0, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], ComplianceController.prototype, "getWithdrawalEligibility", null);
__decorate([
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard),
    (0, common_1.Get)('withdrawal/fees'),
    __param(0, (0, common_1.Query)('amount')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], ComplianceController.prototype, "getWithdrawalFees", null);
__decorate([
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard),
    (0, common_1.Get)('reward-delays'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], ComplianceController.prototype, "getRewardDelays", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Get)('adsense/config'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], ComplianceController.prototype, "getAdSenseConfig", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Get)('adsense/placements/:pageType'),
    __param(0, (0, common_1.Param)('pageType')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], ComplianceController.prototype, "getAdPlacements", null);
__decorate([
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, roles_guard_1.RolesGuard),
    (0, roles_decorator_1.Roles)('ADMIN'),
    (0, common_1.Get)('admin/safety-status'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], ComplianceController.prototype, "getSafetyStatus", null);
__decorate([
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, roles_guard_1.RolesGuard),
    (0, roles_decorator_1.Roles)('ADMIN'),
    (0, common_1.Get)('admin/suspicious-activity'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], ComplianceController.prototype, "checkSuspiciousActivity", null);
__decorate([
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, roles_guard_1.RolesGuard),
    (0, roles_decorator_1.Roles)('ADMIN'),
    (0, common_1.Post)('admin/disable-ads'),
    __param(0, (0, common_1.Request)()),
    __param(1, (0, common_1.Body)('reason')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", Promise)
], ComplianceController.prototype, "disableAds", null);
__decorate([
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, roles_guard_1.RolesGuard),
    (0, roles_decorator_1.Roles)('ADMIN'),
    (0, common_1.Post)('admin/enable-ads'),
    __param(0, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], ComplianceController.prototype, "enableAds", null);
__decorate([
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, roles_guard_1.RolesGuard),
    (0, roles_decorator_1.Roles)('ADMIN'),
    (0, common_1.Post)('admin/disable-rewards'),
    __param(0, (0, common_1.Request)()),
    __param(1, (0, common_1.Body)('reason')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", Promise)
], ComplianceController.prototype, "disableRewards", null);
__decorate([
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, roles_guard_1.RolesGuard),
    (0, roles_decorator_1.Roles)('ADMIN'),
    (0, common_1.Post)('admin/enable-rewards'),
    __param(0, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], ComplianceController.prototype, "enableRewards", null);
__decorate([
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, roles_guard_1.RolesGuard),
    (0, roles_decorator_1.Roles)('ADMIN'),
    (0, common_1.Post)('admin/disable-withdrawals'),
    __param(0, (0, common_1.Request)()),
    __param(1, (0, common_1.Body)('reason')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", Promise)
], ComplianceController.prototype, "disableWithdrawals", null);
__decorate([
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, roles_guard_1.RolesGuard),
    (0, roles_decorator_1.Roles)('ADMIN'),
    (0, common_1.Post)('admin/enable-withdrawals'),
    __param(0, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], ComplianceController.prototype, "enableWithdrawals", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Get)('postback/:network'),
    __param(0, (0, common_1.Param)('network')),
    __param(1, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", Promise)
], ComplianceController.prototype, "handlePostback", null);
exports.ComplianceController = ComplianceController = __decorate([
    (0, common_1.Controller)('compliance'),
    __metadata("design:paramtypes", [production_safety_service_1.ProductionSafetyService,
        compliance_guards_service_1.ComplianceGuardsService,
        withdrawal_compliance_service_1.WithdrawalComplianceService,
        network_compliance_service_1.CPAPostbackValidator,
        network_compliance_service_1.AdSenseComplianceService,
        user_notices_service_1.UserNoticesService])
], ComplianceController);
//# sourceMappingURL=compliance.controller.js.map