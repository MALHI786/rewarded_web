/**
 * Ad Fraud Detection Service
 * 
 * WHY: Comprehensive fraud detection is critical for:
 *      1. Protecting platform revenue
 *      2. Maintaining ad network partnerships
 *      3. Passing manual reviews from Google/networks
 *      4. Legal compliance (no fake traffic)
 * 
 * This service implements multiple fraud detection layers:
 * - Device fingerprinting
 * - IP reputation checking
 * - Behavioral analysis
 * - Velocity detection
 * - Pattern matching
 */

import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../../common/prisma.service';
import { FraudCheckResult, FraudCheck, AdEventType } from '../types';

interface SuspiciousActivityLog {
    userId: string;
    eventType: string;
    severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
    details: any;
}

interface PreSessionCheckInput {
    userId: string;
    ipAddress: string;
    deviceFingerprint?: string;
    userAgent?: string;
    adUnitId: string;
}

@Injectable()
export class AdFraudService {
    private readonly logger = new Logger(AdFraudService.name);

    // Configurable thresholds
    private readonly THRESHOLDS = {
        // Velocity thresholds
        maxCompletionsPerHour: 5,
        maxCompletionsPerDay: 30,
        suspiciousVelocity: 3, // completions in 5 minutes

        // Timing thresholds
        minViewToClickSeconds: 1,
        maxViewToClickSeconds: 300, // 5 minutes
        minClickToCompleteSeconds: 5,
        suspiciouslyFastCompletion: 10, // seconds

        // Device/IP thresholds
        maxDevicesPerUser: 5,
        maxUsersPerIP: 10,
        maxUsersPerDevice: 3,

        // New account restrictions
        newAccountAgeHours: 24,
        newAccountMaxEarnings: 100,
    };

    constructor(private prisma: PrismaService) {}

    /**
     * Pre-session fraud check (before user starts an ad)
     * 
     * WHY: Prevents known bad actors from even starting offers.
     */
    async preSessionCheck(input: PreSessionCheckInput): Promise<FraudCheckResult> {
        const { userId, ipAddress, deviceFingerprint, userAgent, adUnitId } = input;
        const checks: FraudCheck[] = [];
        let totalScore = 0;

        // Check 1: User status
        const userCheck = await this.checkUserStatus(userId);
        checks.push(userCheck);
        totalScore += userCheck.score;

        // Check 2: IP reputation
        const ipCheck = await this.checkIPReputation(ipAddress);
        checks.push(ipCheck);
        totalScore += ipCheck.score;

        // Check 3: Device check
        if (deviceFingerprint) {
            const deviceCheck = await this.checkDevice(userId, deviceFingerprint);
            checks.push(deviceCheck);
            totalScore += deviceCheck.score;
        }

        // Check 4: User velocity
        const velocityCheck = await this.checkUserVelocity(userId);
        checks.push(velocityCheck);
        totalScore += velocityCheck.score;

        // Check 5: New account restrictions
        const newAccountCheck = await this.checkNewAccountRestrictions(userId);
        checks.push(newAccountCheck);
        totalScore += newAccountCheck.score;

        // Check 6: User-agent validation
        if (userAgent) {
            const uaCheck = this.checkUserAgent(userAgent);
            checks.push(uaCheck);
            totalScore += uaCheck.score;
        }

        const blocked = totalScore >= 50;
        const requiresReview = totalScore >= 30 && totalScore < 50;

        if (blocked || requiresReview) {
            await this.logFraudCheck(userId, totalScore, checks, ipAddress, deviceFingerprint);
        }

        return {
            allowed: !blocked,
            fraudScore: totalScore,
            blockedReason: blocked ? checks.filter(c => !c.passed).map(c => c.details).join('; ') : undefined,
            requiresReview,
            checks,
        };
    }

