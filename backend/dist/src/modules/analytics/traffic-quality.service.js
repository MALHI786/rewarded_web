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
var TrafficQualityService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.TrafficQualityService = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("../../common/prisma.service");
let TrafficQualityService = TrafficQualityService_1 = class TrafficQualityService {
    prisma;
    logger = new common_1.Logger(TrafficQualityService_1.name);
    QUALITY_THRESHOLDS = {
        BLOCK: 20,
        REVIEW: 40,
        WARNING: 60,
        HEALTHY: 80,
    };
    constructor(prisma) {
        this.prisma = prisma;
    }
    async evaluateTrafficQuality(input) {
        let score = 100;
        const flags = [];
        const recommendations = [];
        const uaResult = this.analyzeUserAgent(input.userAgent);
        score -= uaResult.deduction;
        flags.push(...uaResult.flags);
        if (input.ipAddress) {
            const ipResult = await this.analyzeIPBehavior(input.ipAddress);
            score -= ipResult.deduction;
            flags.push(...ipResult.flags);
        }
        if (input.deviceFingerprint) {
            const deviceResult = await this.analyzeDeviceBehavior(input.deviceFingerprint);
            score -= deviceResult.deduction;
            flags.push(...deviceResult.flags);
        }
        if (input.sessionId) {
            const sessionResult = await this.analyzeSessionBehavior(input.sessionId);
            score -= sessionResult.deduction;
            flags.push(...sessionResult.flags);
        }
        if (input.userId) {
            const userResult = await this.analyzeUserHistory(input.userId);
            score -= userResult.deduction;
            flags.push(...userResult.flags);
        }
        score = Math.max(0, Math.min(100, score));
        let riskLevel = 'low';
        if (score < this.QUALITY_THRESHOLDS.BLOCK)
            riskLevel = 'critical';
        else if (score < this.QUALITY_THRESHOLDS.REVIEW)
            riskLevel = 'high';
        else if (score < this.QUALITY_THRESHOLDS.WARNING)
            riskLevel = 'medium';
        const allowed = score >= this.QUALITY_THRESHOLDS.BLOCK;
        if (riskLevel === 'critical' || riskLevel === 'high') {
            recommendations.push('Consider blocking this traffic source');
        }
        if (flags.includes('vpn_detected') || flags.includes('proxy_detected')) {
            recommendations.push('VPN/Proxy users should not earn rewards');
        }
        if (flags.includes('rapid_session_switches')) {
            recommendations.push('Possible click farm - investigate IP range');
        }
        await this.updateStoredQualityScore(input, score, flags);
        return { overallScore: score, allowed, riskLevel, flags, recommendations };
    }
    analyzeUserAgent(userAgent) {
        const flags = [];
        let deduction = 0;
        if (!userAgent) {
            return { deduction: 30, flags: ['missing_user_agent'] };
        }
        if (/HeadlessChrome|PhantomJS|Puppeteer/i.test(userAgent)) {
            flags.push('headless_browser');
            deduction += 50;
        }
        if (/Selenium|WebDriver|Playwright/i.test(userAgent)) {
            flags.push('automation_tool');
            deduction += 60;
        }
        if (/bot|crawler|spider|scraper/i.test(userAgent)) {
            flags.push('known_bot');
            deduction += 80;
        }
        if (/axios|requests|curl|wget|fetch/i.test(userAgent)) {
            flags.push('http_library');
            deduction += 70;
        }
        const chromeMatch = userAgent.match(/Chrome\/(\d+)/);
        if (chromeMatch && parseInt(chromeMatch[1]) < 90) {
            flags.push('outdated_browser');
            deduction += 15;
        }
        if (/Windows/.test(userAgent) && /Android/.test(userAgent)) {
            flags.push('inconsistent_ua');
            deduction += 25;
        }
        return { deduction, flags };
    }
    async analyzeIPBehavior(ipAddress) {
        const flags = [];
        let deduction = 0;
        const ipScore = await this.prisma.trafficQualityScore.findUnique({
            where: { identifier_identifierType: { identifier: ipAddress, identifierType: 'ip' } },
        });
        if (ipScore) {
            if (ipScore.totalPageViews > 500) {
                flags.push('high_volume_ip');
                deduction += 20;
            }
            if (ipScore.totalAdViews > 10) {
                const completionRate = ipScore.totalCompletions / ipScore.totalAdViews;
                if (completionRate > 0.8) {
                    flags.push('suspiciously_high_conversion');
                    deduction += 30;
                }
                else if (completionRate < 0.01) {
                    flags.push('very_low_conversion');
                    deduction += 10;
                }
            }
            if (ipScore.highRiskPatterns.length > 0) {
                flags.push(...ipScore.highRiskPatterns);
                deduction += ipScore.highRiskPatterns.length * 10;
            }
        }
        const usersFromIP = await this.prisma.device.groupBy({
            by: ['userId'],
            where: { ipAddress },
        });
        if (usersFromIP.length > 3) {
            flags.push('multi_account_ip');
            deduction += 25;
        }
        const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
        const recentViews = await this.prisma.pageView.count({
            where: { ipAddress, viewedAt: { gte: oneHourAgo } },
        });
        if (recentViews > 100) {
            flags.push('extreme_velocity');
            deduction += 40;
        }
        else if (recentViews > 50) {
            flags.push('high_velocity');
            deduction += 15;
        }
        return { deduction: Math.min(deduction, 80), flags };
    }
    async analyzeDeviceBehavior(fingerprint) {
        const flags = [];
        let deduction = 0;
        const usersWithFingerprint = await this.prisma.device.count({
            where: { fingerprint },
        });
        if (usersWithFingerprint > 5) {
            flags.push('shared_device_many_users');
            deduction += 35;
        }
        else if (usersWithFingerprint > 2) {
            flags.push('shared_device');
            deduction += 15;
        }
        const blockedDevice = await this.prisma.device.findFirst({
            where: { fingerprint, isBlocked: true },
        });
        if (blockedDevice) {
            flags.push('blocked_device');
            deduction += 80;
        }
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
    async analyzeSessionBehavior(sessionId) {
        const flags = [];
        let deduction = 0;
        const sessionViews = await this.prisma.pageView.findMany({
            where: { sessionId },
            orderBy: { viewedAt: 'asc' },
        });
        if (sessionViews.length === 0) {
            return { deduction: 0, flags: [] };
        }
        for (let i = 1; i < sessionViews.length; i++) {
            const timeDiff = sessionViews[i].viewedAt.getTime() - sessionViews[i - 1].viewedAt.getTime();
            if (timeDiff < 500) {
                flags.push('inhuman_speed');
                deduction += 30;
                break;
            }
        }
        const noEngagement = sessionViews.every((v) => (v.timeOnPage === null || v.timeOnPage === 0) &&
            (v.scrollDepth === null || v.scrollDepth === 0));
        if (noEngagement && sessionViews.length > 3) {
            flags.push('zero_engagement');
            deduction += 20;
        }
        const firstView = sessionViews[0];
        if (firstView.pageType === 'offer' && sessionViews.length === 1) {
            flags.push('direct_to_offer');
            deduction += 10;
        }
        return { deduction, flags };
    }
    async analyzeUserHistory(userId) {
        const flags = [];
        let deduction = 0;
        const user = await this.prisma.user.findUnique({
            where: { id: userId },
            include: { wallet: true },
        });
        if (!user) {
            return { deduction: 30, flags: ['user_not_found'] };
        }
        const accountAgeHours = (Date.now() - user.createdAt.getTime()) / (1000 * 60 * 60);
        if (accountAgeHours < 1) {
            flags.push('very_new_account');
            deduction += 20;
        }
        else if (accountAgeHours < 24) {
            flags.push('new_account');
            deduction += 10;
        }
        if (!user.emailVerified) {
            flags.push('unverified_email');
            deduction += 15;
        }
        const fraudEvents = await this.prisma.fraudEvent.count({
            where: { userId, severity: { in: ['HIGH', 'CRITICAL'] } },
        });
        if (fraudEvents > 0) {
            flags.push('previous_fraud_flags');
            deduction += fraudEvents * 15;
        }
        if (user.status === 'SUSPENDED') {
            flags.push('suspended_user');
            deduction += 50;
        }
        else if (user.status === 'BANNED') {
            flags.push('banned_user');
            deduction += 100;
        }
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
    async updateStoredQualityScore(input, currentScore, flags) {
        const identifiers = [];
        if (input.userId)
            identifiers.push({ identifier: input.userId, type: 'user' });
        if (input.ipAddress)
            identifiers.push({ identifier: input.ipAddress, type: 'ip' });
        if (input.deviceFingerprint)
            identifiers.push({ identifier: input.deviceFingerprint, type: 'device' });
        for (const { identifier, type } of identifiers) {
            await this.prisma.trafficQualityScore.upsert({
                where: {
                    identifier_identifierType: { identifier, identifierType: type },
                },
                update: {
                    overallScore: {
                        set: Math.round(currentScore),
                    },
                    highRiskPatterns: flags.filter((f) => ['headless_browser', 'automation_tool', 'multi_account_ip', 'blocked_device'].includes(f)),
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
    async getSuspiciousPatterns(limit = 50) {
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
    async blockIdentifier(identifier, type, reason, adminId) {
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
        if (type === 'device') {
            await this.prisma.device.updateMany({
                where: { fingerprint: identifier },
                data: { isBlocked: true },
            });
        }
        if (type === 'user') {
            await this.prisma.user.update({
                where: { id: identifier },
                data: { status: 'BANNED' },
            });
        }
        await this.prisma.fraudEvent.create({
            data: {
                userId: type === 'user' ? identifier : null,
                eventType: 'admin_block',
                severity: 'HIGH',
                ipAddress: type === 'ip' ? identifier : null,
                fingerprint: type === 'device' ? identifier : null,
                details: { reason, blockedBy: adminId },
                actionTaken: `Blocked ${type}: ${identifier}`,
            },
        });
        this.logger.warn(`Admin ${adminId} blocked ${type}: ${identifier}. Reason: ${reason}`);
    }
};
exports.TrafficQualityService = TrafficQualityService;
exports.TrafficQualityService = TrafficQualityService = TrafficQualityService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], TrafficQualityService);
//# sourceMappingURL=traffic-quality.service.js.map