/**
 * Admin Analytics Service
 * 
 * WHY: Provides comprehensive dashboard data for platform operators:
 * 1. Daily earnings and revenue breakdown
 * 2. Fraud alerts and risk indicators
 * 3. Network performance comparison
 * 4. Traffic quality metrics
 * 
 * This enables quick identification of issues before ad networks flag them.
 */

import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../common/prisma.service';
import { Decimal } from '@prisma/client/runtime/library';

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
    ctr: number; // Click-through rate
    conversionRate: number;
    revenue: number;
    avgRewardValue: number;
    rejectionRate: number;
    healthScore: number; // 0-100
}

@Injectable()
export class AdminAnalyticsService {
    private readonly logger = new Logger(AdminAnalyticsService.name);

    constructor(private prisma: PrismaService) {}

    /**
     * Get comprehensive earnings dashboard
     */
    async getEarningsDashboard(): Promise<EarningsDashboard> {
        const now = new Date();
        const todayStart = new Date(now);
        todayStart.setHours(0, 0, 0, 0);

        const weekStart = new Date(now);
        weekStart.setDate(weekStart.getDate() - 7);
        weekStart.setHours(0, 0, 0, 0);

        const lastWeekStart = new Date(weekStart);
        lastWeekStart.setDate(lastWeekStart.getDate() - 7);

        const monthStart = new Date(now);
        monthStart.setDate(1);
        monthStart.setHours(0, 0, 0, 0);

        // Today's stats
        const todayRewards = await this.prisma.rewardClaim.aggregate({
            where: {
                createdAt: { gte: todayStart },
                status: { in: ['CONFIRMED', 'CREDITED'] },
            },
            _sum: { grossAmount: true, platformCut: true, userAmount: true },
            _count: true,
        });

        const todayPending = await this.prisma.rewardClaim.count({
            where: {
                createdAt: { gte: todayStart },
                status: { in: ['PENDING', 'VALIDATING'] },
            },
        });

        // This week's stats
        const thisWeekRewards = await this.prisma.rewardClaim.aggregate({
            where: {
                createdAt: { gte: weekStart },
                status: { in: ['CONFIRMED', 'CREDITED'] },
            },
            _sum: { grossAmount: true, platformCut: true, userAmount: true },
        });

        // Last week's stats (for trend)
        const lastWeekRewards = await this.prisma.rewardClaim.aggregate({
            where: {
                createdAt: { gte: lastWeekStart, lt: weekStart },
                status: { in: ['CONFIRMED', 'CREDITED'] },
            },
            _sum: { grossAmount: true },
        });

        // Month stats
        const monthRewards = await this.prisma.rewardClaim.aggregate({
            where: {
                createdAt: { gte: monthStart },
                status: { in: ['CONFIRMED', 'CREDITED'] },
            },
            _sum: { grossAmount: true, platformCut: true, userAmount: true },
        });

        // Daily breakdown (last 14 days)
        const dailyData = await this.prisma.dailyAnalytics.findMany({
            where: {
                date: { gte: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000) },
                networkId: null,
            },
            orderBy: { date: 'desc' },
        });

        // Calculate trend
        const thisWeekTotal = parseFloat(thisWeekRewards._sum.grossAmount?.toString() || '0');
        const lastWeekTotal = parseFloat(lastWeekRewards._sum.grossAmount?.toString() || '0');
        let trend: 'up' | 'down' | 'stable' = 'stable';
        let trendPercent = 0;

        if (lastWeekTotal > 0) {
            trendPercent = ((thisWeekTotal - lastWeekTotal) / lastWeekTotal) * 100;
            trend = trendPercent > 5 ? 'up' : trendPercent < -5 ? 'down' : 'stable';
        }

