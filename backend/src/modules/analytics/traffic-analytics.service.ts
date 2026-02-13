/**
 * Traffic Analytics Service
 * 
 * WHY: Tracks page views, ad impressions, and conversion funnels.
 * This data is critical for:
 * 1. Ad network compliance (proving traffic quality)
 * 2. Detecting bot traffic (abnormal patterns)
 * 3. Platform optimization (understanding user behavior)
 * 
 * AD NETWORK REVIEW COMPLIANCE:
 * - No fake traffic or auto-refresh
 * - Genuine user engagement tracking
 * - Clear separation of impressions vs. clicks vs. completions
 */

import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../common/prisma.service';
import { v4 as uuidv4 } from 'uuid';

interface PageViewInput {
    pagePath: string;
    pageType: 'home' | 'earn' | 'marketplace' | 'listing' | 'offer' | 'dashboard' | 'wallet';
    userId?: string;
    sessionId?: string;
    ipAddress?: string;
    deviceFingerprint?: string;
    userAgent?: string;
    referrer?: string;
}

interface PageViewUpdate {
    pageViewId: string;
    timeOnPage?: number;
    scrollDepth?: number;
    clickCount?: number;
}

export interface ConversionFunnelReport {
    period: 'day' | 'week' | 'month';
    startDate: Date;
    endDate: Date;
    stages: {
        pageViews: number;
        adImpressions: number;
        adClicks: number;
        adCompletions: number;
        rewardsPending: number;
        rewardsConfirmed: number;
        rewardsCredited: number;
    };
    conversionRates: {
        viewToImpression: number;
        impressionToClick: number;
        clickToComplete: number;
        completeToReward: number;
        overallConversion: number;
    };
}

@Injectable()
export class TrafficAnalyticsService {
    private readonly logger = new Logger(TrafficAnalyticsService.name);

    constructor(private prisma: PrismaService) {}

    /**
     * Record a page view
     * 
     * WHY: Essential for understanding traffic patterns and proving
     * to ad networks that we have real users, not bots.
     */
    async recordPageView(input: PageViewInput): Promise<{ pageViewId: string; sessionId: string }> {
        const sessionId = input.sessionId || uuidv4();
        
        // Basic bot detection from user agent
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

        // Update traffic quality score in background
        if (input.userId || input.ipAddress || input.deviceFingerprint) {
            this.updateTrafficStats(input.userId, input.ipAddress, input.deviceFingerprint).catch(
                (err) => this.logger.warn('Failed to update traffic stats', err),
            );
        }

        return { pageViewId: pageView.id, sessionId };
    }

    /**
     * Update page view with engagement data
     * 
     * WHY: Time on page, scroll depth, and clicks indicate real user engagement.
     * Bots typically have 0 scroll depth and instant exits.
     */
    async updatePageView(input: PageViewUpdate): Promise<void> {
        await this.prisma.pageView.update({
            where: { id: input.pageViewId },
            data: {
                timeOnPage: input.timeOnPage,
                scrollDepth: input.scrollDepth,
                clickCount: input.clickCount,
            },
        });
    }

