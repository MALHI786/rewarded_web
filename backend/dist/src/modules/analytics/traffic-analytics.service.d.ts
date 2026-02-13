import { PrismaService } from '../../common/prisma.service';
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
export declare class TrafficAnalyticsService {
    private prisma;
    private readonly logger;
    constructor(prisma: PrismaService);
    recordPageView(input: PageViewInput): Promise<{
        pageViewId: string;
        sessionId: string;
    }>;
    updatePageView(input: PageViewUpdate): Promise<void>;
    getConversionFunnel(period: 'day' | 'week' | 'month', networkId?: string): Promise<ConversionFunnelReport>;
    getImpressionsRewardsRatio(startDate: Date, endDate: Date, networkId?: string): Promise<{
        impressions: number;
        rewards: number;
        ratio: number;
        healthStatus: 'healthy' | 'too_easy' | 'too_hard' | 'no_data';
    }>;
    aggregateDailyAnalytics(date: Date, networkId?: string): Promise<void>;
    getTrafficOverview(days?: number): Promise<{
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
    }>;
    private detectBotFromUserAgent;
    private updateTrafficStats;
}
export {};
