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
var RateLimitingService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.RateLimitingService = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("../../../common/prisma.service");
let RateLimitingService = RateLimitingService_1 = class RateLimitingService {
    prisma;
    logger = new common_1.Logger(RateLimitingService_1.name);
    DEFAULT_LIMITS = {
        maxViewsPerHour: 30,
        maxClicksPerHour: 15,
        maxRewardsPerDay: 20,
        maxViewsPerIPPerHour: 50,
        maxClicksPerIPPerHour: 25,
        maxViewsPerDevicePerHour: 30,
        maxRewardsPerDevicePerDay: 15,
    };
    constructor(prisma) {
        this.prisma = prisma;
    }
    async checkLimit(input) {
        const { userId, ipAddress, deviceFingerprint, action } = input;
        const now = new Date();
        const checks = [];
        if (userId) {
            const userResult = await this.checkIdentifierLimit(userId, 'user', action, this.getLimitForAction(action, 'user'), this.getWindowForAction(action));
            checks.push({ type: 'user', result: userResult });
        }
        if (ipAddress) {
            const ipResult = await this.checkIdentifierLimit(ipAddress, 'ip', action, this.getLimitForAction(action, 'ip'), this.getWindowForAction(action));
            checks.push({ type: 'ip', result: ipResult });
        }
        if (deviceFingerprint) {
            const deviceResult = await this.checkIdentifierLimit(deviceFingerprint, 'device', action, this.getLimitForAction(action, 'device'), this.getWindowForAction(action));
            checks.push({ type: 'device', result: deviceResult });
        }
        const failedCheck = checks.find(c => !c.result.allowed);
        if (failedCheck) {
            return {
                ...failedCheck.result,
                limitType: failedCheck.type,
            };
        }
        const minRemaining = Math.min(...checks.map(c => c.result.remaining));
        const earliestReset = new Date(Math.min(...checks.map(c => c.result.resetAt.getTime())));
        return {
            allowed: true,
            remaining: minRemaining,
            resetAt: earliestReset,
        };
    }
    async incrementCounter(input) {
        const { userId, ipAddress, deviceFingerprint, action } = input;
        const now = new Date();
        const promises = [];
        if (userId) {
            promises.push(this.incrementIdentifierCounter(userId, 'user', action, this.getWindowForAction(action)));
        }
        if (ipAddress) {
            promises.push(this.incrementIdentifierCounter(ipAddress, 'ip', action, this.getWindowForAction(action)));
        }
        if (deviceFingerprint) {
            promises.push(this.incrementIdentifierCounter(deviceFingerprint, 'device', action, this.getWindowForAction(action)));
        }
        await Promise.all(promises);
    }
    async checkIdentifierLimit(identifier, identifierType, action, limit, windowMinutes) {
        const now = new Date();
        const windowStart = new Date(now.getTime() - windowMinutes * 60 * 1000);
        const windowEnd = new Date(now.getTime() + windowMinutes * 60 * 1000);
        const entry = await this.prisma.rateLimitEntry.findFirst({
            where: {
                identifier,
                identifierType,
                action,
                windowStart: { lte: now },
                windowEnd: { gte: now },
            },
        });
        const currentCount = entry?.count || 0;
        const remaining = Math.max(0, limit - currentCount);
        return {
            allowed: currentCount < limit,
            remaining,
            resetAt: entry?.windowEnd || windowEnd,
        };
    }
    async incrementIdentifierCounter(identifier, identifierType, action, windowMinutes) {
        const now = new Date();
        const windowStart = new Date(Math.floor(now.getTime() / (windowMinutes * 60 * 1000)) * (windowMinutes * 60 * 1000));
        const windowEnd = new Date(windowStart.getTime() + windowMinutes * 60 * 1000);
        try {
            await this.prisma.rateLimitEntry.upsert({
                where: {
                    identifier_identifierType_action_windowStart: {
                        identifier,
                        identifierType,
                        action,
                        windowStart,
                    },
                },
                create: {
                    identifier,
                    identifierType,
                    action,
                    count: 1,
                    windowStart,
                    windowEnd,
                },
                update: {
                    count: { increment: 1 },
                },
            });
        }
        catch (error) {
            this.logger.warn(`Rate limit increment failed: ${error.message}`);
        }
    }
    getLimitForAction(action, type) {
        const limits = this.DEFAULT_LIMITS;
        switch (action) {
            case 'ad_view':
                return type === 'ip' ? limits.maxViewsPerIPPerHour : limits.maxViewsPerHour;
            case 'ad_click':
                return type === 'ip' ? limits.maxClicksPerIPPerHour : limits.maxClicksPerHour;
            case 'ad_completion':
                return type === 'device' ? limits.maxRewardsPerDevicePerDay : limits.maxRewardsPerDay;
            default:
                return 100;
        }
    }
    getWindowForAction(action) {
        switch (action) {
            case 'ad_view':
            case 'ad_click':
                return 60;
            case 'ad_completion':
                return 1440;
            default:
                return 60;
        }
    }
    async cleanupOldEntries() {
        const cutoff = new Date(Date.now() - 48 * 60 * 60 * 1000);
        const result = await this.prisma.rateLimitEntry.deleteMany({
            where: { windowEnd: { lt: cutoff } },
        });
        this.logger.log(`Cleaned up ${result.count} old rate limit entries`);
        return result.count;
    }
    async getUserRateLimitStatus(userId) {
        const viewResult = await this.checkLimit({ userId, action: 'ad_view' });
        const clickResult = await this.checkLimit({ userId, action: 'ad_click' });
        const completionResult = await this.checkLimit({ userId, action: 'ad_completion' });
        return {
            views: {
                used: this.DEFAULT_LIMITS.maxViewsPerHour - viewResult.remaining,
                limit: this.DEFAULT_LIMITS.maxViewsPerHour,
                resetAt: viewResult.resetAt,
            },
            clicks: {
                used: this.DEFAULT_LIMITS.maxClicksPerHour - clickResult.remaining,
                limit: this.DEFAULT_LIMITS.maxClicksPerHour,
                resetAt: clickResult.resetAt,
            },
            completions: {
                used: this.DEFAULT_LIMITS.maxRewardsPerDay - completionResult.remaining,
                limit: this.DEFAULT_LIMITS.maxRewardsPerDay,
                resetAt: completionResult.resetAt,
            },
        };
    }
};
exports.RateLimitingService = RateLimitingService;
exports.RateLimitingService = RateLimitingService = RateLimitingService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], RateLimitingService);
//# sourceMappingURL=rate-limiting.service.js.map