    /**
     * Get conversion funnel report
     * 
     * WHY: Ad networks want to see healthy conversion rates.
     * Too high = fraud. Too low = low quality traffic.
     * Target: 5-15% overall conversion is healthy.
     */
    async getConversionFunnel(
        period: 'day' | 'week' | 'month',
        networkId?: string,
    ): Promise<ConversionFunnelReport> {
        const endDate = new Date();
        const startDate = new Date();
        
        if (period === 'day') startDate.setDate(startDate.getDate() - 1);
        else if (period === 'week') startDate.setDate(startDate.getDate() - 7);
        else startDate.setMonth(startDate.getMonth() - 1);

        // Get page views (earn pages specifically)
        const pageViews = await this.prisma.pageView.count({
            where: {
                viewedAt: { gte: startDate, lte: endDate },
                pageType: { in: ['earn', 'offer'] },
                isBot: false,
            },
        });

        // Get ad events
        const adEventWhere: any = {
            eventTime: { gte: startDate, lte: endDate },
        };
        if (networkId) adEventWhere.networkId = networkId;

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

        // Get reward statuses
        const rewardWhere: any = {
            createdAt: { gte: startDate, lte: endDate },
        };
        if (networkId) rewardWhere.networkId = networkId;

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

        // Calculate conversion rates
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

    /**
     * Get impressions vs rewards ratio
     * 
     * WHY: This is a key metric for ad networks.
     * Healthy ratio: 1 reward per 5-20 impressions
     * Red flags: <1:3 (too easy) or >1:100 (too hard/broken)
     */
    async getImpressionsRewardsRatio(
        startDate: Date,
        endDate: Date,
        networkId?: string,
    ): Promise<{
        impressions: number;
        rewards: number;
        ratio: number;
        healthStatus: 'healthy' | 'too_easy' | 'too_hard' | 'no_data';
    }> {
        const where: any = { eventTime: { gte: startDate, lte: endDate } };
        if (networkId) where.networkId = networkId;

        const impressions = await this.prisma.adEvent.count({
            where: { ...where, eventType: 'AD_VIEW' },
        });

        const rewardWhere: any = { createdAt: { gte: startDate, lte: endDate }, status: 'CREDITED' };
        if (networkId) rewardWhere.networkId = networkId;

        const rewards = await this.prisma.rewardClaim.count({ where: rewardWhere });

        if (impressions === 0 || rewards === 0) {
            return { impressions, rewards, ratio: 0, healthStatus: 'no_data' };
        }

        const ratio = impressions / rewards;
        
        let healthStatus: 'healthy' | 'too_easy' | 'too_hard' = 'healthy';
        if (ratio < 3) healthStatus = 'too_easy'; // Suspiciously high conversion
        else if (ratio > 100) healthStatus = 'too_hard'; // Users aren't completing

        return { impressions, rewards, ratio: Math.round(ratio * 10) / 10, healthStatus };
    }

    /**
     * Aggregate daily analytics
     * 
     * WHY: Pre-computed daily aggregates make dashboard queries fast
     * and reduce database load during peak hours.
     */
    async aggregateDailyAnalytics(date: Date, networkId?: string): Promise<void> {
        const startOfDay = new Date(date);
        startOfDay.setHours(0, 0, 0, 0);
        const endOfDay = new Date(date);
        endOfDay.setHours(23, 59, 59, 999);

        // Page views
        const pageViews = await this.prisma.pageView.count({
            where: { viewedAt: { gte: startOfDay, lte: endOfDay }, isBot: false },
        });

        // Unique visitors (by session)
        const uniqueVisitors = await this.prisma.pageView.groupBy({
            by: ['sessionId'],
            where: { viewedAt: { gte: startOfDay, lte: endOfDay }, isBot: false },
        });

        // New users
        const newUsers = await this.prisma.user.count({
            where: { createdAt: { gte: startOfDay, lte: endOfDay } },
        });

        // Ad events
        const adEventWhere: any = { eventTime: { gte: startOfDay, lte: endOfDay } };
        if (networkId) adEventWhere.networkId = networkId;

        const [adImpressions, adClicks, adCompletions] = await Promise.all([
            this.prisma.adEvent.count({ where: { ...adEventWhere, eventType: 'AD_VIEW' } }),
            this.prisma.adEvent.count({ where: { ...adEventWhere, eventType: 'AD_CLICK' } }),
            this.prisma.adEvent.count({ where: { ...adEventWhere, eventType: 'AD_COMPLETION' } }),
        ]);

        // Revenue
        const rewardWhere: any = { 
            createdAt: { gte: startOfDay, lte: endOfDay },
            status: { in: ['CONFIRMED', 'CREDITED'] },
        };
        if (networkId) rewardWhere.networkId = networkId;

        const revenueAgg = await this.prisma.rewardClaim.aggregate({
            where: rewardWhere,
            _sum: { grossAmount: true, platformCut: true, userAmount: true },
        });

        // Fraud events
        const fraudEventsCount = await this.prisma.fraudEvent.count({
            where: { createdAt: { gte: startOfDay, lte: endOfDay } },
        });

        // Rejected rewards
        const rejectedRewards = await this.prisma.rewardClaim.count({
            where: {
                createdAt: { gte: startOfDay, lte: endOfDay },
                status: 'REJECTED',
                ...(networkId ? { networkId } : {}),
            },
        });

        // Bot traffic percentage
        const botPageViews = await this.prisma.pageView.count({
            where: { viewedAt: { gte: startOfDay, lte: endOfDay }, isBot: true },
        });
        const totalPageViews = pageViews + botPageViews;
        const botTrafficPercent = totalPageViews > 0 ? (botPageViews / totalPageViews) * 100 : 0;

        // Calculate rates
        const clickThroughRate = adImpressions > 0 ? adClicks / adImpressions : 0;
        const completionRate = adClicks > 0 ? adCompletions / adClicks : 0;
        const rewardRate = adCompletions > 0 
            ? (await this.prisma.rewardClaim.count({ where: rewardWhere })) / adCompletions 
            : 0;

        // Upsert daily analytics
        const networkIdForUpsert = networkId ?? null;
        
        await this.prisma.dailyAnalytics.upsert({
            where: {
                date_networkId: {
                    date: startOfDay,
                    networkId: networkIdForUpsert as string,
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

    /**
     * Get traffic overview for admin dashboard
     */
    async getTrafficOverview(days: number = 7): Promise<{
        summary: {
            totalPageViews: number;
            totalUniqueVisitors: number;
            avgSessionDuration: number;
            bounceRate: number;
        };
        dailyBreakdown: Array<{
            date: string;
            pageViews: number;
            uniqueVisitors: number;
        }>;
    }> {
        const startDate = new Date();
        startDate.setDate(startDate.getDate() - days);
        startDate.setHours(0, 0, 0, 0);

        const dailyData = await this.prisma.dailyAnalytics.findMany({
            where: {
                date: { gte: startDate },
                networkId: null, // Platform-wide
            },
            orderBy: { date: 'asc' },
        });

        const totalPageViews = dailyData.reduce((sum, d) => sum + d.pageViews, 0);
        const totalUniqueVisitors = dailyData.reduce((sum, d) => sum + d.uniqueVisitors, 0);

        // Calculate average session duration from page views
        const avgTimeResult = await this.prisma.pageView.aggregate({
            where: {
                viewedAt: { gte: startDate },
                timeOnPage: { not: null },
                isBot: false,
            },
            _avg: { timeOnPage: true },
        });

        // Calculate bounce rate (single page visits)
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

    /**
     * Detect bot from user agent
     * 
     * WHY: Basic bot detection to filter obvious automated traffic.
     * This is just initial screening - more sophisticated detection
     * happens in TrafficQualityService.
     */
    private detectBotFromUserAgent(userAgent?: string): boolean {
        if (!userAgent) return false;
        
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

    /**
     * Update traffic stats for quality scoring
     */
    private async updateTrafficStats(
        userId?: string,
        ipAddress?: string,
        deviceFingerprint?: string,
    ): Promise<void> {
        const identifiers: Array<{ identifier: string; type: string }> = [];
        
        if (userId) identifiers.push({ identifier: userId, type: 'user' });
        if (ipAddress) identifiers.push({ identifier: ipAddress, type: 'ip' });
        if (deviceFingerprint) identifiers.push({ identifier: deviceFingerprint, type: 'device' });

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
}
