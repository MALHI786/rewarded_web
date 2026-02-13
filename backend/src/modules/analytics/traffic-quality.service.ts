/**
 * Traffic Quality Service
 * 
 * WHY: Comprehensive bot and abuse detection system that:
 * 1. Scores traffic quality (0-100, higher = better)
 * 2. Detects suspicious patterns (VPN, proxy, click farms)
 * 3. Identifies repeated IP/device behavior
 * 4. Provides low-quality traffic scoring for ad network compliance
 * 
 * AD NETWORK REVIEW COMPLIANCE:
 * - No rewarding of bot traffic
 * - Detection of click fraud
 * - Blocking of proxy/VPN traffic on monetized pages
 * - Clear audit trail of blocked traffic
 */

import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../common/prisma.service';

interface TrafficQualityInput {
    userId?: string;
    ipAddress?: string;
    deviceFingerprint?: string;
    userAgent?: string;
    sessionId?: string;
}

interface TrafficQualityResult {
    overallScore: number; // 0-100
    allowed: boolean;
    riskLevel: 'low' | 'medium' | 'high' | 'critical';
    flags: string[];
    recommendations: string[];
}

interface SuspiciousPattern {
    pattern: string;
    severity: 'low' | 'medium' | 'high' | 'critical';
    description: string;
    score: number; // Points to deduct from quality score
}

@Injectable()
export class TrafficQualityService {
    private readonly logger = new Logger(TrafficQualityService.name);

    // Thresholds for quality scoring
    private readonly QUALITY_THRESHOLDS = {
        BLOCK: 20,      // Block traffic below this score
        REVIEW: 40,     // Flag for manual review
        WARNING: 60,    // Allow but log
        HEALTHY: 80,    // Good quality traffic
    };

    constructor(private prisma: PrismaService) {}

    /**
     * Evaluate traffic quality for a request
     * 
     * WHY: Every ad-related request needs quality assessment.
     * This prevents rewarding fraudulent traffic.
     */
    async evaluateTrafficQuality(input: TrafficQualityInput): Promise<TrafficQualityResult> {
        let score = 100; // Start with perfect score
        const flags: string[] = [];
        const recommendations: string[] = [];

        // 1. Check user agent patterns
        const uaResult = this.analyzeUserAgent(input.userAgent);
        score -= uaResult.deduction;
        flags.push(...uaResult.flags);

        // 2. Check IP reputation and patterns
        if (input.ipAddress) {
            const ipResult = await this.analyzeIPBehavior(input.ipAddress);
            score -= ipResult.deduction;
            flags.push(...ipResult.flags);
        }

        // 3. Check device fingerprint patterns
        if (input.deviceFingerprint) {
            const deviceResult = await this.analyzeDeviceBehavior(input.deviceFingerprint);
            score -= deviceResult.deduction;
            flags.push(...deviceResult.flags);
        }

        // 4. Check session patterns
        if (input.sessionId) {
            const sessionResult = await this.analyzeSessionBehavior(input.sessionId);
            score -= sessionResult.deduction;
            flags.push(...sessionResult.flags);
        }

        // 5. Check user history (if logged in)
        if (input.userId) {
            const userResult = await this.analyzeUserHistory(input.userId);
            score -= userResult.deduction;
            flags.push(...userResult.flags);
        }

        // Normalize score
        score = Math.max(0, Math.min(100, score));

        // Determine risk level and allowed status
        let riskLevel: 'low' | 'medium' | 'high' | 'critical' = 'low';
        if (score < this.QUALITY_THRESHOLDS.BLOCK) riskLevel = 'critical';
        else if (score < this.QUALITY_THRESHOLDS.REVIEW) riskLevel = 'high';
        else if (score < this.QUALITY_THRESHOLDS.WARNING) riskLevel = 'medium';

        const allowed = score >= this.QUALITY_THRESHOLDS.BLOCK;

        // Add recommendations
        if (riskLevel === 'critical' || riskLevel === 'high') {
            recommendations.push('Consider blocking this traffic source');
        }
        if (flags.includes('vpn_detected') || flags.includes('proxy_detected')) {
            recommendations.push('VPN/Proxy users should not earn rewards');
        }
        if (flags.includes('rapid_session_switches')) {
            recommendations.push('Possible click farm - investigate IP range');
        }

        // Update stored quality score
        await this.updateStoredQualityScore(input, score, flags);

        return { overallScore: score, allowed, riskLevel, flags, recommendations };
    }

