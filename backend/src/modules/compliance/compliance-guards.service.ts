/**
 * Compliance Guards Service
 * 
 * WHY: Enforces compliance rules required by ad networks:
 * 1. Reward delays - Never instant rewards (ad network requirement)
 * 2. Self-referral blocking - No gaming the referral system
 * 3. Multi-account prevention - One account per device/person
 * 
 * These guards are MANDATORY for:
 * - Google AdSense approval
 * - CPA network partnerships
 * - FTC compliance (preventing fake engagement)
 */

import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../common/prisma.service';
import { ConfigService } from '@nestjs/config';

export interface ComplianceCheckResult {
    passed: boolean;
    reason?: string;
    violations: string[];
    requiresReview: boolean;
}

export interface RewardDelayConfig {
    minDelayMinutes: number;
    maxDelayMinutes: number;
    description: string;
}

@Injectable()
export class ComplianceGuardsService {
    private readonly logger = new Logger(ComplianceGuardsService.name);

    // Reward delay configuration (NEVER instant!)
    private readonly REWARD_DELAYS: Record<string, RewardDelayConfig> = {
        AD_VIEW: {
            minDelayMinutes: 15,    // Minimum 15 minutes
            maxDelayMinutes: 60,    // Up to 1 hour
            description: 'Ad views are verified before crediting',
        },
        OFFER_COMPLETION: {
            minDelayMinutes: 60,    // Minimum 1 hour
            maxDelayMinutes: 1440,  // Up to 24 hours
            description: 'Offer completions require network verification',
        },
        REFERRAL: {
            minDelayMinutes: 1440,  // Minimum 24 hours
            maxDelayMinutes: 4320,  // Up to 72 hours
            description: 'Referral bonuses are verified before crediting',
        },
        SURVEY: {
            minDelayMinutes: 30,
            maxDelayMinutes: 120,
            description: 'Survey responses are validated before reward',
        },
    };

    // Multi-account thresholds
    private readonly MAX_ACCOUNTS_PER_DEVICE = 1;
    private readonly MAX_ACCOUNTS_PER_IP_PER_DAY = 2;

    constructor(
        private prisma: PrismaService,
        private configService: ConfigService,
    ) {}

    // ==================== REWARD DELAY ENFORCEMENT ====================

    /**
     * Get the delay configuration for a reward type
     */
    getRewardDelay(rewardType: string): RewardDelayConfig {
        return this.REWARD_DELAYS[rewardType] || this.REWARD_DELAYS['AD_VIEW'];
    }

    /**
     * Calculate when a reward should be credited
     * Returns a date in the future, NEVER now
     */
    calculateCreditTime(rewardType: string): Date {
        const config = this.getRewardDelay(rewardType);
        
        // Random delay within range for unpredictability
        const delayMinutes = config.minDelayMinutes + 
            Math.random() * (config.maxDelayMinutes - config.minDelayMinutes);
        
        return new Date(Date.now() + delayMinutes * 60 * 1000);
    }

    /**
     * Check if a reward can be credited (has passed delay period)
     */
    canCreditReward(createdAt: Date, rewardType: string): boolean {
        const config = this.getRewardDelay(rewardType);
        const minCreditTime = new Date(createdAt.getTime() + config.minDelayMinutes * 60 * 1000);
        
        return new Date() >= minCreditTime;
    }

    // ==================== SELF-REFERRAL BLOCKING ====================

