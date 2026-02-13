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
var AdEventService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.AdEventService = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("../../../common/prisma.service");
const uuid_1 = require("uuid");
const types_1 = require("../types");
const rate_limiting_service_1 = require("./rate-limiting.service");
const ad_fraud_service_1 = require("./ad-fraud.service");
let AdEventService = AdEventService_1 = class AdEventService {
    prisma;
    rateLimiting;
    fraudService;
    logger = new common_1.Logger(AdEventService_1.name);
    MIN_VIEW_DURATION_SECONDS = 3;
    MIN_CLICK_DELAY_SECONDS = 1;
    MIN_COMPLETION_DELAY_SECONDS = 5;
    constructor(prisma, rateLimiting, fraudService) {
        this.prisma = prisma;
        this.rateLimiting = rateLimiting;
        this.fraudService = fraudService;
    }
    async recordView(input) {
        const { userId, adUnitId, ipAddress, deviceFingerprint, userAgent } = input;
        const adUnit = await this.prisma.adUnit.findUnique({
            where: { id: adUnitId },
            include: { network: true },
        });
        if (!adUnit || !adUnit.isActive) {
            throw new common_1.NotFoundException('Ad unit not found or inactive');
        }
        const rateLimitCheck = await this.rateLimiting.checkLimit({
            userId,
            ipAddress,
            deviceFingerprint,
            action: 'ad_view',
        });
        if (!rateLimitCheck.allowed) {
            throw new common_1.BadRequestException(`Rate limit exceeded. Try again ${rateLimitCheck.resetAt}`);
        }
        const sessionId = (0, uuid_1.v4)();
        await this.prisma.adEvent.create({
            data: {
                userId,
                adUnitId,
                networkId: adUnit.networkId,
                eventType: 'AD_VIEW',
                sessionId,
                ipAddress,
                deviceFingerprint,
                userAgent,
                isValid: true,
                serverVerified: true,
                validatedAt: new Date(),
            },
        });
        this.logger.log(`AD_VIEW recorded: user=${userId}, adUnit=${adUnitId}, session=${sessionId}`);
        return { sessionId, success: true };
    }
    async recordClick(input) {
        const { userId, adUnitId, sessionId, ipAddress, deviceFingerprint, userAgent, viewDuration } = input;
        const viewEvent = await this.prisma.adEvent.findFirst({
            where: {
                sessionId,
                userId,
                adUnitId,
                eventType: 'AD_VIEW',
            },
        });
        if (!viewEvent) {
            await this.fraudService.logSuspiciousActivity({
                userId,
                eventType: 'CLICK_WITHOUT_VIEW',
                severity: 'HIGH',
                details: { sessionId, adUnitId, ipAddress },
            });
            return {
                isValid: false,
                reason: 'No view event found for this session',
                fraudScore: 80,
                requiresManualReview: true,
                checks: [{ name: 'view_exists', passed: false, details: 'Click without prior view' }],
            };
        }
        const timeSinceView = viewDuration ||
            Math.floor((Date.now() - viewEvent.eventTime.getTime()) / 1000);
        const checks = [];
        let fraudScore = 0;
        if (timeSinceView < this.MIN_VIEW_DURATION_SECONDS) {
            fraudScore += 30;
            checks.push({
                name: 'view_duration',
                passed: false,
                details: `View duration ${timeSinceView}s < minimum ${this.MIN_VIEW_DURATION_SECONDS}s`,
            });
        }
        else {
            checks.push({ name: 'view_duration', passed: true });
        }
        const rateLimitCheck = await this.rateLimiting.checkLimit({
            userId,
            ipAddress,
            deviceFingerprint,
            action: 'ad_click',
        });
        if (!rateLimitCheck.allowed) {
            fraudScore += 40;
            checks.push({
                name: 'rate_limit',
                passed: false,
                details: 'Click rate limit exceeded',
            });
        }
        else {
            checks.push({ name: 'rate_limit', passed: true });
        }
        const isValid = fraudScore < 50;
        await this.prisma.adEvent.create({
            data: {
                userId,
                adUnitId,
                networkId: viewEvent.networkId,
                eventType: 'AD_CLICK',
                sessionId,
                viewDuration: timeSinceView,
                ipAddress,
                deviceFingerprint,
                userAgent,
                isValid,
                serverVerified: true,
                validatedAt: new Date(),
                validationReason: isValid ? null : checks.filter(c => !c.passed).map(c => c.details).join('; '),
            },
        });
        this.logger.log(`AD_CLICK recorded: session=${sessionId}, valid=${isValid}, fraudScore=${fraudScore}`);
        return {
            isValid,
            reason: isValid ? undefined : 'Failed validation checks',
            fraudScore,
            requiresManualReview: fraudScore >= 30 && fraudScore < 50,
            checks,
        };
    }
    async recordCompletion(input) {
        const { userId, adUnitId, sessionId, ipAddress, deviceFingerprint, userAgent } = input;
        const adUnit = await this.prisma.adUnit.findUnique({
            where: { id: adUnitId },
            include: { network: true },
        });
        if (!adUnit) {
            throw new common_1.NotFoundException('Ad unit not found');
        }
        const sessionEvents = await this.prisma.adEvent.findMany({
            where: { sessionId, userId, adUnitId },
            orderBy: { eventTime: 'asc' },
        });
        const viewEvent = sessionEvents.find(e => e.eventType === 'AD_VIEW');
        const clickEvent = sessionEvents.find(e => e.eventType === 'AD_CLICK');
        const checks = [];
        let fraudScore = 0;
        if (adUnit.requiresView && !viewEvent) {
            fraudScore += 40;
            checks.push({ name: 'view_required', passed: false, details: 'No view recorded' });
        }
        else {
            checks.push({ name: 'view_required', passed: true });
        }
        if (adUnit.requiresClick && !clickEvent) {
            fraudScore += 30;
            checks.push({ name: 'click_required', passed: false, details: 'No click recorded' });
        }
        else {
            checks.push({ name: 'click_required', passed: true });
        }
        if (viewEvent) {
            const totalDuration = Math.floor((Date.now() - viewEvent.eventTime.getTime()) / 1000);
            if (totalDuration < adUnit.minViewDuration) {
                fraudScore += 25;
                checks.push({
                    name: 'min_duration',
                    passed: false,
                    details: `Duration ${totalDuration}s < required ${adUnit.minViewDuration}s`,
                });
            }
            else {
                checks.push({ name: 'min_duration', passed: true });
            }
        }
        const rateLimitCheck = await this.rateLimiting.checkLimit({
            userId,
            ipAddress,
            deviceFingerprint,
            action: 'ad_completion',
        });
        if (!rateLimitCheck.allowed) {
            fraudScore += 50;
            checks.push({ name: 'rate_limit', passed: false, details: 'Completion rate limit exceeded' });
        }
        else {
            checks.push({ name: 'rate_limit', passed: true });
        }
        const existingCompletion = await this.prisma.adEvent.findFirst({
            where: {
                sessionId,
                eventType: 'AD_COMPLETION',
            },
        });
        if (existingCompletion) {
            fraudScore += 100;
            checks.push({ name: 'duplicate', passed: false, details: 'Session already completed' });
        }
        else {
            checks.push({ name: 'duplicate', passed: true });
        }
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const todayCompletions = await this.prisma.adEvent.count({
            where: {
                userId,
                adUnitId,
                eventType: 'AD_COMPLETION',
                isValid: true,
                eventTime: { gte: today },
            },
        });
        if (adUnit.dailyLimit && todayCompletions >= adUnit.dailyLimit) {
            fraudScore += 30;
            checks.push({ name: 'daily_limit', passed: false, details: `Daily limit ${adUnit.dailyLimit} reached` });
        }
        else {
            checks.push({ name: 'daily_limit', passed: true });
        }
        const isValid = fraudScore < 50;
        const requiresReview = fraudScore >= 30 && fraudScore < 50;
        const completionEvent = await this.prisma.adEvent.create({
            data: {
                userId,
                adUnitId,
                networkId: adUnit.networkId,
                eventType: 'AD_COMPLETION',
                sessionId,
                clickToComplete: clickEvent
                    ? Math.floor((Date.now() - clickEvent.eventTime.getTime()) / 1000)
                    : null,
                ipAddress,
                deviceFingerprint,
                userAgent,
                isValid,
                serverVerified: true,
                validatedAt: new Date(),
                validationReason: isValid ? null : checks.filter(c => !c.passed).map(c => c.details).join('; '),
            },
        });
        let rewardClaimId;
        let pendingAmount;
        if (isValid || requiresReview) {
            const rewardClaim = await this.prisma.rewardClaim.create({
                data: {
                    userId,
                    adUnitId,
                    networkId: adUnit.networkId,
                    adEventId: completionEvent.id,
                    sessionId,
                    grossAmount: adUnit.payoutAmount,
                    platformCut: adUnit.platformPayout,
                    userAmount: adUnit.userPayout,
                    status: requiresReview ? 'PENDING' : 'VALIDATING',
                    pendingAt: new Date(),
                    validatingAt: requiresReview ? null : new Date(),
                    fraudCheckResults: { fraudScore, checks: checks.map(c => ({ ...c })) },
                },
            });
            rewardClaimId = rewardClaim.id;
            pendingAmount = parseFloat(adUnit.userPayout.toString());
        }
        this.logger.log(`AD_COMPLETION recorded: session=${sessionId}, valid=${isValid}, ` +
            `fraudScore=${fraudScore}, rewardClaimId=${rewardClaimId}`);
        return {
            isValid,
            rewardClaimId,
            pendingAmount,
            fraudScore,
            reason: isValid ? undefined : checks.filter(c => !c.passed).map(c => c.details).join('; '),
        };
    }
    async getAvailableAdUnits(userId, category, type) {
        const where = { isActive: true };
        if (category)
            where.category = category;
        if (type)
            where.type = type;
        const adUnits = await this.prisma.adUnit.findMany({
            where,
            include: { network: true },
            orderBy: { userPayout: 'desc' },
            take: 50,
        });
        return adUnits.map(adUnit => {
            const sessionId = (0, uuid_1.v4)();
            return {
                adUnit: {
                    id: adUnit.id,
                    title: adUnit.title,
                    description: adUnit.description,
                    iconUrl: adUnit.iconUrl,
                    instructions: adUnit.instructions,
                    type: adUnit.type,
                    youWillEarn: parseFloat(adUnit.userPayout.toString()),
                    minViewDuration: adUnit.minViewDuration,
                },
                disclaimer: adUnit.disclaimer ||
                    'This is a sponsored offer. Complete the required action to earn credits. ' +
                        'Only participate if you are genuinely interested.',
                sponsorLabel: 'Sponsored',
                sessionId,
                trackingUrl: `${adUnit.targetUrl}?subId=${userId}&sessionId=${sessionId}&adUnitId=${adUnit.externalId}`,
                policyReminder: 'Do not click if you are not interested. Fraudulent activity will result in account suspension.',
            };
        });
    }
    async startAdSession(userId, adUnitId, ipAddress, deviceFingerprint, userAgent) {
        const adUnit = await this.prisma.adUnit.findUnique({
            where: { id: adUnitId },
            include: { network: true },
        });
        if (!adUnit || !adUnit.isActive) {
            throw new common_1.NotFoundException('Ad unit not found or inactive');
        }
        const fraudCheck = await this.fraudService.preSessionCheck({
            userId,
            ipAddress,
            deviceFingerprint,
            userAgent,
            adUnitId,
        });
        if (!fraudCheck.allowed) {
            throw new common_1.BadRequestException(fraudCheck.reason || 'Unable to start offer at this time');
        }
        const { sessionId } = await this.recordView({
            userId,
            adUnitId,
            sessionId: (0, uuid_1.v4)(),
            eventType: types_1.AdEventType.AD_VIEW,
            ipAddress,
            deviceFingerprint,
            userAgent,
        });
        const trackingUrl = `${adUnit.targetUrl}?subId=${userId}&sessionId=${sessionId}&adUnitId=${adUnit.externalId}`;
        return {
            adUnit: {
                id: adUnit.id,
                title: adUnit.title,
                description: adUnit.description,
                iconUrl: adUnit.iconUrl,
                instructions: adUnit.instructions,
                type: adUnit.type,
                youWillEarn: parseFloat(adUnit.userPayout.toString()),
                minViewDuration: adUnit.minViewDuration,
            },
            disclaimer: adUnit.disclaimer ||
                'This is a sponsored offer. Complete the required action to earn credits.',
            sponsorLabel: 'Sponsored',
            sessionId,
            trackingUrl,
            policyReminder: 'Only complete if genuinely interested. Fraudulent activity will result in account suspension.',
        };
    }
};
exports.AdEventService = AdEventService;
exports.AdEventService = AdEventService = AdEventService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        rate_limiting_service_1.RateLimitingService,
        ad_fraud_service_1.AdFraudService])
], AdEventService);
//# sourceMappingURL=ad-event.service.js.map