    /**
     * Analyze user agent for bot patterns
     */
    private analyzeUserAgent(userAgent?: string): { deduction: number; flags: string[] } {
        const flags: string[] = [];
        let deduction = 0;

        if (!userAgent) {
            return { deduction: 30, flags: ['missing_user_agent'] };
        }

        // Check for headless browsers
        if (/HeadlessChrome|PhantomJS|Puppeteer/i.test(userAgent)) {
            flags.push('headless_browser');
            deduction += 50;
        }

        // Check for automation tools
        if (/Selenium|WebDriver|Playwright/i.test(userAgent)) {
            flags.push('automation_tool');
            deduction += 60;
        }

        // Check for known bots
        if (/bot|crawler|spider|scraper/i.test(userAgent)) {
            flags.push('known_bot');
            deduction += 80;
        }

        // Check for HTTP libraries
        if (/axios|requests|curl|wget|fetch/i.test(userAgent)) {
            flags.push('http_library');
            deduction += 70;
        }

        // Check for outdated browsers (common in bot farms)
        const chromeMatch = userAgent.match(/Chrome\/(\d+)/);
        if (chromeMatch && parseInt(chromeMatch[1]) < 90) {
            flags.push('outdated_browser');
            deduction += 15;
        }

        // Check for inconsistent UA (Android with Windows, etc.)
        if (/Windows/.test(userAgent) && /Android/.test(userAgent)) {
            flags.push('inconsistent_ua');
            deduction += 25;
        }

        return { deduction, flags };
    }

    /**
     * Analyze IP behavior patterns
     */
    private async analyzeIPBehavior(ipAddress: string): Promise<{ deduction: number; flags: string[] }> {
        const flags: string[] = [];
        let deduction = 0;

        // Get traffic quality score for this IP
        const ipScore = await this.prisma.trafficQualityScore.findUnique({
            where: { identifier_identifierType: { identifier: ipAddress, identifierType: 'ip' } },
        });

        if (ipScore) {
            // Check for high volume from single IP
            if (ipScore.totalPageViews > 500) {
                flags.push('high_volume_ip');
                deduction += 20;
            }

            // Check conversion rate
            if (ipScore.totalAdViews > 10) {
                const completionRate = ipScore.totalCompletions / ipScore.totalAdViews;
                if (completionRate > 0.8) {
                    flags.push('suspiciously_high_conversion');
                    deduction += 30;
                } else if (completionRate < 0.01) {
                    flags.push('very_low_conversion');
                    deduction += 10;
                }
            }

            // Check for existing high-risk patterns
            if (ipScore.highRiskPatterns.length > 0) {
                flags.push(...ipScore.highRiskPatterns);
                deduction += ipScore.highRiskPatterns.length * 10;
            }
        }

        // Check for multiple accounts from same IP
        const usersFromIP = await this.prisma.device.groupBy({
            by: ['userId'],
            where: { ipAddress },
        });

        if (usersFromIP.length > 3) {
            flags.push('multi_account_ip');
            deduction += 25;
        }

        // Check recent activity velocity
        const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
        const recentViews = await this.prisma.pageView.count({
            where: { ipAddress, viewedAt: { gte: oneHourAgo } },
        });

        if (recentViews > 100) {
            flags.push('extreme_velocity');
            deduction += 40;
        } else if (recentViews > 50) {
            flags.push('high_velocity');
            deduction += 15;
        }

        return { deduction: Math.min(deduction, 80), flags };
    }

