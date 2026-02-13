/**
 * Rate Limiting Service
 * 
 * WHY: Prevents abuse by limiting how often users/IPs/devices can:
 *      - View ads, Click ads, Complete offers
 * 
 * This is essential for:
 * 1. Anti-fraud (prevents click farms, bots)
 * 2. Ad network compliance (they reject accounts with suspicious traffic patterns)
 * 3. Cost control (limits exposure to fraud)
 */

import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../../common/prisma.service';
import { RateLimitConfig, RateLimitResult } from '../types';

interface RateLimitCheckInput {
    userId?: string;
    ipAddress?: string;
    deviceFingerprint?: string;
    action: string;
}

@Injectable()
export class RateLimitingService {
    private readonly logger = new Logger(RateLimitingService.name);

    // Default limits (can be overridden per network)
    private readonly DEFAULT_LIMITS: RateLimitConfig = {
        // Per user limits
        maxViewsPerHour: 30,
        maxClicksPerHour: 15,
        maxRewardsPerDay: 20,

        // Per IP limits (stricter - multiple users might share IP)
        maxViewsPerIPPerHour: 50,
        maxClicksPerIPPerHour: 25,

        // Per device limits
        maxViewsPerDevicePerHour: 30,
        maxRewardsPerDevicePerDay: 15,
    };

    constructor(private prisma: PrismaService) {}

    /**
     * Check if action is allowed under rate limits
     * 
     * WHY: Called before every ad view, click, and completion.
     * Returns whether action is allowed and when limit resets.
     */
    async checkLimit(input: RateLimitCheckInput): Promise<RateLimitResult> {
        const { userId, ipAddress, deviceFingerprint, action } = input;
        const now = new Date();

        // Check all applicable limits
        const checks: { type: string; result: RateLimitResult }[] = [];

        // User-based limits
        if (userId) {
            const userResult = await this.checkIdentifierLimit(
                userId,
                'user',
                action,
                this.getLimitForAction(action, 'user'),
                this.getWindowForAction(action),
            );
            checks.push({ type: 'user', result: userResult });
        }

        // IP-based limits
        if (ipAddress) {
            const ipResult = await this.checkIdentifierLimit(
                ipAddress,
                'ip',
                action,
                this.getLimitForAction(action, 'ip'),
                this.getWindowForAction(action),
            );
            checks.push({ type: 'ip', result: ipResult });
        }

        // Device-based limits
        if (deviceFingerprint) {
            const deviceResult = await this.checkIdentifierLimit(
                deviceFingerprint,
                'device',
                action,
                this.getLimitForAction(action, 'device'),
                this.getWindowForAction(action),
            );
            checks.push({ type: 'device', result: deviceResult });
        }

        // If any check fails, return the most restrictive failure
        const failedCheck = checks.find(c => !c.result.allowed);
        if (failedCheck) {
            return {
                ...failedCheck.result,
                limitType: failedCheck.type,
            };
        }

        // Find the most restrictive remaining count
        const minRemaining = Math.min(...checks.map(c => c.result.remaining));
        const earliestReset = new Date(
            Math.min(...checks.map(c => c.result.resetAt.getTime()))
        );

        return {
            allowed: true,
            remaining: minRemaining,
            resetAt: earliestReset,
        };
    }

    /**
     * Increment counter after action is performed
     * 
     * WHY: Called after successful ad view/click/completion.
     */
    async incrementCounter(input: RateLimitCheckInput): Promise<void> {
        const { userId, ipAddress, deviceFingerprint, action } = input;
        const now = new Date();

        const promises: Promise<void>[] = [];

        if (userId) {
            promises.push(
                this.incrementIdentifierCounter(userId, 'user', action, this.getWindowForAction(action))
            );
        }

        if (ipAddress) {
            promises.push(
                this.incrementIdentifierCounter(ipAddress, 'ip', action, this.getWindowForAction(action))
            );
        }

        if (deviceFingerprint) {
            promises.push(
                this.incrementIdentifierCounter(deviceFingerprint, 'device', action, this.getWindowForAction(action))
            );
        }

        await Promise.all(promises);
    }

    private async checkIdentifierLimit(
        identifier: string,
        identifierType: string,
        action: string,
        limit: number,
        windowMinutes: number,
    ): Promise<RateLimitResult> {
        const now = new Date();
        const windowStart = new Date(now.getTime() - windowMinutes * 60 * 1000);
        const windowEnd = new Date(now.getTime() + windowMinutes * 60 * 1000);

        // Get current count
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

    private async incrementIdentifierCounter(
        identifier: string,
        identifierType: string,
        action: string,
        windowMinutes: number,
    ): Promise<void> {
        const now = new Date();
        const windowStart = new Date(
            Math.floor(now.getTime() / (windowMinutes * 60 * 1000)) * (windowMinutes * 60 * 1000)
        );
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
        } catch (error) {
            // Ignore unique constraint violations (race condition handling)
            this.logger.warn(`Rate limit increment failed: ${error.message}`);
        }
    }

    private getLimitForAction(action: string, type: string): number {
        const limits = this.DEFAULT_LIMITS;

        switch (action) {
            case 'ad_view':
                return type === 'ip' ? limits.maxViewsPerIPPerHour : limits.maxViewsPerHour;
            case 'ad_click':
                return type === 'ip' ? limits.maxClicksPerIPPerHour : limits.maxClicksPerHour;
            case 'ad_completion':
                return type === 'device' ? limits.maxRewardsPerDevicePerDay : limits.maxRewardsPerDay;
            default:
                return 100; // Default high limit
        }
    }

    private getWindowForAction(action: string): number {
        switch (action) {
            case 'ad_view':
            case 'ad_click':
                return 60; // 1 hour window
            case 'ad_completion':
                return 1440; // 24 hour window
            default:
                return 60;
        }
    }

    /**
     * Clean up old rate limit entries (run as cron job)
     */
    async cleanupOldEntries(): Promise<number> {
        const cutoff = new Date(Date.now() - 48 * 60 * 60 * 1000); // 48 hours ago

        const result = await this.prisma.rateLimitEntry.deleteMany({
            where: { windowEnd: { lt: cutoff } },
        });

        this.logger.log(`Cleaned up ${result.count} old rate limit entries`);
        return result.count;
    }

    /**
     * Get current rate limit status for a user
     */
    async getUserRateLimitStatus(userId: string): Promise<{
        views: { used: number; limit: number; resetAt: Date };
        clicks: { used: number; limit: number; resetAt: Date };
        completions: { used: number; limit: number; resetAt: Date };
    }> {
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
}