    /**
     * Post-completion fraud check
     * 
     * WHY: Validates the completion after it happens, before crediting.
     */
    async postCompletionCheck(
        userId: string,
        sessionId: string,
        ipAddress?: string,
    ): Promise<FraudCheckResult> {
        const checks: FraudCheck[] = [];
        let totalScore = 0;

        // Get session events
        const sessionEvents = await this.prisma.adEvent.findMany({
            where: { sessionId },
            orderBy: { eventTime: 'asc' },
        });

        const viewEvent = sessionEvents.find(e => e.eventType === 'AD_VIEW');
        const clickEvent = sessionEvents.find(e => e.eventType === 'AD_CLICK');
        const completionEvent = sessionEvents.find(e => e.eventType === 'AD_COMPLETION');

        // Check 1: Session flow validation
        const flowCheck = this.validateSessionFlow(viewEvent, clickEvent, completionEvent);
        checks.push(flowCheck);
        totalScore += flowCheck.score;

        // Check 2: Timing analysis
        if (viewEvent && completionEvent) {
            const timingCheck = this.analyzeEventTiming(viewEvent, clickEvent, completionEvent);
            checks.push(timingCheck);
            totalScore += timingCheck.score;
        }

        // Check 3: IP consistency
        if (ipAddress && viewEvent?.ipAddress) {
            const ipConsistencyCheck = this.checkIPConsistency(viewEvent.ipAddress, ipAddress);
            checks.push(ipConsistencyCheck);
            totalScore += ipConsistencyCheck.score;
        }

        // Check 4: Recent completion pattern
        const patternCheck = await this.checkCompletionPatterns(userId);
        checks.push(patternCheck);
        totalScore += patternCheck.score;

        return {
            allowed: totalScore < 50,
            fraudScore: totalScore,
            blockedReason: totalScore >= 50 ? 
                checks.filter(c => !c.passed).map(c => c.details).join('; ') : undefined,
            requiresReview: totalScore >= 30 && totalScore < 50,
            checks,
        };
    }

    /**
     * Log suspicious activity for manual review
     */
    async logSuspiciousActivity(log: SuspiciousActivityLog): Promise<void> {
        await this.prisma.fraudEvent.create({
            data: {
                userId: log.userId,
                eventType: log.eventType,
                severity: log.severity,
                details: log.details,
            },
        });

        this.logger.warn(
            `Suspicious activity: user=${log.userId}, type=${log.eventType}, ` +
            `severity=${log.severity}, details=${JSON.stringify(log.details)}`
        );
    }

    // ==================== Individual Checks ====================

    private async checkUserStatus(userId: string): Promise<FraudCheck> {
        const user = await this.prisma.user.findUnique({
            where: { id: userId },
            select: { status: true, emailVerified: true },
        });

        if (!user) {
            return { name: 'user_status', passed: false, score: 100, details: 'User not found' };
        }

        if (user.status === 'BANNED') {
            return { name: 'user_status', passed: false, score: 100, details: 'User is banned' };
        }

        if (user.status === 'SUSPENDED') {
            return { name: 'user_status', passed: false, score: 50, details: 'User is suspended' };
        }

        // Unverified email is suspicious but not blocking
        if (!user.emailVerified) {
            return { name: 'user_status', passed: true, score: 10, details: 'Email not verified' };
        }

        return { name: 'user_status', passed: true, score: 0 };
    }

