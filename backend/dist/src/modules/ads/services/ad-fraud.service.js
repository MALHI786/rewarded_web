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
var AdFraudService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.AdFraudService = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("../../../common/prisma.service");
let AdFraudService = AdFraudService_1 = class AdFraudService {
    prisma;
    logger = new common_1.Logger(AdFraudService_1.name);
    THRESHOLDS = {
        maxCompletionsPerHour: 5,
        maxCompletionsPerDay: 30,
        suspiciousVelocity: 3,
        minViewToClickSeconds: 1,
        maxViewToClickSeconds: 300,
        minClickToCompleteSeconds: 5,
        suspiciouslyFastCompletion: 10,
        maxDevicesPerUser: 5,
        maxUsersPerIP: 10,
        maxUsersPerDevice: 3,
        newAccountAgeHours: 24,
        newAccountMaxEarnings: 100,
    };
    constructor(prisma) {
        this.prisma = prisma;
    }
    async preSessionCheck(input) {
        const { userId, ipAddress, deviceFingerprint, userAgent, adUnitId } = input;
        const checks = [];
        let totalScore = 0;
        const userCheck = await this.checkUserStatus(userId);
        checks.push(userCheck);
        totalScore += userCheck.score;
        const ipCheck = await this.checkIPReputation(ipAddress);
        checks.push(ipCheck);
        totalScore += ipCheck.score;
        if (deviceFingerprint) {
            const deviceCheck = await this.checkDevice(userId, deviceFingerprint);
            checks.push(deviceCheck);
            totalScore += deviceCheck.score;
        }
        const velocityCheck = await this.checkUserVelocity(userId);
        checks.push(velocityCheck);
        totalScore += velocityCheck.score;
        const newAccountCheck = await this.checkNewAccountRestrictions(userId);
        checks.push(newAccountCheck);
        totalScore += newAccountCheck.score;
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
    async postCompletionCheck(userId, sessionId, ipAddress) {
        const checks = [];
        let totalScore = 0;
        const sessionEvents = await this.prisma.adEvent.findMany({
            where: { sessionId },
            orderBy: { eventTime: 'asc' },
        });
        const viewEvent = sessionEvents.find(e => e.eventType === 'AD_VIEW');
        const clickEvent = sessionEvents.find(e => e.eventType === 'AD_CLICK');
        const completionEvent = sessionEvents.find(e => e.eventType === 'AD_COMPLETION');
        const flowCheck = this.validateSessionFlow(viewEvent, clickEvent, completionEvent);
        checks.push(flowCheck);
        totalScore += flowCheck.score;
        if (viewEvent && completionEvent) {
            const timingCheck = this.analyzeEventTiming(viewEvent, clickEvent, completionEvent);
            checks.push(timingCheck);
            totalScore += timingCheck.score;
        }
        if (ipAddress && viewEvent?.ipAddress) {
            const ipConsistencyCheck = this.checkIPConsistency(viewEvent.ipAddress, ipAddress);
            checks.push(ipConsistencyCheck);
            totalScore += ipConsistencyCheck.score;
        }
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
    async logSuspiciousActivity(log) {
        await this.prisma.fraudEvent.create({
            data: {
                userId: log.userId,
                eventType: log.eventType,
                severity: log.severity,
                details: log.details,
            },
        });
        this.logger.warn(`Suspicious activity: user=${log.userId}, type=${log.eventType}, ` +
            `severity=${log.severity}, details=${JSON.stringify(log.details)}`);
    }
    async checkUserStatus(userId) {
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
        if (!user.emailVerified) {
            return { name: 'user_status', passed: true, score: 10, details: 'Email not verified' };
        }
        return { name: 'user_status', passed: true, score: 0 };
    }
    async checkIPReputation(ipAddress) {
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
        return { name: 'ip_reputation', passed: true, score: 0 };
    }
    async checkDevice(userId, fingerprint) {
        const device = await this.prisma.device.findUnique({
            where: { userId_fingerprint: { userId, fingerprint } },
        });
        if (device?.isBlocked) {
            return { name: 'device_check', passed: false, score: 100, details: 'Device is blocked' };
        }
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
    async checkUserVelocity(userId) {
        const now = new Date();
        const fiveMinutesAgo = new Date(now.getTime() - 5 * 60 * 1000);
        const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);
        const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);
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
    async checkNewAccountRestrictions(userId) {
        const user = await this.prisma.user.findUnique({
            where: { id: userId },
            select: { createdAt: true },
        });
        if (!user) {
            return { name: 'new_account', passed: false, score: 100, details: 'User not found' };
        }
        const accountAgeHours = (Date.now() - user.createdAt.getTime()) / (1000 * 60 * 60);
        if (accountAgeHours < this.THRESHOLDS.newAccountAgeHours) {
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
    checkUserAgent(userAgent) {
        const ua = userAgent.toLowerCase();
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
    validateSessionFlow(viewEvent, clickEvent, completionEvent) {
        if (!viewEvent) {
            return {
                name: 'session_flow',
                passed: false,
                score: 50,
                details: 'No view event in session',
            };
        }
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
    analyzeEventTiming(viewEvent, clickEvent, completionEvent) {
        const viewTime = viewEvent.eventTime.getTime();
        const completionTime = completionEvent?.eventTime.getTime() || Date.now();
        const totalSeconds = (completionTime - viewTime) / 1000;
        if (totalSeconds < this.THRESHOLDS.suspiciouslyFastCompletion) {
            return {
                name: 'timing_analysis',
                passed: false,
                score: 40,
                details: `Completion in ${totalSeconds}s (suspiciously fast)`,
            };
        }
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
    checkIPConsistency(originalIP, currentIP) {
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
    async checkCompletionPatterns(userId) {
        const recentCompletions = await this.prisma.adEvent.findMany({
            where: {
                userId,
                eventType: 'AD_COMPLETION',
                eventTime: { gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) },
            },
            select: { eventTime: true, adUnitId: true },
            orderBy: { eventTime: 'desc' },
        });
        const adUnitCounts = {};
        for (const completion of recentCompletions) {
            adUnitCounts[completion.adUnitId] = (adUnitCounts[completion.adUnitId] || 0) + 1;
        }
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
    async logFraudCheck(userId, score, checks, ipAddress, fingerprint) {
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
                details: { score, checks: checks.map(c => ({ ...c })) },
            },
        });
    }
    async getUserFraudProfile(userId) {
        const user = await this.prisma.user.findUnique({
            where: { id: userId },
            select: { status: true, emailVerified: true, createdAt: true },
        });
        if (!user) {
            return { riskScore: 100, riskLevel: 'CRITICAL', recentFlags: 0, accountStatus: 'NOT_FOUND' };
        }
        const recentFlags = await this.prisma.fraudEvent.count({
            where: {
                userId,
                createdAt: { gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) },
            },
        });
        let riskScore = 0;
        if (!user.emailVerified)
            riskScore += 10;
        if (user.status === 'SUSPENDED')
            riskScore += 30;
        if (user.status === 'BANNED')
            riskScore += 100;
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
};
exports.AdFraudService = AdFraudService;
exports.AdFraudService = AdFraudService = AdFraudService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], AdFraudService);
//# sourceMappingURL=ad-fraud.service.js.map