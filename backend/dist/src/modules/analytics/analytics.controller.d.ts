import { TrafficAnalyticsService } from './traffic-analytics.service';
import { TrafficQualityService } from './traffic-quality.service';
import { AdminAnalyticsService } from './admin-analytics.service';
import { TrustService } from './trust.service';
export declare class AnalyticsController {
    private trafficAnalytics;
    private trafficQuality;
    private adminAnalytics;
    private trustService;
    constructor(trafficAnalytics: TrafficAnalyticsService, trafficQuality: TrafficQualityService, adminAnalytics: AdminAnalyticsService, trustService: TrustService);
    recordPageView(body: {
        pagePath: string;
        pageType: 'home' | 'earn' | 'marketplace' | 'listing' | 'offer' | 'dashboard' | 'wallet';
        sessionId?: string;
        referrer?: string;
        deviceFingerprint?: string;
    }, ipAddress: string, userAgent: string, userId?: string): Promise<{
        pageViewId: string;
        sessionId: string;
    }>;
    updatePageView(pageViewId: string, body: {
        timeOnPage?: number;
        scrollDepth?: number;
        clickCount?: number;
    }): Promise<{
        success: boolean;
    }>;
    getEarningsDashboard(): Promise<import("./admin-analytics.service").EarningsDashboard>;
    getFraudAlerts(): Promise<{
        alerts: import("./admin-analytics.service").FraudAlert[];
        summary: {
            critical: number;
            high: number;
            medium: number;
            low: number;
            totalPotentialLoss: number;
        };
    }>;
    getNetworkPerformance(days?: string): Promise<import("./admin-analytics.service").NetworkPerformance[]>;
    getTrafficQualityOverview(): Promise<{
        overall: {
            avgScore: number;
            healthyPercent: number;
            warningPercent: number;
            blockedPercent: number;
        };
        byType: {
            users: {
                avg: number;
                count: number;
            };
            ips: {
                avg: number;
                count: number;
            };
            devices: {
                avg: number;
                count: number;
            };
        };
        topRisks: Array<{
            identifier: string;
            type: string;
            score: number;
            flags: string[];
        }>;
    }>;
    getConversionFunnel(period?: 'day' | 'week' | 'month', networkId?: string): Promise<import("./traffic-analytics.service").ConversionFunnelReport>;
    getImpressionsRatio(days?: string, networkId?: string): Promise<{
        impressions: number;
        rewards: number;
        ratio: number;
        healthStatus: "healthy" | "too_easy" | "too_hard" | "no_data";
    }>;
    getSuspiciousPatterns(limit?: string): Promise<{
        patterns: Array<{
            identifier: string;
            type: string;
            score: number;
            flags: string[];
            lastSeen: Date;
        }>;
        summary: {
            totalHighRisk: number;
            totalCritical: number;
        };
    }>;
    blockIdentifier(body: {
        identifier: string;
        type: 'ip' | 'device' | 'user';
        reason: string;
    }, adminId: string): Promise<{
        success: boolean;
        message: string;
    }>;
    getTrafficOverview(days?: string): Promise<{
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
    getComplianceReport(): Promise<{
        trafficQuality: {
            botTrafficPercent: number;
            avgEngagementTime: number;
            uniqueUsersPercent: number;
        };
        conversionHealth: {
            avgClickThroughRate: number;
            avgCompletionRate: number;
            isHealthy: boolean;
        };
        fraudPrevention: {
            rejectionsLast30Days: number;
            clawbacksLast30Days: number;
            blockedUsersLast30Days: number;
        };
        userPolicies: {
            hasDisclaimer: boolean;
            hasTransparentEarnings: boolean;
            hasDelayedRewards: boolean;
            noGuaranteedMoney: boolean;
        };
    }>;
    aggregateDailyAnalytics(body: {
        date?: string;
        networkId?: string;
    }): Promise<{
        success: boolean;
        message: string;
    }>;
    getEarningsDisclaimers(): import("./trust.service").EarningsDisclaimer[];
    getRewardStatusExplanations(): import("./trust.service").RewardStatusExplanation[];
    getPlatformPolicies(): {
        noGuaranteedIncome: string;
        fraudPrevention: string;
        rewardTiming: string;
        withdrawalPolicy: string;
        accountTermination: string;
    };
    getOfferDisclaimer(offerType: string): {
        disclaimer: string;
    };
    getMyTransparentEarnings(userId: string): Promise<import("./trust.service").TransparentEarnings>;
    getMyTrustBadges(userId: string): Promise<{
        badge: string;
        title: string;
        description: string;
        earned: boolean;
    }[]>;
}
