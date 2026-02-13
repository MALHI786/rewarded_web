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
var TrafficAnalyticsService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.TrafficAnalyticsService = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("../../common/prisma.service");
const uuid_1 = require("uuid");
let TrafficAnalyticsService = TrafficAnalyticsService_1 = class TrafficAnalyticsService {
    prisma;
    logger = new common_1.Logger(TrafficAnalyticsService_1.name);
    constructor(prisma) {
        this.prisma = prisma;
    }
    async recordPageView(input) {
        const sessionId = input.sessionId || (0, uuid_1.v4)();
        const isBot = this.detectBotFromUserAgent(input.userAgent);
        const pageView = await this.prisma.pageView.create({
            data: {
                pagePath: input.pagePath,
                pageType: input.pageType,
                userId: input.userId,
                sessionId,
                ipAddress: input.ipAddress,
                deviceFingerprint: input.deviceFingerprint,
                userAgent: input.userAgent,
                referrer: input.referrer,
                isBot,
            },
        });
        if (input.userId || input.ipAddress || input.deviceFingerprint) {
            this.updateTrafficStats(input.userId, input.ipAddress, input.deviceFingerprint).catch((err) => this.logger.warn('Failed to update traffic stats', err));
        }
        return { pageViewId: pageView.id, sessionId };
    }
    async updatePageView(input) {
        await this.prisma.pageView.update({
            where: { id: input.pageViewId },
            data: {
                timeOnPage: input.timeOnPage,
                scrollDepth: input.scrollDepth,
                clickCount: input.clickCount,
            },
        });
    }
    async getConversionFunnel(period, networkId) {
        const endDate = new Date();
        const startDate = new Date();
        if (period === 'day')
            startDate.setDate(startDate.getDate() - 1);
        else if (period === 'week')
            startDate.setDate(startDate.getDate() - 7);
        else
            startDate.setMonth(startDate.getMonth() - 1);
        const pageViews = await this.prisma.pageView.count({
            where: {
                viewedAt: { gte: startDate, lte: endDate },
                pageType: { in: ['earn', 'offer'] },
                isBot: false,
            },
        });
        const adEventWhere = {
            eventTime: { gte: startDate, lte: endDate },
        };
        if (networkId)
            adEventWhere.networkId = networkId;
        const [adImpressions, adClicks, adCompletions] = await Promise.all([
            this.prisma.adEvent.count({
                where: { ...adEventWhere, eventType: 'AD_VIEW' },
            }),
            this.prisma.adEvent.count({
                where: { ...adEventWhere, eventType: 'AD_CLICK' },
            }),
            this.prisma.adEvent.count({
                where: { ...adEventWhere, eventType: 'AD_COMPLETION' },
            }),
        ]);
        const rewardWhere = {
            createdAt: { gte: startDate, lte: endDate },
        };
        if (networkId)
            rewardWhere.networkId = networkId;
        const [rewardsPending, rewardsConfirmed, rewardsCredited] = await Promise.all([
            this.prisma.rewardClaim.count({
                where: { ...rewardWhere, status: { in: ['PENDING', 'VALIDATING'] } },
            }),
            this.prisma.rewardClaim.count({
                where: { ...rewardWhere, status: 'CONFIRMED' },
            }),
            this.prisma.rewardClaim.count({
                where: { ...rewardWhere, status: 'CREDITED' },
            }),
        ]);
        const viewToImpression = pageViews > 0 ? (adImpressions / pageViews) * 100 : 0;
        const impressionToClick = adImpressions > 0 ? (adClicks / adImpressions) * 100 : 0;
        const clickToComplete = adClicks > 0 ? (adCompletions / adClicks) * 100 : 0;
        const completeToReward = adCompletions > 0
            ? ((rewardsConfirmed + rewardsCredited) / adCompletions) * 100
            : 0;
        const overallConversion = pageViews > 0
            ? ((rewardsConfirmed + rewardsCredited) / pageViews) * 100
            : 0;
        return {
            period,
            startDate,
            endDate,
            stages: {
                pageViews,
                adImpressions,
                adClicks,
                adCompletions,
                rewardsPending,
                rewardsConfirmed,
                rewardsCredited,
            },
            conversionRates: {
                viewToImpression: Math.round(viewToImpression * 100) / 100,
                impressionToClick: Math.round(impressionToClick * 100) / 100,
                clickToComplete: Math.round(clickToComplete * 100) / 100,
                completeToReward: Math.round(completeToReward * 100) / 100,
                overallConversion: Math.round(overallConversion * 100) / 100,
            },
        };
    }
    async getImpressionsRewardsRatio(startDate, endDate, networkId) {
        const where = { eventTime: { gte: startDate, lte: endDate } };
        if (networkId)
            where.networkId = networkId;
        const impressions = await this.prisma.adEvent.count({
            where: { ...where, eventType: 'AD_VIEW' },
        });
        const rewardWhere = { createdAt: { gte: startDate, lte: endDate }, status: 'CREDITED' };
        if (networkId)
            rewardWhere.networkId = networkId;
        const rewards = await this.prisma.rewardClaim.count({ where: rewardWhere });
        if (impressions === 0 || rewards === 0) {
            return { impressions, rewards, ratio: 0, healthStatus: 'no_data' };
        }
        const ratio = impressions / rewards;
        let healthStatus = 'healthy';
        if (ratio < 3)
            healthStatus = 'too_easy';
        else if (ratio > 100)
            healthStatus = 'too_hard';
        return { impressions, rewards, ratio: Math.round(ratio * 10) / 10, healthStatus };
    }
    async aggregateDailyAnalytics(date, networkId) {
        const startOfDay = new Date(date);
        startOfDay.setHours(0, 0, 0, 0);
        const endOfDay = new Date(date);
        endOfDay.setHours(23, 59, 59, 999);
        const pageViews = await this.prisma.pageView.count({
            where: { viewedAt: { gte: startOfDay, lte: endOfDay }, isBot: false },
        });
        const uniqueVisitors = await this.prisma.pageView.groupBy({
            by: ['sessionId'],
            where: { viewedAt: { gte: startOfDay, lte: endOfDay }, isBot: false },
        });
        const newUsers = await this.prisma.user.count({
            where: { createdAt: { gte: startOfDay, lte: endOfDay } },
        });
        const adEventWhere = { eventTime: { gte: startOfDay, lte: endOfDay } };
        if (networkId)
            adEventWhere.networkId = networkId;
        const [adImpressions, adClicks, adCompletions] = await Promise.all([
            this.prisma.adEvent.count({ where: { ...adEventWhere, eventType: 'AD_VIEW' } }),
            this.prisma.adEvent.count({ where: { ...adEventWhere, eventType: 'AD_CLICK' } }),
            this.prisma.adEvent.count({ where: { ...adEventWhere, eventType: 'AD_COMPLETION' } }),
        ]);
        const rewardWhere = {
            createdAt: { gte: startOfDay, lte: endOfDay },
            status: { in: ['CONFIRMED', 'CREDITED'] },
        };
        if (networkId)
            rewardWhere.networkId = networkId;
        const revenueAgg = await this.prisma.rewardClaim.aggregate({
            where: rewardWhere,
            _sum: { grossAmount: true, platformCut: true, userAmount: true },
        });
        const fraudEventsCount = await this.prisma.fraudEvent.count({
            where: { createdAt: { gte: startOfDay, lte: endOfDay } },
        });
        const rejectedRewards = await this.prisma.rewardClaim.count({
            where: {
                createdAt: { gte: startOfDay, lte: endOfDay },
                status: 'REJECTED',
                ...(networkId ? { networkId } : {}),
            },
        });
        const botPageViews = await this.prisma.pageView.count({
            where: { viewedAt: { gte: startOfDay, lte: endOfDay }, isBot: true },
        });
        const totalPageViews = pageViews + botPageViews;
        const botTrafficPercent = totalPageViews > 0 ? (botPageViews / totalPageViews) * 100 : 0;
        const clickThroughRate = adImpressions > 0 ? adClicks / adImpressions : 0;
        const completionRate = adClicks > 0 ? adCompletions / adClicks : 0;
        const rewardRate = adCompletions > 0
            ? (await this.prisma.rewardClaim.count({ where: rewardWhere })) / adCompletions
            : 0;
        const networkIdForUpsert = networkId ?? null;
        await this.prisma.dailyAnalytics.upsert({
            where: {
                date_networkId: {
                    date: startOfDay,
                    networkId: networkIdForUpsert,
                },
            },
            update: {
                pageViews,
                uniqueVisitors: uniqueVisitors.length,
                newUsers,
                adImpressions,
                adClicks,
                adCompletions,
                clickThroughRate,
                completionRate,
                rewardRate,
                grossRevenue: revenueAgg._sum.grossAmount || 0,
                platformRevenue: revenueAgg._sum.platformCut || 0,
                userPayouts: revenueAgg._sum.userAmount || 0,
                botTrafficPercent,
                fraudEventsCount,
                rejectedRewards,
            },
            create: {
                date: startOfDay,
                networkId: networkIdForUpsert,
                pageViews,
                uniqueVisitors: uniqueVisitors.length,
                newUsers,
                adImpressions,
                adClicks,
                adCompletions,
                clickThroughRate,
                completionRate,
                rewardRate,
                grossRevenue: revenueAgg._sum.grossAmount || 0,
                platformRevenue: revenueAgg._sum.platformCut || 0,
                userPayouts: revenueAgg._sum.userAmount || 0,
                botTrafficPercent,
                fraudEventsCount,
                rejectedRewards,
            },
        });
        this.logger.log(`Daily analytics aggregated for ${startOfDay.toISOString().split('T')[0]}`);
    }
    async getTrafficOverview(days = 7) {
        const startDate = new Date();
        startDate.setDate(startDate.getDate() - days);
        startDate.setHours(0, 0, 0, 0);
        const dailyData = await this.prisma.dailyAnalytics.findMany({
            where: {
                date: { gte: startDate },
                networkId: null,
            },
            orderBy: { date: 'asc' },
        });
        const totalPageViews = dailyData.reduce((sum, d) => sum + d.pageViews, 0);
        const totalUniqueVisitors = dailyData.reduce((sum, d) => sum + d.uniqueVisitors, 0);
        const avgTimeResult = await this.prisma.pageView.aggregate({
            where: {
                viewedAt: { gte: startDate },
                timeOnPage: { not: null },
                isBot: false,
            },
            _avg: { timeOnPage: true },
        });
        const sessionsWithMultiplePages = await this.prisma.pageView.groupBy({
            by: ['sessionId'],
            where: { viewedAt: { gte: startDate }, isBot: false },
            _count: { id: true },
            having: { id: { _count: { gt: 1 } } },
        });
        const totalSessions = await this.prisma.pageView.groupBy({
            by: ['sessionId'],
            where: { viewedAt: { gte: startDate }, isBot: false },
        });
        const bounceRate = totalSessions.length > 0
            ? ((totalSessions.length - sessionsWithMultiplePages.length) / totalSessions.length) * 100
            : 0;
        return {
            summary: {
                totalPageViews,
                totalUniqueVisitors,
                avgSessionDuration: Math.round(avgTimeResult._avg.timeOnPage || 0),
                bounceRate: Math.round(bounceRate * 10) / 10,
            },
            dailyBreakdown: dailyData.map((d) => ({
                date: d.date.toISOString().split('T')[0],
                pageViews: d.pageViews,
                uniqueVisitors: d.uniqueVisitors,
            })),
        };
    }
    detectBotFromUserAgent(userAgent) {
        if (!userAgent)
            return false;
        const botPatterns = [
            /bot/i,
            /crawler/i,
            /spider/i,
            /scraper/i,
            /headless/i,
            /phantom/i,
            /puppeteer/i,
            /selenium/i,
            /webdriver/i,
            /curl/i,
            /wget/i,
            /python-requests/i,
            /axios/i,
            /node-fetch/i,
        ];
        return botPatterns.some((pattern) => pattern.test(userAgent));
    }
    async updateTrafficStats(userId, ipAddress, deviceFingerprint) {
        const identifiers = [];
        if (userId)
            identifiers.push({ identifier: userId, type: 'user' });
        if (ipAddress)
            identifiers.push({ identifier: ipAddress, type: 'ip' });
        if (deviceFingerprint)
            identifiers.push({ identifier: deviceFingerprint, type: 'device' });
        for (const { identifier, type } of identifiers) {
            await this.prisma.trafficQualityScore.upsert({
                where: {
                    identifier_identifierType: { identifier, identifierType: type },
                },
                update: {
                    totalPageViews: { increment: 1 },
                    lastSeen: new Date(),
                },
                create: {
                    identifier,
                    identifierType: type,
                    totalPageViews: 1,
                },
            });
        }
    }
};
exports.TrafficAnalyticsService = TrafficAnalyticsService;
exports.TrafficAnalyticsService = TrafficAnalyticsService = TrafficAnalyticsService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], TrafficAnalyticsService);
//# sourceMappingURL=traffic-analytics.service.js.map