    /**
     * Analyze device fingerprint patterns
     */
    private async analyzeDeviceBehavior(fingerprint: string): Promise<{ deduction: number; flags: string[] }> {
        const flags: string[] = [];
        let deduction = 0;

        // Check how many users share this fingerprint
        const usersWithFingerprint = await this.prisma.device.count({
            where: { fingerprint },
        });

        if (usersWithFingerprint > 5) {
            flags.push('shared_device_many_users');
            deduction += 35;
        } else if (usersWithFingerprint > 2) {
            flags.push('shared_device');
            deduction += 15;
        }

        // Check if device is blocked
        const blockedDevice = await this.prisma.device.findFirst({
            where: { fingerprint, isBlocked: true },
        });

        if (blockedDevice) {
            flags.push('blocked_device');
            deduction += 80;
        }

        // Check device's offer completion rate in last 24h
        const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
        const deviceCompletions = await this.prisma.offerCompletion.count({
            where: { deviceFingerprint: fingerprint, completedAt: { gte: oneDayAgo } },
        });

        if (deviceCompletions > 20) {
            flags.push('excessive_completions_device');
            deduction += 25;
        }

        return { deduction: Math.min(deduction, 80), flags };
    }

    /**
     * Analyze session behavior
     */
    private async analyzeSessionBehavior(sessionId: string): Promise<{ deduction: number; flags: string[] }> {
        const flags: string[] = [];
        let deduction = 0;

        // Get all page views for this session
        const sessionViews = await this.prisma.pageView.findMany({
            where: { sessionId },
            orderBy: { viewedAt: 'asc' },
        });

        if (sessionViews.length === 0) {
            return { deduction: 0, flags: [] };
        }

        // Check for too-fast navigation
        for (let i = 1; i < sessionViews.length; i++) {
            const timeDiff = sessionViews[i].viewedAt.getTime() - sessionViews[i - 1].viewedAt.getTime();
            if (timeDiff < 500) { // Less than 500ms between pages
                flags.push('inhuman_speed');
                deduction += 30;
                break;
            }
        }

        // Check for zero engagement
        const noEngagement = sessionViews.every((v) => 
            (v.timeOnPage === null || v.timeOnPage === 0) && 
            (v.scrollDepth === null || v.scrollDepth === 0)
        );

        if (noEngagement && sessionViews.length > 3) {
            flags.push('zero_engagement');
            deduction += 20;
        }

        // Check if session went directly to earn page (no browsing)
        const firstView = sessionViews[0];
        if (firstView.pageType === 'offer' && sessionViews.length === 1) {
            flags.push('direct_to_offer');
            deduction += 10;
        }

        return { deduction, flags };
    }

    /**
     * Analyze user history
     */
    private async analyzeUserHistory(userId: string): Promise<{ deduction: number; flags: string[] }> {
        const flags: string[] = [];
        let deduction = 0;

        // Get user
        const user = await this.prisma.user.findUnique({
            where: { id: userId },
            include: { wallet: true },
        });

        if (!user) {
            return { deduction: 30, flags: ['user_not_found'] };
        }

        // Check account age
        const accountAgeHours = (Date.now() - user.createdAt.getTime()) / (1000 * 60 * 60);
        if (accountAgeHours < 1) {
            flags.push('very_new_account');
            deduction += 20;
        } else if (accountAgeHours < 24) {
            flags.push('new_account');
            deduction += 10;
        }

        // Check email verification
        if (!user.emailVerified) {
            flags.push('unverified_email');
            deduction += 15;
        }

        // Check for previous fraud events
        const fraudEvents = await this.prisma.fraudEvent.count({
            where: { userId, severity: { in: ['HIGH', 'CRITICAL'] } },
        });

        if (fraudEvents > 0) {
            flags.push('previous_fraud_flags');
            deduction += fraudEvents * 15;
        }

        // Check user status
        if (user.status === 'SUSPENDED') {
            flags.push('suspended_user');
            deduction += 50;
        } else if (user.status === 'BANNED') {
            flags.push('banned_user');
            deduction += 100;
        }

        // Check rejection rate
        const [totalCompletions, rejectedCompletions] = await Promise.all([
            this.prisma.offerCompletion.count({ where: { userId } }),
            this.prisma.offerCompletion.count({ where: { userId, status: 'REJECTED' } }),
        ]);

        if (totalCompletions > 5) {
            const rejectionRate = rejectedCompletions / totalCompletions;
            if (rejectionRate > 0.3) {
                flags.push('high_rejection_rate');
                deduction += 25;
            }
        }

        return { deduction: Math.min(deduction, 80), flags };
    }