    /**
     * Check if this is a self-referral attempt
     */
    async checkSelfReferral(
        referrerId: string,
        newUserId: string,
        ipAddress?: string,
        deviceFingerprint?: string,
    ): Promise<ComplianceCheckResult> {
        const violations: string[] = [];

        // Same user ID (shouldn't happen, but check anyway)
        if (referrerId === newUserId) {
            violations.push('SAME_USER_ID');
        }

        // Check if referrer and new user share IP
        if (ipAddress) {
            const referrerDevices = await this.prisma.device.findMany({
                where: { userId: referrerId },
            });

            const sharedIP = referrerDevices.some(d => d.ipAddress === ipAddress);
            if (sharedIP) {
                violations.push('SHARED_IP_ADDRESS');
            }
        }

        // Check if referrer and new user share device fingerprint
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

        // Check email domain pattern (e.g., both using same+xxx@gmail.com)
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
            
            // Log fraud event
            await this.prisma.fraudEvent.create({
                data: {
                    userId: referrerId,
                    eventType: 'self_referral_attempt',
                    severity: violations.length >= 2 ? 'HIGH' : 'MEDIUM',
                    ipAddress,
                    fingerprint: deviceFingerprint,
                    details: { newUserId, violations } as any,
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

    /**
     * Extract base email (handles Gmail's +alias trick)
     */
    private getEmailBase(email: string): string {
        const [localPart, domain] = email.toLowerCase().split('@');
        
        // Remove everything after + in local part
        const baseLocal = localPart.split('+')[0];
        
        // For Gmail, also remove dots (they're ignored)
        if (domain === 'gmail.com' || domain === 'googlemail.com') {
            return baseLocal.replace(/\./g, '') + '@' + domain;
        }
        
        return baseLocal + '@' + domain;
    }

    // ==================== MULTI-ACCOUNT PREVENTION ====================

    /**
     * Check if device/IP already has maximum allowed accounts
     */
    async checkMultiAccount(
        userId: string,
        ipAddress?: string,
        deviceFingerprint?: string,
    ): Promise<ComplianceCheckResult> {
        const violations: string[] = [];

        // Check device fingerprint
        if (deviceFingerprint) {
            const accountsWithDevice = await this.prisma.device.count({
                where: { 
                    fingerprint: deviceFingerprint,
                    userId: { not: userId }, // Exclude current user
                },
            });

            if (accountsWithDevice >= this.MAX_ACCOUNTS_PER_DEVICE) {
                violations.push(`DEVICE_ACCOUNT_LIMIT_${accountsWithDevice + 1}`);
            }
        }

        // Check IP address (same day registrations)
        if (ipAddress) {
            const today = new Date();
            today.setHours(0, 0, 0, 0);

            // Find users registered from same IP today
            const usersFromIP = await this.prisma.device.findMany({
                where: {
                    ipAddress,
                    createdAt: { gte: today },
                },
                select: { userId: true },
                distinct: ['userId'],
            });

            const uniqueUsersFromIP = new Set(usersFromIP.map(d => d.userId));
            uniqueUsersFromIP.delete(userId); // Exclude current user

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
                    details: { violations } as any,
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

    /**
     * Block user from earning rewards due to multi-account violation
     */
    async blockMultiAccountUser(
        userId: string,
        deviceFingerprint: string,
        adminId?: string,
    ): Promise<void> {
        // Block the device
        await this.prisma.device.updateMany({
            where: { fingerprint: deviceFingerprint },
            data: { isBlocked: true },
        });

        // Suspend the user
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
                details: { blockedBy: adminId || 'SYSTEM' } as any,
                actionTaken: 'USER_SUSPENDED',
            },
        });

        this.logger.warn(`User ${userId} blocked for multi-account violation`);
    }

    // ==================== COMPREHENSIVE COMPLIANCE CHECK ====================

    /**
     * Run all compliance checks for a reward claim
     */
    async runRewardComplianceChecks(
        userId: string,
        rewardType: string,
        ipAddress?: string,
        deviceFingerprint?: string,
    ): Promise<ComplianceCheckResult> {
        const allViolations: string[] = [];
        let requiresReview = false;

        // Check multi-account
        const multiAccountCheck = await this.checkMultiAccount(userId, ipAddress, deviceFingerprint);
        if (!multiAccountCheck.passed) {
            allViolations.push(...multiAccountCheck.violations);
            requiresReview = requiresReview || multiAccountCheck.requiresReview;
        }

        // Check if user is in good standing
        const user = await this.prisma.user.findUnique({
            where: { id: userId },
        });

        if (!user) {
            allViolations.push('USER_NOT_FOUND');
        } else if (user.status !== 'ACTIVE') {
            allViolations.push('USER_NOT_ACTIVE');
        } else if (!user.emailVerified) {
            allViolations.push('EMAIL_NOT_VERIFIED');
        }

        // Check device status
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
}
