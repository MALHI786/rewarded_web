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
var ComplianceGuardsService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.ComplianceGuardsService = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("../../common/prisma.service");
const config_1 = require("@nestjs/config");
let ComplianceGuardsService = ComplianceGuardsService_1 = class ComplianceGuardsService {
    prisma;
    configService;
    logger = new common_1.Logger(ComplianceGuardsService_1.name);
    REWARD_DELAYS = {
        AD_VIEW: {
            minDelayMinutes: 15,
            maxDelayMinutes: 60,
            description: 'Ad views are verified before crediting',
        },
        OFFER_COMPLETION: {
            minDelayMinutes: 60,
            maxDelayMinutes: 1440,
            description: 'Offer completions require network verification',
        },
        REFERRAL: {
            minDelayMinutes: 1440,
            maxDelayMinutes: 4320,
            description: 'Referral bonuses are verified before crediting',
        },
        SURVEY: {
            minDelayMinutes: 30,
            maxDelayMinutes: 120,
            description: 'Survey responses are validated before reward',
        },
    };
    MAX_ACCOUNTS_PER_DEVICE = 1;
    MAX_ACCOUNTS_PER_IP_PER_DAY = 2;
    constructor(prisma, configService) {
        this.prisma = prisma;
        this.configService = configService;
    }
    getRewardDelay(rewardType) {
        return this.REWARD_DELAYS[rewardType] || this.REWARD_DELAYS['AD_VIEW'];
    }
    calculateCreditTime(rewardType) {
        const config = this.getRewardDelay(rewardType);
        const delayMinutes = config.minDelayMinutes +
            Math.random() * (config.maxDelayMinutes - config.minDelayMinutes);
        return new Date(Date.now() + delayMinutes * 60 * 1000);
    }
    canCreditReward(createdAt, rewardType) {
        const config = this.getRewardDelay(rewardType);
        const minCreditTime = new Date(createdAt.getTime() + config.minDelayMinutes * 60 * 1000);
        return new Date() >= minCreditTime;
    }
    async checkSelfReferral(referrerId, newUserId, ipAddress, deviceFingerprint) {
        const violations = [];
        if (referrerId === newUserId) {
            violations.push('SAME_USER_ID');
        }
        if (ipAddress) {
            const referrerDevices = await this.prisma.device.findMany({
                where: { userId: referrerId },
            });
            const sharedIP = referrerDevices.some(d => d.ipAddress === ipAddress);
            if (sharedIP) {
                violations.push('SHARED_IP_ADDRESS');
            }
        }
        if (deviceFingerprint) {
            const referrerDevice = await this.prisma.device.findFirst({
                where: {
                    userId: referrerId,
                    fingerprint: deviceFingerprint,
                },
            });
            if (referrerDevice) {
                violations.push('SHARED_DEVICE_FINGERPRINT');
            }
        }
        const [referrer, newUser] = await Promise.all([
            this.prisma.user.findUnique({ where: { id: referrerId } }),
            this.prisma.user.findUnique({ where: { id: newUserId } }),
        ]);
        if (referrer && newUser) {
            const referrerEmailBase = this.getEmailBase(referrer.email);
            const newUserEmailBase = this.getEmailBase(newUser.email);
            if (referrerEmailBase === newUserEmailBase) {
                violations.push('SAME_EMAIL_BASE');
            }
        }
        const passed = violations.length === 0;
        if (!passed) {
            this.logger.warn(`Self-referral blocked: ${referrerId} -> ${newUserId}: ${violations.join(', ')}`);
            await this.prisma.fraudEvent.create({
                data: {
                    userId: referrerId,
                    eventType: 'self_referral_attempt',
                    severity: violations.length >= 2 ? 'HIGH' : 'MEDIUM',
                    ipAddress,
                    fingerprint: deviceFingerprint,
                    details: { newUserId, violations },
                    actionTaken: 'BLOCKED',
                },
            });
        }
        return {
            passed,
            reason: passed ? undefined : 'Suspected self-referral',
            violations,
            requiresReview: violations.length >= 2,
        };
    }
    getEmailBase(email) {
        const [localPart, domain] = email.toLowerCase().split('@');
        const baseLocal = localPart.split('+')[0];
        if (domain === 'gmail.com' || domain === 'googlemail.com') {
            return baseLocal.replace(/\./g, '') + '@' + domain;
        }
        return baseLocal + '@' + domain;
    }
    async checkMultiAccount(userId, ipAddress, deviceFingerprint) {
        const violations = [];
        if (deviceFingerprint) {
            const accountsWithDevice = await this.prisma.device.count({
                where: {
                    fingerprint: deviceFingerprint,
                    userId: { not: userId },
                },
            });
            if (accountsWithDevice >= this.MAX_ACCOUNTS_PER_DEVICE) {
                violations.push(`DEVICE_ACCOUNT_LIMIT_${accountsWithDevice + 1}`);
            }
        }
        if (ipAddress) {
            const today = new Date();
            today.setHours(0, 0, 0, 0);
            const usersFromIP = await this.prisma.device.findMany({
                where: {
                    ipAddress,
                    createdAt: { gte: today },
                },
                select: { userId: true },
                distinct: ['userId'],
            });
            const uniqueUsersFromIP = new Set(usersFromIP.map(d => d.userId));
            uniqueUsersFromIP.delete(userId);
            if (uniqueUsersFromIP.size >= this.MAX_ACCOUNTS_PER_IP_PER_DAY) {
                violations.push(`IP_DAILY_ACCOUNT_LIMIT_${uniqueUsersFromIP.size + 1}`);
            }
        }
        const passed = violations.length === 0;
        if (!passed) {
            this.logger.warn(`Multi-account detected for user ${userId}: ${violations.join(', ')}`);
            await this.prisma.fraudEvent.create({
                data: {
                    userId,
                    eventType: 'multi_account_detected',
                    severity: 'HIGH',
                    ipAddress,
                    fingerprint: deviceFingerprint,
                    details: { violations },
                    actionTaken: 'FLAGGED',
                },
            });
        }
        return {
            passed,
            reason: passed ? undefined : 'Multiple accounts detected from same device/IP',
            violations,
            requiresReview: true,
        };
    }
    async blockMultiAccountUser(userId, deviceFingerprint, adminId) {
        await this.prisma.device.updateMany({
            where: { fingerprint: deviceFingerprint },
            data: { isBlocked: true },
        });
        await this.prisma.user.update({
            where: { id: userId },
            data: { status: 'SUSPENDED' },
        });
        await this.prisma.fraudEvent.create({
            data: {
                userId,
                eventType: 'multi_account_blocked',
                severity: 'CRITICAL',
                fingerprint: deviceFingerprint,
                details: { blockedBy: adminId || 'SYSTEM' },
                actionTaken: 'USER_SUSPENDED',
            },
        });
        this.logger.warn(`User ${userId} blocked for multi-account violation`);
    }
    async runRewardComplianceChecks(userId, rewardType, ipAddress, deviceFingerprint) {
        const allViolations = [];
        let requiresReview = false;
        const multiAccountCheck = await this.checkMultiAccount(userId, ipAddress, deviceFingerprint);
        if (!multiAccountCheck.passed) {
            allViolations.push(...multiAccountCheck.violations);
            requiresReview = requiresReview || multiAccountCheck.requiresReview;
        }
        const user = await this.prisma.user.findUnique({
            where: { id: userId },
        });
        if (!user) {
            allViolations.push('USER_NOT_FOUND');
        }
        else if (user.status !== 'ACTIVE') {
            allViolations.push('USER_NOT_ACTIVE');
        }
        else if (!user.emailVerified) {
            allViolations.push('EMAIL_NOT_VERIFIED');
        }
        if (deviceFingerprint) {
            const device = await this.prisma.device.findFirst({
                where: {
                    fingerprint: deviceFingerprint,
                    isBlocked: true,
                },
            });
            if (device) {
                allViolations.push('DEVICE_BLOCKED');
            }
        }
        return {
            passed: allViolations.length === 0,
            reason: allViolations.length > 0 ? allViolations.join(', ') : undefined,
            violations: allViolations,
            requiresReview,
        };
    }
};
exports.ComplianceGuardsService = ComplianceGuardsService;
exports.ComplianceGuardsService = ComplianceGuardsService = ComplianceGuardsService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        config_1.ConfigService])
], ComplianceGuardsService);
//# sourceMappingURL=compliance-guards.service.js.map