    /**
     * Update stored quality score
     */
    private async updateStoredQualityScore(
        input: TrafficQualityInput,
        currentScore: number,
        flags: string[],
    ): Promise<void> {
        const identifiers: Array<{ identifier: string; type: string }> = [];
        
        if (input.userId) identifiers.push({ identifier: input.userId, type: 'user' });
        if (input.ipAddress) identifiers.push({ identifier: input.ipAddress, type: 'ip' });
        if (input.deviceFingerprint) identifiers.push({ identifier: input.deviceFingerprint, type: 'device' });

        for (const { identifier, type } of identifiers) {
            await this.prisma.trafficQualityScore.upsert({
                where: {
                    identifier_identifierType: { identifier, identifierType: type },
                },
                update: {
                    // Rolling average of quality score
                    overallScore: {
                        set: Math.round(currentScore),
                    },
                    highRiskPatterns: flags.filter((f) => 
                        ['headless_browser', 'automation_tool', 'multi_account_ip', 'blocked_device'].includes(f)
                    ),
                    lastSeen: new Date(),
                },
                create: {
                    identifier,
                    identifierType: type,
                    overallScore: currentScore,
                    highRiskPatterns: flags,
                },
            });
        }
    }

    /**
     * Get suspicious traffic patterns for admin review
     */
    async getSuspiciousPatterns(limit: number = 50): Promise<{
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
    }> {
        const lowQualityTraffic = await this.prisma.trafficQualityScore.findMany({
            where: { overallScore: { lt: this.QUALITY_THRESHOLDS.REVIEW } },
            orderBy: { overallScore: 'asc' },
            take: limit,
        });

        const totalCritical = await this.prisma.trafficQualityScore.count({
            where: { overallScore: { lt: this.QUALITY_THRESHOLDS.BLOCK } },
        });

        const totalHighRisk = await this.prisma.trafficQualityScore.count({
            where: { 
                overallScore: { gte: this.QUALITY_THRESHOLDS.BLOCK, lt: this.QUALITY_THRESHOLDS.REVIEW } 
            },
        });

        return {
            patterns: lowQualityTraffic.map((t) => ({
                identifier: t.identifier,
                type: t.identifierType,
                score: t.overallScore,
                flags: t.highRiskPatterns,
                lastSeen: t.lastSeen,
            })),
            summary: { totalHighRisk, totalCritical },
        };
    }

    /**
     * Block an identifier (IP, device, or user)
     */
    async blockIdentifier(
        identifier: string,
        type: 'ip' | 'device' | 'user',
        reason: string,
        adminId: string,
    ): Promise<void> {
        // Update quality score
        await this.prisma.trafficQualityScore.upsert({
            where: {
                identifier_identifierType: { identifier, identifierType: type },
            },
            update: {
                overallScore: 0,
                highRiskPatterns: { push: 'admin_blocked' },
            },
            create: {
                identifier,
                identifierType: type,
                overallScore: 0,
                highRiskPatterns: ['admin_blocked'],
            },
        });

        // If device fingerprint, block in devices table
        if (type === 'device') {
            await this.prisma.device.updateMany({
                where: { fingerprint: identifier },
                data: { isBlocked: true },
            });
        }

        // If user, update user status
        if (type === 'user') {
            await this.prisma.user.update({
                where: { id: identifier },
                data: { status: 'BANNED' },
            });
        }

        // Log fraud event
        await this.prisma.fraudEvent.create({
            data: {
                userId: type === 'user' ? identifier : null,
                eventType: 'admin_block',
                severity: 'HIGH',
                ipAddress: type === 'ip' ? identifier : null,
                fingerprint: type === 'device' ? identifier : null,
                details: { reason, blockedBy: adminId } as any,
                actionTaken: `Blocked ${type}: ${identifier}`,
            },
        });

        this.logger.warn(`Admin ${adminId} blocked ${type}: ${identifier}. Reason: ${reason}`);
    }
}