        return {
            today: {
                grossRevenue: parseFloat(todayRewards._sum.grossAmount?.toString() || '0'),
                platformRevenue: parseFloat(todayRewards._sum.platformCut?.toString() || '0'),
                userPayouts: parseFloat(todayRewards._sum.userAmount?.toString() || '0'),
                rewardsIssued: todayRewards._count,
                rewardsPending: todayPending,
            },
            thisWeek: {
                grossRevenue: thisWeekTotal,
                platformRevenue: parseFloat(thisWeekRewards._sum.platformCut?.toString() || '0'),
                userPayouts: parseFloat(thisWeekRewards._sum.userAmount?.toString() || '0'),
                trend,
                trendPercent: Math.round(trendPercent * 10) / 10,
            },
            thisMonth: {
                grossRevenue: parseFloat(monthRewards._sum.grossAmount?.toString() || '0'),
                platformRevenue: parseFloat(monthRewards._sum.platformCut?.toString() || '0'),
                userPayouts: parseFloat(monthRewards._sum.userAmount?.toString() || '0'),
            },
            dailyBreakdown: dailyData.map((d) => ({
                date: d.date.toISOString().split('T')[0],
                grossRevenue: parseFloat(d.grossRevenue.toString()),
                platformRevenue: parseFloat(d.platformRevenue.toString()),
                rewardsIssued: d.adCompletions,
            })),
        };
    }

    /**
     * Get active fraud alerts
     */
    async getFraudAlerts(): Promise<{
        alerts: FraudAlert[];
        summary: {
            critical: number;
            high: number;
            medium: number;
            low: number;
            totalPotentialLoss: number;
        };
    }> {
        const alerts: FraudAlert[] = [];

        // Alert 1: High volume from single IP
        const highVolumeIPs = await this.prisma.trafficQualityScore.findMany({
            where: {
                identifierType: 'ip',
                totalAdViews: { gt: 100 },
                overallScore: { lt: 40 },
            },
            orderBy: { totalAdViews: 'desc' },
            take: 10,
        });

        for (const ip of highVolumeIPs) {
            const usersFromIP = await this.prisma.device.groupBy({
                by: ['userId'],
                where: { ipAddress: ip.identifier },
            });

            if (usersFromIP.length > 2) {
                alerts.push({
                    id: `high-volume-ip-${ip.identifier}`,
                    type: 'HIGH_VOLUME_IP',
                    severity: 'HIGH',
                    message: `IP ${ip.identifier.substring(0, 8)}... has ${ip.totalAdViews} ad views with ${usersFromIP.length} accounts`,
                    affectedUsers: usersFromIP.length,
                    potentialLoss: ip.totalRewards * 0.7, // Estimated user payout
                    createdAt: ip.lastSeen,
                    isResolved: false,
                });
            }
        }

        // Alert 2: Suspicious conversion rates
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const todayConversions = await this.prisma.adEvent.groupBy({
            by: ['networkId'],
            where: {
                eventTime: { gte: today },
                eventType: 'AD_COMPLETION',
            },
            _count: true,
        });

        for (const conv of todayConversions) {
            const views = await this.prisma.adEvent.count({
                where: {
                    networkId: conv.networkId,
                    eventTime: { gte: today },
                    eventType: 'AD_VIEW',
                },
            });

            if (views > 10 && conv._count / views > 0.8) {
                const network = await this.prisma.adNetwork.findUnique({
                    where: { id: conv.networkId },
                });

                alerts.push({
                    id: `suspicious-conversion-${conv.networkId}`,
                    type: 'SUSPICIOUS_CONVERSION_RATE',
                    severity: 'CRITICAL',
                    message: `Network "${network?.displayName}" has ${Math.round((conv._count / views) * 100)}% conversion rate today - possible fraud`,
                    affectedUsers: 0,
                    potentialLoss: 0,
                    createdAt: new Date(),
                    isResolved: false,
                });
            }
        }

        // Alert 3: Many rejected rewards
        const rejectedToday = await this.prisma.rewardClaim.count({
            where: {
                createdAt: { gte: today },
                status: 'REJECTED',
            },
        });

        const totalToday = await this.prisma.rewardClaim.count({
            where: { createdAt: { gte: today } },
        });

        if (totalToday > 20 && rejectedToday / totalToday > 0.2) {
            alerts.push({
                id: `high-rejection-rate`,
                type: 'HIGH_REJECTION_RATE',
                severity: 'HIGH',
                message: `${Math.round((rejectedToday / totalToday) * 100)}% of today's rewards were rejected (${rejectedToday}/${totalToday})`,
                affectedUsers: 0,
                potentialLoss: 0,
                createdAt: new Date(),
                isResolved: false,
            });
        }

        // Alert 4: New accounts earning too much
        const newHighEarners = await this.prisma.user.findMany({
            where: {
                createdAt: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) },
            },
            include: {
                wallet: true,
            },
        });

        for (const user of newHighEarners) {
            if (user.wallet && parseFloat(user.wallet.lifetimeEarned.toString()) > 50) {
                alerts.push({
                    id: `new-high-earner-${user.id}`,
                    type: 'NEW_ACCOUNT_HIGH_EARNINGS',
                    severity: 'MEDIUM',
                    message: `New account ${user.email} earned ${user.wallet.lifetimeEarned} credits in first 24 hours`,
                    affectedUsers: 1,
                    potentialLoss: parseFloat(user.wallet.lifetimeEarned.toString()),
                    createdAt: user.createdAt,
                    isResolved: false,
                });
            }
        }

        // Summary
        const summary = {
            critical: alerts.filter((a) => a.severity === 'CRITICAL').length,
            high: alerts.filter((a) => a.severity === 'HIGH').length,
            medium: alerts.filter((a) => a.severity === 'MEDIUM').length,
            low: alerts.filter((a) => a.severity === 'LOW').length,
            totalPotentialLoss: alerts.reduce((sum, a) => sum + a.potentialLoss, 0),
        };

        return { alerts, summary };
    }

    /**
     * Get network performance comparison
     */
    async getNetworkPerformance(days: number = 7): Promise<NetworkPerformance[]> {
        const startDate = new Date();
        startDate.setDate(startDate.getDate() - days);
        startDate.setHours(0, 0, 0, 0);

        const networks = await this.prisma.adNetwork.findMany({
            where: { isActive: true },
        });

        const performances: NetworkPerformance[] = [];

        for (const network of networks) {
            const [impressions, clicks, completions] = await Promise.all([
                this.prisma.adEvent.count({
                    where: {
                        networkId: network.id,
                        eventTime: { gte: startDate },
                        eventType: 'AD_VIEW',
                    },
                }),
                this.prisma.adEvent.count({
                    where: {
                        networkId: network.id,
                        eventTime: { gte: startDate },
                        eventType: 'AD_CLICK',
                    },
                }),
                this.prisma.adEvent.count({
                    where: {
                        networkId: network.id,
                        eventTime: { gte: startDate },
                        eventType: 'AD_COMPLETION',
                    },
                }),
            ]);

            const rewardStats = await this.prisma.rewardClaim.aggregate({
                where: {
                    networkId: network.id,
                    createdAt: { gte: startDate },
                    status: { in: ['CONFIRMED', 'CREDITED'] },
                },
                _sum: { grossAmount: true },
                _count: true,
                _avg: { userAmount: true },
            });

            const rejectedRewards = await this.prisma.rewardClaim.count({
                where: {
                    networkId: network.id,
                    createdAt: { gte: startDate },
                    status: 'REJECTED',
                },
            });

            const totalRewards = rewardStats._count + rejectedRewards;

            const ctr = impressions > 0 ? (clicks / impressions) * 100 : 0;
            const conversionRate = clicks > 0 ? (completions / clicks) * 100 : 0;
            const rejectionRate = totalRewards > 0 ? (rejectedRewards / totalRewards) * 100 : 0;

            // Calculate health score
            let healthScore = 100;
            if (ctr > 50) healthScore -= 20; // Suspiciously high CTR
            if (ctr < 0.5 && impressions > 100) healthScore -= 15; // Very low CTR
            if (conversionRate > 80) healthScore -= 25; // Too high conversion
            if (rejectionRate > 20) healthScore -= 20; // High rejections
            if (impressions === 0) healthScore -= 30; // No traffic

            performances.push({
                networkId: network.id,
                networkName: network.displayName,
                impressions,
                clicks,
                completions,
                rewards: rewardStats._count,
                ctr: Math.round(ctr * 100) / 100,
                conversionRate: Math.round(conversionRate * 100) / 100,
                revenue: parseFloat(rewardStats._sum.grossAmount?.toString() || '0'),
                avgRewardValue: parseFloat(rewardStats._avg.userAmount?.toString() || '0'),
                rejectionRate: Math.round(rejectionRate * 100) / 100,
                healthScore: Math.max(0, healthScore),
            });
        }

        return performances.sort((a, b) => b.revenue - a.revenue);
    }

    /**
     * Get traffic quality overview
     */
    async getTrafficQualityOverview(): Promise<{
        overall: {
            avgScore: number;
            healthyPercent: number;
            warningPercent: number;
            blockedPercent: number;
        };
        byType: {
            users: { avg: number; count: number };
            ips: { avg: number; count: number };
            devices: { avg: number; count: number };
        };
        topRisks: Array<{ identifier: string; type: string; score: number; flags: string[] }>;
    }> {
        const allScores = await this.prisma.trafficQualityScore.findMany();

        if (allScores.length === 0) {
            return {
                overall: { avgScore: 50, healthyPercent: 100, warningPercent: 0, blockedPercent: 0 },
                byType: {
                    users: { avg: 50, count: 0 },
                    ips: { avg: 50, count: 0 },
                    devices: { avg: 50, count: 0 },
                },
                topRisks: [],
            };
        }

        const avgScore = allScores.reduce((sum, s) => sum + s.overallScore, 0) / allScores.length;
        const healthy = allScores.filter((s) => s.overallScore >= 80).length;
        const warning = allScores.filter((s) => s.overallScore >= 40 && s.overallScore < 80).length;
        const blocked = allScores.filter((s) => s.overallScore < 40).length;

        const userScores = allScores.filter((s) => s.identifierType === 'user');
        const ipScores = allScores.filter((s) => s.identifierType === 'ip');
        const deviceScores = allScores.filter((s) => s.identifierType === 'device');

        const topRisks = allScores
            .filter((s) => s.overallScore < 40)
            .sort((a, b) => a.overallScore - b.overallScore)
            .slice(0, 10)
            .map((s) => ({
                identifier: s.identifierType === 'user' ? s.identifier : s.identifier.substring(0, 12) + '...',
                type: s.identifierType,
                score: s.overallScore,
                flags: s.highRiskPatterns,
            }));

        return {
            overall: {
                avgScore: Math.round(avgScore),
                healthyPercent: Math.round((healthy / allScores.length) * 100),
                warningPercent: Math.round((warning / allScores.length) * 100),
                blockedPercent: Math.round((blocked / allScores.length) * 100),
            },
            byType: {
                users: {
                    avg: userScores.length > 0 
                        ? Math.round(userScores.reduce((sum, s) => sum + s.overallScore, 0) / userScores.length)
                        : 50,
                    count: userScores.length,
                },
                ips: {
                    avg: ipScores.length > 0
                        ? Math.round(ipScores.reduce((sum, s) => sum + s.overallScore, 0) / ipScores.length)
                        : 50,
                    count: ipScores.length,
                },
                devices: {
                    avg: deviceScores.length > 0
                        ? Math.round(deviceScores.reduce((sum, s) => sum + s.overallScore, 0) / deviceScores.length)
                        : 50,
                    count: deviceScores.length,
                },
            },
            topRisks,
        };
    }

    /**
     * Get compliance report for ad network review
     * 
     * WHY: When ad networks review your account, they want to see:
     * 1. Real traffic (not bots)
     * 2. Reasonable conversion rates
     * 3. Fraud prevention measures
     * 4. Clear user policies
     */
    async getComplianceReport(): Promise<{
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
    }> {
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

        // Traffic quality
        const [totalPageViews, botPageViews] = await Promise.all([
            this.prisma.pageView.count({ where: { viewedAt: { gte: thirtyDaysAgo } } }),
            this.prisma.pageView.count({ where: { viewedAt: { gte: thirtyDaysAgo }, isBot: true } }),
        ]);

        const avgEngagement = await this.prisma.pageView.aggregate({
            where: { viewedAt: { gte: thirtyDaysAgo }, timeOnPage: { not: null } },
            _avg: { timeOnPage: true },
        });

        const uniqueSessions = await this.prisma.pageView.groupBy({
            by: ['sessionId'],
            where: { viewedAt: { gte: thirtyDaysAgo } },
        });

        // Conversion health
        const analytics = await this.prisma.dailyAnalytics.findMany({
            where: { date: { gte: thirtyDaysAgo }, networkId: null },
        });

        const avgCTR = analytics.length > 0
            ? analytics.reduce((sum, a) => sum + parseFloat(a.clickThroughRate.toString()), 0) / analytics.length
            : 0;

        const avgCompletionRate = analytics.length > 0
            ? analytics.reduce((sum, a) => sum + parseFloat(a.completionRate.toString()), 0) / analytics.length
            : 0;

        // Fraud prevention
        const [rejections, clawbacks, blockedUsers] = await Promise.all([
            this.prisma.rewardClaim.count({
                where: { createdAt: { gte: thirtyDaysAgo }, status: 'REJECTED' },
            }),
            this.prisma.rewardClaim.count({
                where: { createdAt: { gte: thirtyDaysAgo }, status: 'CLAWED_BACK' },
            }),
            this.prisma.user.count({
                where: { updatedAt: { gte: thirtyDaysAgo }, status: { in: ['SUSPENDED', 'BANNED'] } },
            }),
        ]);

        return {
            trafficQuality: {
                botTrafficPercent: totalPageViews > 0 ? Math.round((botPageViews / totalPageViews) * 100) : 0,
                avgEngagementTime: Math.round(avgEngagement._avg.timeOnPage || 0),
                uniqueUsersPercent: totalPageViews > 0 
                    ? Math.round((uniqueSessions.length / totalPageViews) * 100) 
                    : 100,
            },
            conversionHealth: {
                avgClickThroughRate: Math.round(avgCTR * 10000) / 100, // Convert to percentage
                avgCompletionRate: Math.round(avgCompletionRate * 10000) / 100,
                isHealthy: avgCTR >= 0.01 && avgCTR <= 0.15 && avgCompletionRate >= 0.1 && avgCompletionRate <= 0.5,
            },
            fraudPrevention: {
                rejectionsLast30Days: rejections,
                clawbacksLast30Days: clawbacks,
                blockedUsersLast30Days: blockedUsers,
            },
            userPolicies: {
                hasDisclaimer: true, // We have disclaimers on all ad units
                hasTransparentEarnings: true, // We show gross/platform/user split
                hasDelayedRewards: true, // Rewards go through PENDING → CONFIRMED → CREDITED
                noGuaranteedMoney: true, // No "guaranteed" language in UI
            },
        };
    }
}
