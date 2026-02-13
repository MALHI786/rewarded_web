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
var FraudService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.FraudService = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("../../common/prisma.service");
let FraudService = FraudService_1 = class FraudService {
    prisma;
    logger = new common_1.Logger(FraudService_1.name);
    OFFERS_PER_IP_PER_DAY = 5;
    OFFERS_PER_DEVICE_PER_DAY = 10;
    NEW_ACCOUNT_EARNING_LIMIT = 100;
    SUSPICIOUS_VELOCITY_THRESHOLD = 3;
    constructor(prisma) {
        this.prisma = prisma;
    }
    async checkOfferStartAllowed(userId, ipAddress, deviceFingerprint) {
        const checks = [];
        const ipCheck = await this.checkIPLimit(ipAddress);
        checks.push(ipCheck);
        if (deviceFingerprint) {
            const deviceCheck = await this.checkDeviceLimit(userId, deviceFingerprint);
            checks.push(deviceCheck);
        }
        const userCheck = await this.checkUserStatus(userId);
        checks.push(userCheck);
        const blocked = checks.some((c) => c.blocked);
        const reasons = checks
            .filter((c) => c.blocked)
            .map((c) => c.reason)
            .join('; ');
        return {
            allowed: !blocked,
            blocked,
            reason: reasons || undefined,
            requiresReview: checks.some((c) => c.requiresReview),
        };
    }
    async runPostbackFraudChecks(userId, ipAddress, offerId) {
        const checks = [];
        const velocityCheck = await this.checkVelocity(userId);
        checks.push(velocityCheck);
        const newAccountCheck = await this.checkNewAccountEarnings(userId);
        checks.push(newAccountCheck);
        if (offerId) {
            const duplicateCheck = await this.checkDuplicateOffer(userId, offerId);
            checks.push(duplicateCheck);
        }
        const suspicious = checks.filter((c) => c.blocked || c.requiresReview);
        if (suspicious.length > 0) {
            await this.logFraudEvent(userId, suspicious, ipAddress);
        }
        const blocked = checks.some((c) => c.blocked);
        const requiresReview = checks.some((c) => c.requiresReview);
        const reasons = checks
            .filter((c) => c.blocked || c.requiresReview)
            .map((c) => c.reason)
            .join('; ');
        return {
            allowed: !blocked,
            blocked,
            reason: reasons || undefined,
            requiresReview,
        };
    }
    async checkIPLimit(ipAddress) {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const completionsFromIP = await this.prisma.offerCompletion.count({
            where: {
                ipAddress,
                completedAt: { gte: today },
                status: { not: 'REJECTED' },
            },
        });
        if (completionsFromIP >= this.OFFERS_PER_IP_PER_DAY) {
            return {
                allowed: false,
                blocked: true,
                reason: `IP limit exceeded (${completionsFromIP}/${this.OFFERS_PER_IP_PER_DAY})`,
                severity: 'MEDIUM',
                requiresReview: false,
            };
        }
        return { allowed: true, blocked: false, requiresReview: false };
    }
    async checkDeviceLimit(userId, fingerprint) {
        const device = await this.prisma.device.findUnique({
            where: { userId_fingerprint: { userId, fingerprint } },
        });
        if (device?.isBlocked) {
            return {
                allowed: false,
                blocked: true,
                reason: 'Device is blocked',
                severity: 'HIGH',
                requiresReview: false,
            };
        }
        const accountsWithDevice = await this.prisma.device.count({
            where: { fingerprint },
        });
        if (accountsWithDevice > 2) {
            return {
                allowed: false,
                blocked: true,
                reason: 'Device linked to multiple accounts',
                severity: 'CRITICAL',
                requiresReview: true,
            };
        }
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        if (device && device.lastCountReset < today) {
            await this.prisma.device.update({
                where: { id: device.id },
                data: { offerCountToday: 0, lastCountReset: new Date() },
            });
        }
        if (device && device.offerCountToday >= this.OFFERS_PER_DEVICE_PER_DAY) {
            return {
                allowed: false,
                blocked: true,
                reason: 'Device limit exceeded',
                severity: 'MEDIUM',
                requiresReview: false,
            };
        }
        return { allowed: true, blocked: false, requiresReview: false };
    }
    async checkUserStatus(userId) {
        const user = await this.prisma.user.findUnique({
            where: { id: userId },
        });
        if (!user || user.status === 'BANNED') {
            return {
                allowed: false,
                blocked: true,
                reason: 'User is banned',
                severity: 'CRITICAL',
                requiresReview: false,
            };
        }
        if (user.status === 'SUSPENDED') {
            return {
                allowed: false,
                blocked: true,
                reason: 'User is suspended',
                severity: 'HIGH',
                requiresReview: false,
            };
        }
        return { allowed: true, blocked: false, requiresReview: false };
    }
    async checkVelocity(userId) {
        const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
        const recentCompletions = await this.prisma.offerCompletion.count({
            where: {
                userId,
                completedAt: { gte: oneHourAgo },
            },
        });
        if (recentCompletions >= this.SUSPICIOUS_VELOCITY_THRESHOLD) {
            return {
                allowed: true,
                blocked: false,
                reason: `High velocity: ${recentCompletions} completions in 1 hour`,
                severity: 'MEDIUM',
                requiresReview: true,
            };
        }
        return { allowed: true, blocked: false, requiresReview: false };
    }
    async checkNewAccountEarnings(userId) {
        const user = await this.prisma.user.findUnique({
            where: { id: userId },
            include: { wallet: true },
        });
        if (!user) {
            return { allowed: true, blocked: false, requiresReview: false };
        }
        const accountAge = Date.now() - user.createdAt.getTime();
        const isNewAccount = accountAge < 24 * 60 * 60 * 1000;
        if (isNewAccount &&
            user.wallet &&
            parseFloat(user.wallet.lifetimeEarned.toString()) > this.NEW_ACCOUNT_EARNING_LIMIT) {
            return {
                allowed: true,
                blocked: false,
                reason: 'New account with high earnings',
                severity: 'MEDIUM',
                requiresReview: true,
            };
        }
        return { allowed: true, blocked: false, requiresReview: false };
    }
    async checkDuplicateOffer(userId, offerId) {
        const existingCompletion = await this.prisma.offerCompletion.findFirst({
            where: {
                userId,
                offerId,
                status: { not: 'REJECTED' },
            },
        });
        if (existingCompletion) {
            return {
                allowed: false,
                blocked: true,
                reason: 'Offer already completed by this user',
                severity: 'LOW',
                requiresReview: false,
            };
        }
        return { allowed: true, blocked: false, requiresReview: false };
    }
    async trackDevice(userId, fingerprint, ipAddress, userAgent) {
        const existing = await this.prisma.device.findUnique({
            where: { userId_fingerprint: { userId, fingerprint } },
        });
        if (existing) {
            await this.prisma.device.update({
                where: { id: existing.id },
                data: {
                    ipAddress,
                    userAgent,
                    lastActivity: new Date(),
                    offerCountToday: { increment: 1 },
                },
            });
        }
        else {
            await this.prisma.device.create({
                data: {
                    userId,
                    fingerprint,
                    ipAddress,
                    userAgent,
                    offerCountToday: 1,
                },
            });
        }
    }
    async logFraudEvent(userId, checks, ipAddress) {
        const highestSeverity = this.getHighestSeverity(checks);
        await this.prisma.fraudEvent.create({
            data: {
                userId,
                eventType: 'postback_fraud_check',
                severity: highestSeverity,
                ipAddress,
                details: checks,
                actionTaken: checks.some((c) => c.blocked) ? 'BLOCKED' : 'FLAGGED',
            },
        });
    }
    getHighestSeverity(checks) {
        const severities = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];
        let highest = 'LOW';
        for (const check of checks) {
            if (check.severity) {
                const index = severities.indexOf(check.severity);
                if (index > severities.indexOf(highest)) {
                    highest = check.severity;
                }
            }
        }
        return highest;
    }
};
exports.FraudService = FraudService;
exports.FraudService = FraudService = FraudService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], FraudService);
//# sourceMappingURL=fraud.service.js.map