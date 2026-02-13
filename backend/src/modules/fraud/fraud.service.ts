import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../common/prisma.service';

interface FraudCheckResult {
    allowed: boolean;
    blocked: boolean;
    reason?: string;
    severity?: string;
    requiresReview: boolean;
}

@Injectable()
export class FraudService {
    private readonly logger = new Logger(FraudService.name);

    // Configurable limits
    private readonly OFFERS_PER_IP_PER_DAY = 5;
    private readonly OFFERS_PER_DEVICE_PER_DAY = 10;
    private readonly NEW_ACCOUNT_EARNING_LIMIT = 100; // Credits in first 24 hours
    private readonly SUSPICIOUS_VELOCITY_THRESHOLD = 3; // completions per hour

    constructor(private prisma: PrismaService) { }

    /**
     * Check if user can start a new offer
     */
    async checkOfferStartAllowed(
        userId: string,
        ipAddress: string,
        deviceFingerprint?: string,
    ): Promise<FraudCheckResult> {
        const checks: FraudCheckResult[] = [];

        // 1. Check IP limit
        const ipCheck = await this.checkIPLimit(ipAddress);
        checks.push(ipCheck);

        // 2. Check device limit
        if (deviceFingerprint) {
            const deviceCheck = await this.checkDeviceLimit(
                userId,
                deviceFingerprint,
            );
            checks.push(deviceCheck);
        }

        // 3. Check if user is flagged
        const userCheck = await this.checkUserStatus(userId);
        checks.push(userCheck);

        // Aggregate results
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

    /**
     * Run fraud checks on postback
     */
    async runPostbackFraudChecks(
        userId: string,
        ipAddress?: string,
        offerId?: string,
    ): Promise<FraudCheckResult> {
        const checks: FraudCheckResult[] = [];

        // 1. Check velocity (too many completions too fast)
        const velocityCheck = await this.checkVelocity(userId);
        checks.push(velocityCheck);

        // 2. Check for new account high earnings
        const newAccountCheck = await this.checkNewAccountEarnings(userId);
        checks.push(newAccountCheck);

        // 3. Check for duplicate offer completion
        if (offerId) {
            const duplicateCheck = await this.checkDuplicateOffer(userId, offerId);
            checks.push(duplicateCheck);
        }

        // Log any suspicious activity
        const suspicious = checks.filter((c) => c.blocked || c.requiresReview);
        if (suspicious.length > 0) {
            await this.logFraudEvent(userId, suspicious, ipAddress);
        }

        // Aggregate results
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

    /**
     * Check IP-based limits
     */
    private async checkIPLimit(ipAddress: string): Promise<FraudCheckResult> {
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

    /**
     * Check device-based limits
     */
    private async checkDeviceLimit(
        userId: string,
        fingerprint: string,
    ): Promise<FraudCheckResult> {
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

        // Check if device is linked to multiple accounts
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
            // Reset daily count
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

    /**
     * Check user status
     */
    private async checkUserStatus(userId: string): Promise<FraudCheckResult> {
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

    /**
     * Check completion velocity
     */
    private async checkVelocity(userId: string): Promise<FraudCheckResult> {
        const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);

        const recentCompletions = await this.prisma.offerCompletion.count({
            where: {
                userId,
                completedAt: { gte: oneHourAgo },
            },
        });

        if (recentCompletions >= this.SUSPICIOUS_VELOCITY_THRESHOLD) {
            return {
                allowed: true, // Don't block, but flag for review
                blocked: false,
                reason: `High velocity: ${recentCompletions} completions in 1 hour`,
                severity: 'MEDIUM',
                requiresReview: true,
            };
        }

        return { allowed: true, blocked: false, requiresReview: false };
    }

    /**
     * Check new account earnings
     */
    private async checkNewAccountEarnings(userId: string): Promise<FraudCheckResult> {
        const user = await this.prisma.user.findUnique({
            where: { id: userId },
            include: { wallet: true },
        });

        if (!user) {
            return { allowed: true, blocked: false, requiresReview: false };
        }

        const accountAge = Date.now() - user.createdAt.getTime();
        const isNewAccount = accountAge < 24 * 60 * 60 * 1000; // 24 hours

        if (
            isNewAccount &&
            user.wallet &&
            parseFloat(user.wallet.lifetimeEarned.toString()) > this.NEW_ACCOUNT_EARNING_LIMIT
        ) {
            return {
                allowed: true, // Don't block, but flag for review
                blocked: false,
                reason: 'New account with high earnings',
                severity: 'MEDIUM',
                requiresReview: true,
            };
        }

        return { allowed: true, blocked: false, requiresReview: false };
    }

    /**
     * Check for duplicate offer completion
     */
    private async checkDuplicateOffer(
        userId: string,
        offerId: string,
    ): Promise<FraudCheckResult> {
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

    /**
     * Track device usage
     */
    async trackDevice(
        userId: string,
        fingerprint: string,
        ipAddress?: string,
        userAgent?: string,
    ) {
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
        } else {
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

    /**
     * Log fraud event
     */
    private async logFraudEvent(
        userId: string,
        checks: FraudCheckResult[],
        ipAddress?: string,
    ) {
        const highestSeverity = this.getHighestSeverity(checks);

        await this.prisma.fraudEvent.create({
            data: {
                userId,
                eventType: 'postback_fraud_check',
                severity: highestSeverity as any,
                ipAddress,
                details: checks as any,
                actionTaken: checks.some((c) => c.blocked) ? 'BLOCKED' : 'FLAGGED',
            },
        });
    }

    private getHighestSeverity(checks: FraudCheckResult[]): string {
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
}