    private async checkIPReputation(ipAddress: string): Promise<FraudCheck> {
        // Check how many users have used this IP recently
        const recentUsersFromIP = await this.prisma.adEvent.groupBy({
            by: ['userId'],
            where: {
                ipAddress,
                eventTime: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) },
            },
        });

        const userCount = recentUsersFromIP.length;

        if (userCount > this.THRESHOLDS.maxUsersPerIP) {
            return {
                name: 'ip_reputation',
                passed: false,
                score: 40,
                details: `${userCount} users from this IP in 24h (limit: ${this.THRESHOLDS.maxUsersPerIP})`,
            };
        }

        if (userCount > this.THRESHOLDS.maxUsersPerIP / 2) {
            return {
                name: 'ip_reputation',
                passed: true,
                score: 15,
                details: `${userCount} users from this IP (elevated)`,
            };
        }

        // Check for known bad IPs (could integrate with IP reputation service)
        // For now, just basic checks

        return { name: 'ip_reputation', passed: true, score: 0 };
    }

    private async checkDevice(userId: string, fingerprint: string): Promise<FraudCheck> {
        // Check if device is blocked
        const device = await this.prisma.device.findUnique({
            where: { userId_fingerprint: { userId, fingerprint } },
        });

        if (device?.isBlocked) {
            return { name: 'device_check', passed: false, score: 100, details: 'Device is blocked' };
        }

        // Check how many users have used this device
        const usersOnDevice = await this.prisma.device.count({
            where: { fingerprint },
        });

        if (usersOnDevice > this.THRESHOLDS.maxUsersPerDevice) {
            return {
                name: 'device_check',
                passed: false,
                score: 50,
                details: `${usersOnDevice} users on this device (limit: ${this.THRESHOLDS.maxUsersPerDevice})`,
            };
        }

        // Check user's device count
        const userDevices = await this.prisma.device.count({
            where: { userId },
        });

        if (userDevices > this.THRESHOLDS.maxDevicesPerUser) {
            return {
                name: 'device_check',
                passed: true,
                score: 20,
                details: `User has ${userDevices} devices (elevated)`,
            };
        }

        return { name: 'device_check', passed: true, score: 0 };
    }

    private async checkUserVelocity(userId: string): Promise<FraudCheck> {
        const now = new Date();
        const fiveMinutesAgo = new Date(now.getTime() - 5 * 60 * 1000);
        const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);
        const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);

        // Check 5-minute velocity
        const recentCompletions = await this.prisma.adEvent.count({
            where: {
                userId,
                eventType: 'AD_COMPLETION',
                isValid: true,
                eventTime: { gte: fiveMinutesAgo },
            },
        });

        if (recentCompletions >= this.THRESHOLDS.suspiciousVelocity) {
            return {
                name: 'velocity_check',
                passed: false,
                score: 60,
                details: `${recentCompletions} completions in 5 minutes (suspicious)`,
            };
        }

        // Check hourly velocity
        const hourlyCompletions = await this.prisma.adEvent.count({
            where: {
                userId,
                eventType: 'AD_COMPLETION',
                isValid: true,
                eventTime: { gte: oneHourAgo },
            },
        });

        if (hourlyCompletions >= this.THRESHOLDS.maxCompletionsPerHour) {
            return {
                name: 'velocity_check',
                passed: false,
                score: 40,
                details: `${hourlyCompletions} completions in 1 hour (limit: ${this.THRESHOLDS.maxCompletionsPerHour})`,
            };
        }

        // Check daily velocity
        const dailyCompletions = await this.prisma.adEvent.count({
            where: {
                userId,
                eventType: 'AD_COMPLETION',
                isValid: true,
                eventTime: { gte: oneDayAgo },
            },
        });

        if (dailyCompletions >= this.THRESHOLDS.maxCompletionsPerDay) {
            return {
                name: 'velocity_check',
                passed: false,
                score: 30,
                details: `${dailyCompletions} completions today (limit: ${this.THRESHOLDS.maxCompletionsPerDay})`,
            };
        }

        return { name: 'velocity_check', passed: true, score: 0 };
    }

    private async checkNewAccountRestrictions(userId: string): Promise<FraudCheck> {
        const user = await this.prisma.user.findUnique({
            where: { id: userId },
            select: { createdAt: true },
        });

        if (!user) {
            return { name: 'new_account', passed: false, score: 100, details: 'User not found' };
        }

        const accountAgeHours = (Date.now() - user.createdAt.getTime()) / (1000 * 60 * 60);

        if (accountAgeHours < this.THRESHOLDS.newAccountAgeHours) {
            // Check earnings for new account
            const totalEarnings = await this.prisma.rewardClaim.aggregate({
                where: { userId, status: 'CREDITED' },
                _sum: { userAmount: true },
            });

            const earnings = parseFloat(totalEarnings._sum.userAmount?.toString() || '0');

            if (earnings >= this.THRESHOLDS.newAccountMaxEarnings) {
                return {
                    name: 'new_account',
                    passed: false,
                    score: 40,
                    details: `New account (${accountAgeHours.toFixed(1)}h old) with ${earnings} credits`,
                };
            }

            return {
                name: 'new_account',
                passed: true,
                score: 15,
                details: `New account (${accountAgeHours.toFixed(1)}h old)`,
            };
        }

        return { name: 'new_account', passed: true, score: 0 };
    }

    private checkUserAgent(userAgent: string): FraudCheck {
        const ua = userAgent.toLowerCase();

        // Check for known bot patterns
        const botPatterns = [
            'bot', 'crawler', 'spider', 'scraper',
            'headless', 'phantom', 'selenium', 'puppeteer',
            'curl', 'wget', 'python-requests', 'axios',
        ];

        for (const pattern of botPatterns) {
            if (ua.includes(pattern)) {
                return {
                    name: 'user_agent',
                    passed: false,
                    score: 80,
                    details: `Suspicious user agent: ${pattern} detected`,
                };
            }
        }

        // Check for missing/minimal user agent
        if (!userAgent || userAgent.length < 20) {
            return {
                name: 'user_agent',
                passed: true,
                score: 20,
                details: 'Minimal user agent',
            };
        }

        return { name: 'user_agent', passed: true, score: 0 };
    }

    private validateSessionFlow(
        viewEvent: any,
        clickEvent: any,
        completionEvent: any,
    ): FraudCheck {
        // Must have view event
        if (!viewEvent) {
            return {
                name: 'session_flow',
                passed: false,
                score: 50,
                details: 'No view event in session',
            };
        }

        // If click required but missing
        if (completionEvent && !clickEvent && viewEvent) {
            return {
                name: 'session_flow',
                passed: true,
                score: 10,
                details: 'Completion without click event',
            };
        }

        return { name: 'session_flow', passed: true, score: 0 };
    }

    private analyzeEventTiming(
        viewEvent: any,
        clickEvent: any,
        completionEvent: any,
    ): FraudCheck {
        const viewTime = viewEvent.eventTime.getTime();
        const completionTime = completionEvent?.eventTime.getTime() || Date.now();
        const totalSeconds = (completionTime - viewTime) / 1000;

        // Suspiciously fast completion
        if (totalSeconds < this.THRESHOLDS.suspiciouslyFastCompletion) {
            return {
                name: 'timing_analysis',
                passed: false,
                score: 40,
                details: `Completion in ${totalSeconds}s (suspiciously fast)`,
            };
        }

        // Check click timing if present
        if (clickEvent) {
            const viewToClick = (clickEvent.eventTime.getTime() - viewTime) / 1000;

            if (viewToClick < this.THRESHOLDS.minViewToClickSeconds) {
                return {
                    name: 'timing_analysis',
                    passed: true,
                    score: 20,
                    details: `View to click in ${viewToClick}s (very fast)`,
                };
            }
        }

        return { name: 'timing_analysis', passed: true, score: 0 };
    }

    private checkIPConsistency(originalIP: string, currentIP: string): FraudCheck {
        if (originalIP !== currentIP) {
            return {
                name: 'ip_consistency',
                passed: true,
                score: 15,
                details: 'IP changed during session',
            };
        }

        return { name: 'ip_consistency', passed: true, score: 0 };
    }

    private async checkCompletionPatterns(userId: string): Promise<FraudCheck> {
        // Check for unusual completion patterns (same time every day, etc.)
        const recentCompletions = await this.prisma.adEvent.findMany({
            where: {
                userId,
                eventType: 'AD_COMPLETION',
                eventTime: { gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) },
            },
            select: { eventTime: true, adUnitId: true },
            orderBy: { eventTime: 'desc' },
        });

        // Check for repetitive ad unit patterns
        const adUnitCounts: Record<string, number> = {};
        for (const completion of recentCompletions) {
            adUnitCounts[completion.adUnitId] = (adUnitCounts[completion.adUnitId] || 0) + 1;
        }

        // If user completes same ad unit many times, suspicious
        const maxRepetitions = Math.max(...Object.values(adUnitCounts), 0);
        if (maxRepetitions > 10) {
            return {
                name: 'completion_pattern',
                passed: true,
                score: 20,
                details: `Same ad unit completed ${maxRepetitions} times in 7 days`,
            };
        }

        return { name: 'completion_pattern', passed: true, score: 0 };
    }

    private async logFraudCheck(
        userId: string,
        score: number,
        checks: FraudCheck[],
        ipAddress?: string,
        fingerprint?: string,
    ): Promise<void> {
        const severity = score >= 80 ? 'CRITICAL' :
                        score >= 50 ? 'HIGH' :
                        score >= 30 ? 'MEDIUM' : 'LOW';

        await this.prisma.fraudEvent.create({
            data: {
                userId,
                eventType: 'FRAUD_CHECK',
                severity,
                ipAddress,
                fingerprint,
                details: { score, checks: checks.map(c => ({ ...c })) } as any,
            },
        });
    }

    /**
     * Get user's fraud risk profile
     */
    async getUserFraudProfile(userId: string): Promise<{
        riskScore: number;
        riskLevel: string;
        recentFlags: number;
        accountStatus: string;
    }> {
        const user = await this.prisma.user.findUnique({
            where: { id: userId },
            select: { status: true, emailVerified: true, createdAt: true },
        });

        if (!user) {
            return { riskScore: 100, riskLevel: 'CRITICAL', recentFlags: 0, accountStatus: 'NOT_FOUND' };
        }

        // Count recent fraud events
        const recentFlags = await this.prisma.fraudEvent.count({
            where: {
                userId,
                createdAt: { gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) },
            },
        });

        let riskScore = 0;

        if (!user.emailVerified) riskScore += 10;
        if (user.status === 'SUSPENDED') riskScore += 30;
        if (user.status === 'BANNED') riskScore += 100;

        riskScore += Math.min(50, recentFlags * 10);

        const riskLevel = riskScore >= 80 ? 'CRITICAL' :
                         riskScore >= 50 ? 'HIGH' :
                         riskScore >= 20 ? 'MEDIUM' : 'LOW';

        return {
            riskScore,
            riskLevel,
            recentFlags,
            accountStatus: user.status,
        };
    }
}
