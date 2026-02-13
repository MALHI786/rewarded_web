import { PrismaService } from '../../common/prisma.service';
export interface EarningsDashboard {
    today: {
        grossRevenue: number;
        platformRevenue: number;
        userPayouts: number;
        rewardsIssued: number;
        rewardsPending: number;
    };
    thisWeek: {
        grossRevenue: number;
        platformRevenue: number;
        userPayouts: number;
        trend: 'up' | 'down' | 'stable';
        trendPercent: number;
    };
    thisMonth: {
        grossRevenue: number;
        platformRevenue: number;
        userPayouts: number;
    };
    dailyBreakdown: Array<{
        date: string;
        grossRevenue: number;
        platformRevenue: number;
        rewardsIssued: number;
    }>;
}
export interface FraudAlert {
    id: string;
    type: string;
    severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
    message: string;
    affectedUsers: number;
    potentialLoss: number;
    createdAt: Date;
    isResolved: boolean;
}
export interface NetworkPerformance {
    networkId: string;
    networkName: string;
    impressions: number;
    clicks: number;
    completions: number;
    rewards: number;
    ctr: number;
    conversionRate: number;
    revenue: number;
    avgRewardValue: number;
    rejectionRate: number;
    healthScore: number;
}
export declare class AdminAnalyticsService {
    private prisma;
    private readonly logger;
    constructor(prisma: PrismaService);
    getEarningsDashboard(): Promise<EarningsDashboard>;
    getFraudAlerts(): Promise<{
        alerts: FraudAlert[];
        summary: {
            critical: number;
            high: number;
            medium: number;
            low: number;
            totalPotentialLoss: number;
        };
    }>;
    getNetworkPerformance(days?: number): Promise<NetworkPerformance[]>;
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
}
