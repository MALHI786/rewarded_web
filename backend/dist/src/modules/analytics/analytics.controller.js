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
exports.AnalyticsController = void 0;
const common_1 = require("@nestjs/common");
const traffic_analytics_service_1 = require("./traffic-analytics.service");
const traffic_quality_service_1 = require("./traffic-quality.service");
const admin_analytics_service_1 = require("./admin-analytics.service");
const trust_service_1 = require("./trust.service");
const decorators_1 = require("../auth/decorators");
const guards_1 = require("../auth/guards");
let AnalyticsController = class AnalyticsController {
    trafficAnalytics;
    trafficQuality;
    adminAnalytics;
    trustService;
    constructor(trafficAnalytics, trafficQuality, adminAnalytics, trustService) {
        this.trafficAnalytics = trafficAnalytics;
        this.trafficQuality = trafficQuality;
        this.adminAnalytics = adminAnalytics;
        this.trustService = trustService;
    }
    async recordPageView(body, ipAddress, userAgent, userId) {
        return this.trafficAnalytics.recordPageView({
            pagePath: body.pagePath,
            pageType: body.pageType,
            userId,
            sessionId: body.sessionId,
            ipAddress,
            deviceFingerprint: body.deviceFingerprint,
            userAgent,
            referrer: body.referrer,
        });
    }
    async updatePageView(pageViewId, body) {
        await this.trafficAnalytics.updatePageView({
            pageViewId,
            timeOnPage: body.timeOnPage,
            scrollDepth: body.scrollDepth,
            clickCount: body.clickCount,
        });
        return { success: true };
    }
    async getEarningsDashboard() {
        return this.adminAnalytics.getEarningsDashboard();
    }
    async getFraudAlerts() {
        return this.adminAnalytics.getFraudAlerts();
    }
    async getNetworkPerformance(days) {
        return this.adminAnalytics.getNetworkPerformance(parseInt(days || '7'));
    }
    async getTrafficQualityOverview() {
        return this.adminAnalytics.getTrafficQualityOverview();
    }
    async getConversionFunnel(period = 'week', networkId) {
        return this.trafficAnalytics.getConversionFunnel(period, networkId);
    }
    async getImpressionsRatio(days, networkId) {
        const daysNum = parseInt(days || '7');
        const startDate = new Date();
        startDate.setDate(startDate.getDate() - daysNum);
        return this.trafficAnalytics.getImpressionsRewardsRatio(startDate, new Date(), networkId);
    }
    async getSuspiciousPatterns(limit) {
        return this.trafficQuality.getSuspiciousPatterns(parseInt(limit || '50'));
    }
    async blockIdentifier(body, adminId) {
        if (!body.identifier || !body.type || !body.reason) {
            throw new common_1.BadRequestException('identifier, type, and reason are required');
        }
        await this.trafficQuality.blockIdentifier(body.identifier, body.type, body.reason, adminId);
        return { success: true, message: `${body.type} blocked successfully` };
    }
    async getTrafficOverview(days) {
        return this.trafficAnalytics.getTrafficOverview(parseInt(days || '7'));
    }
    async getComplianceReport() {
        return this.adminAnalytics.getComplianceReport();
    }
    async aggregateDailyAnalytics(body) {
        const date = body.date ? new Date(body.date) : new Date();
        date.setDate(date.getDate() - 1);
        await this.trafficAnalytics.aggregateDailyAnalytics(date, body.networkId);
        return { success: true, message: `Analytics aggregated for ${date.toISOString().split('T')[0]}` };
    }
    getEarningsDisclaimers() {
        return this.trustService.getEarningsDisclaimers();
    }
    getRewardStatusExplanations() {
        return this.trustService.getRewardStatusExplanations();
    }
    getPlatformPolicies() {
        return this.trustService.getPlatformPolicies();
    }
    getOfferDisclaimer(offerType) {
        return { disclaimer: this.trustService.getOfferDisclaimer(offerType) };
    }
    async getMyTransparentEarnings(userId) {
        return this.trustService.getUserTransparentEarnings(userId);
    }
    async getMyTrustBadges(userId) {
        return this.trustService.getUserTrustBadges(userId);
    }
};
exports.AnalyticsController = AnalyticsController;
__decorate([
    (0, decorators_1.Public)(),
    (0, common_1.Post)('pageview'),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Ip)()),
    __param(2, (0, common_1.Headers)('user-agent')),
    __param(3, (0, decorators_1.CurrentUser)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String, String]),
    __metadata("design:returntype", Promise)
], AnalyticsController.prototype, "recordPageView", null);
__decorate([
    (0, decorators_1.Public)(),
    (0, common_1.Post)('pageview/:id/update'),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", Promise)
], AnalyticsController.prototype, "updatePageView", null);
__decorate([
    (0, common_1.Get)('admin/earnings'),
    (0, common_1.UseGuards)(guards_1.RolesGuard),
    (0, decorators_1.Roles)('ADMIN'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], AnalyticsController.prototype, "getEarningsDashboard", null);
__decorate([
    (0, common_1.Get)('admin/fraud-alerts'),
    (0, common_1.UseGuards)(guards_1.RolesGuard),
    (0, decorators_1.Roles)('ADMIN'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], AnalyticsController.prototype, "getFraudAlerts", null);
__decorate([
    (0, common_1.Get)('admin/networks'),
    (0, common_1.UseGuards)(guards_1.RolesGuard),
    (0, decorators_1.Roles)('ADMIN'),
    __param(0, (0, common_1.Query)('days')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], AnalyticsController.prototype, "getNetworkPerformance", null);
__decorate([
    (0, common_1.Get)('admin/traffic-quality'),
    (0, common_1.UseGuards)(guards_1.RolesGuard),
    (0, decorators_1.Roles)('ADMIN'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], AnalyticsController.prototype, "getTrafficQualityOverview", null);
__decorate([
    (0, common_1.Get)('admin/funnel'),
    (0, common_1.UseGuards)(guards_1.RolesGuard),
    (0, decorators_1.Roles)('ADMIN'),
    __param(0, (0, common_1.Query)('period')),
    __param(1, (0, common_1.Query)('networkId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", Promise)
], AnalyticsController.prototype, "getConversionFunnel", null);
__decorate([
    (0, common_1.Get)('admin/impressions-ratio'),
    (0, common_1.UseGuards)(guards_1.RolesGuard),
    (0, decorators_1.Roles)('ADMIN'),
    __param(0, (0, common_1.Query)('days')),
    __param(1, (0, common_1.Query)('networkId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", Promise)
], AnalyticsController.prototype, "getImpressionsRatio", null);
__decorate([
    (0, common_1.Get)('admin/suspicious-patterns'),
    (0, common_1.UseGuards)(guards_1.RolesGuard),
    (0, decorators_1.Roles)('ADMIN'),
    __param(0, (0, common_1.Query)('limit')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], AnalyticsController.prototype, "getSuspiciousPatterns", null);
__decorate([
    (0, common_1.Post)('admin/block'),
    (0, common_1.UseGuards)(guards_1.RolesGuard),
    (0, decorators_1.Roles)('ADMIN'),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, decorators_1.CurrentUser)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", Promise)
], AnalyticsController.prototype, "blockIdentifier", null);
__decorate([
    (0, common_1.Get)('admin/traffic'),
    (0, common_1.UseGuards)(guards_1.RolesGuard),
    (0, decorators_1.Roles)('ADMIN'),
    __param(0, (0, common_1.Query)('days')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], AnalyticsController.prototype, "getTrafficOverview", null);
__decorate([
    (0, common_1.Get)('admin/compliance'),
    (0, common_1.UseGuards)(guards_1.RolesGuard),
    (0, decorators_1.Roles)('ADMIN'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], AnalyticsController.prototype, "getComplianceReport", null);
__decorate([
    (0, common_1.Post)('admin/aggregate'),
    (0, common_1.UseGuards)(guards_1.RolesGuard),
    (0, decorators_1.Roles)('ADMIN'),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], AnalyticsController.prototype, "aggregateDailyAnalytics", null);
__decorate([
    (0, decorators_1.Public)(),
    (0, common_1.Get)('trust/disclaimers'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], AnalyticsController.prototype, "getEarningsDisclaimers", null);
__decorate([
    (0, decorators_1.Public)(),
    (0, common_1.Get)('trust/reward-statuses'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], AnalyticsController.prototype, "getRewardStatusExplanations", null);
__decorate([
    (0, decorators_1.Public)(),
    (0, common_1.Get)('trust/policies'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], AnalyticsController.prototype, "getPlatformPolicies", null);
__decorate([
    (0, decorators_1.Public)(),
    (0, common_1.Get)('trust/offer-disclaimer/:type'),
    __param(0, (0, common_1.Param)('type')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], AnalyticsController.prototype, "getOfferDisclaimer", null);
__decorate([
    (0, common_1.Get)('trust/my-earnings'),
    __param(0, (0, decorators_1.CurrentUser)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], AnalyticsController.prototype, "getMyTransparentEarnings", null);
__decorate([
    (0, common_1.Get)('trust/my-badges'),
    __param(0, (0, decorators_1.CurrentUser)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], AnalyticsController.prototype, "getMyTrustBadges", null);
exports.AnalyticsController = AnalyticsController = __decorate([
    (0, common_1.Controller)('analytics'),
    __metadata("design:paramtypes", [traffic_analytics_service_1.TrafficAnalyticsService,
        traffic_quality_service_1.TrafficQualityService,
        admin_analytics_service_1.AdminAnalyticsService,
        trust_service_1.TrustService])
], AnalyticsController);
//# sourceMappingURL=analytics.controller.js.map