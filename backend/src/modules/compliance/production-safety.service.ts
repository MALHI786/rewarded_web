/**
 * Production Safety Service
 * 
 * WHY: Manages critical production safety controls:
 * - Emergency kill switch for ads (disable all rewards instantly)
 * - Suspicious activity spike detection
 * - Platform-wide reward pause capability
 * 
 * These controls are essential for:
 * 1. Responding to fraud attacks
 * 2. Complying with ad network requirements
 * 3. Protecting platform revenue
 */

import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../common/prisma.service';

export interface SafetyStatus {
    adsEnabled: boolean;
    rewardsEnabled: boolean;
    withdrawalsEnabled: boolean;
    reason?: string;
    disabledAt?: Date;
    disabledBy?: string;
}

export interface SuspiciousActivityAlert {
    type: string;
    severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
    metric: string;
    currentValue: number;
    threshold: number;
    timestamp: Date;
}

interface PlatformSetting {
    value: {
        enabled: boolean;
        reason?: string;
        disabledAt?: string;
        disabledBy?: string;
    };
}

@Injectable()
export class ProductionSafetyService {
    private readonly logger = new Logger(ProductionSafetyService.name);

    // Thresholds for suspicious activity detection
    private readonly THRESHOLDS = {
        // Completions per hour that triggers alert
        completionsPerHourAlert: 100,
        completionsPerHourCritical: 500,
        
        // Reward claims per hour
        rewardClaimsPerHourAlert: 50,
        rewardClaimsPerHourCritical: 200,
        
        // New registrations per hour
        registrationsPerHourAlert: 50,
        registrationsPerHourCritical: 200,
        
        // Failed postbacks per hour (potential attack)
        failedPostbacksPerHourAlert: 20,
        failedPostbacksPerHourCritical: 100,
        
        // Single IP activity
        singleIPActivityPerHourAlert: 20,
        singleIPActivityPerHourCritical: 50,
    };

    constructor(
        private prisma: PrismaService,
        private configService: ConfigService,
    ) {}

    // ==================== KILL SWITCHES ====================

    /**
     * Get current safety status
     */
    async getSafetyStatus(): Promise<SafetyStatus> {
        const [adsStatus, rewardsStatus, withdrawalsStatus] = await Promise.all([
            this.getSettingValue('ads_enabled'),
            this.getSettingValue('rewards_enabled'),
            this.getSettingValue('withdrawals_enabled'),
        ]);

        return {
            adsEnabled: adsStatus?.enabled !== false,
            rewardsEnabled: rewardsStatus?.enabled !== false,
            withdrawalsEnabled: withdrawalsStatus?.enabled !== false,
            reason: adsStatus?.reason || rewardsStatus?.reason,
            disabledAt: adsStatus?.disabledAt ? new Date(adsStatus.disabledAt) : undefined,
            disabledBy: adsStatus?.disabledBy,
        };
    }

    /**
     * Emergency kill switch - disable all ads
     */
    async disableAds(reason: string, adminId: string): Promise<void> {
        await this.setSetting('ads_enabled', {
            enabled: false,
            reason,
            disabledAt: new Date().toISOString(),
            disabledBy: adminId,
        });

        this.logger.warn(`ADS DISABLED by ${adminId}: ${reason}`);

        // Log to fraud events for audit trail
        await this.prisma.fraudEvent.create({
            data: {
                eventType: 'ads_kill_switch',
                severity: 'CRITICAL',
                details: { reason, adminId } as any,
                actionTaken: 'ADS_DISABLED',
            },
        });
    }

    /**
     * Emergency kill switch - disable all rewards
     */
    async disableRewards(reason: string, adminId: string): Promise<void> {
        await this.setSetting('rewards_enabled', {
            enabled: false,
            reason,
            disabledAt: new Date().toISOString(),
            disabledBy: adminId,
        });

        this.logger.warn(`REWARDS DISABLED by ${adminId}: ${reason}`);

        await this.prisma.fraudEvent.create({
            data: {
                eventType: 'rewards_kill_switch',
                severity: 'CRITICAL',
                details: { reason, adminId } as any,
                actionTaken: 'REWARDS_DISABLED',
            },
        });
    }

    /**
     * Emergency kill switch - disable withdrawals
     */
    async disableWithdrawals(reason: string, adminId: string): Promise<void> {
        await this.setSetting('withdrawals_enabled', {
            enabled: false,
            reason,
            disabledAt: new Date().toISOString(),
            disabledBy: adminId,
        });

        this.logger.warn(`WITHDRAWALS DISABLED by ${adminId}: ${reason}`);

        await this.prisma.fraudEvent.create({
            data: {
                eventType: 'withdrawals_kill_switch',
                severity: 'CRITICAL',
                details: { reason, adminId } as any,
                actionTaken: 'WITHDRAWALS_DISABLED',
            },
        });
    }

    /**
     * Re-enable ads
     */
    async enableAds(adminId: string): Promise<void> {
        await this.setSetting('ads_enabled', { enabled: true });
        this.logger.log(`ADS RE-ENABLED by ${adminId}`);
    }

    /**
     * Re-enable rewards
     */
    async enableRewards(adminId: string): Promise<void> {
        await this.setSetting('rewards_enabled', { enabled: true });
        this.logger.log(`REWARDS RE-ENABLED by ${adminId}`);
    }

    /**
     * Re-enable withdrawals
     */
    async enableWithdrawals(adminId: string): Promise<void> {
        await this.setSetting('withdrawals_enabled', { enabled: true });
        this.logger.log(`WITHDRAWALS RE-ENABLED by ${adminId}`);
    }

    // ==================== SUSPICIOUS ACTIVITY DETECTION ====================

    /**
     * Check for suspicious activity spikes
     * Call this periodically (e.g., every 5 minutes via cron)
     */
    async checkSuspiciousActivity(): Promise<SuspiciousActivityAlert[]> {
        const alerts: SuspiciousActivityAlert[] = [];
        const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);

        // Check offer completions
        const completions = await this.prisma.offerCompletion.count({
            where: { completedAt: { gte: oneHourAgo } },
        });

        if (completions >= this.THRESHOLDS.completionsPerHourCritical) {
            alerts.push({
                type: 'COMPLETIONS_SPIKE',
                severity: 'CRITICAL',
                metric: 'completions_per_hour',
                currentValue: completions,
                threshold: this.THRESHOLDS.completionsPerHourCritical,
                timestamp: new Date(),
            });
        } else if (completions >= this.THRESHOLDS.completionsPerHourAlert) {
            alerts.push({
                type: 'COMPLETIONS_SPIKE',
                severity: 'HIGH',
                metric: 'completions_per_hour',
                currentValue: completions,
                threshold: this.THRESHOLDS.completionsPerHourAlert,
                timestamp: new Date(),
            });
        }

        // Check reward claims
        const rewardClaims = await this.prisma.rewardClaim.count({
            where: { createdAt: { gte: oneHourAgo } },
        });

        if (rewardClaims >= this.THRESHOLDS.rewardClaimsPerHourCritical) {
            alerts.push({
                type: 'REWARD_CLAIMS_SPIKE',
                severity: 'CRITICAL',
                metric: 'reward_claims_per_hour',
                currentValue: rewardClaims,
                threshold: this.THRESHOLDS.rewardClaimsPerHourCritical,
                timestamp: new Date(),
            });
        } else if (rewardClaims >= this.THRESHOLDS.rewardClaimsPerHourAlert) {
            alerts.push({
                type: 'REWARD_CLAIMS_SPIKE',
                severity: 'HIGH',
                metric: 'reward_claims_per_hour',
                currentValue: rewardClaims,
                threshold: this.THRESHOLDS.rewardClaimsPerHourAlert,
                timestamp: new Date(),
            });
        }

        // Check new registrations
        const registrations = await this.prisma.user.count({
            where: { createdAt: { gte: oneHourAgo } },
        });

        if (registrations >= this.THRESHOLDS.registrationsPerHourCritical) {
            alerts.push({
                type: 'REGISTRATIONS_SPIKE',
                severity: 'CRITICAL',
                metric: 'registrations_per_hour',
                currentValue: registrations,
                threshold: this.THRESHOLDS.registrationsPerHourCritical,
                timestamp: new Date(),
            });
        } else if (registrations >= this.THRESHOLDS.registrationsPerHourAlert) {
            alerts.push({
                type: 'REGISTRATIONS_SPIKE',
                severity: 'HIGH',
                metric: 'registrations_per_hour',
                currentValue: registrations,
                threshold: this.THRESHOLDS.registrationsPerHourAlert,
                timestamp: new Date(),
            });
        }

        // Check fraud events (potential attack indicator)
        const fraudEvents = await this.prisma.fraudEvent.count({
            where: { 
                createdAt: { gte: oneHourAgo },
                severity: { in: ['HIGH', 'CRITICAL'] },
            },
        });

        if (fraudEvents >= this.THRESHOLDS.failedPostbacksPerHourCritical) {
            alerts.push({
                type: 'FRAUD_EVENTS_SPIKE',
                severity: 'CRITICAL',
                metric: 'fraud_events_per_hour',
                currentValue: fraudEvents,
                threshold: this.THRESHOLDS.failedPostbacksPerHourCritical,
                timestamp: new Date(),
            });
        } else if (fraudEvents >= this.THRESHOLDS.failedPostbacksPerHourAlert) {
            alerts.push({
                type: 'FRAUD_EVENTS_SPIKE',
                severity: 'HIGH',
                metric: 'fraud_events_per_hour',
                currentValue: fraudEvents,
                threshold: this.THRESHOLDS.failedPostbacksPerHourAlert,
                timestamp: new Date(),
            });
        }

        // Log and potentially auto-disable on CRITICAL alerts
        if (alerts.some(a => a.severity === 'CRITICAL')) {
            await this.handleCriticalAlerts(alerts);
        }

        return alerts;
    }

    /**
     * Auto-disable rewards on critical alerts (optional, can be configured)
     */
    private async handleCriticalAlerts(alerts: SuspiciousActivityAlert[]): Promise<void> {
        const autoDisable = this.configService.get('AUTO_DISABLE_ON_CRITICAL', 'false') === 'true';
        
        if (autoDisable) {
            const reason = `Auto-disabled due to: ${alerts.map(a => a.type).join(', ')}`;
            await this.disableRewards(reason, 'SYSTEM');
            this.logger.error(`AUTO-DISABLED REWARDS: ${reason}`);
        } else {
            this.logger.warn(`CRITICAL ALERTS DETECTED (no auto-disable): ${JSON.stringify(alerts)}`);
        }

        // Always log to fraud events
        await this.prisma.fraudEvent.create({
            data: {
                eventType: 'critical_activity_spike',
                severity: 'CRITICAL',
                details: alerts as any,
                actionTaken: autoDisable ? 'AUTO_DISABLED' : 'ALERT_ONLY',
            },
        });
    }

    // ==================== HELPER METHODS ====================

    private async getSettingValue(key: string): Promise<PlatformSetting['value'] | null> {
        const setting = await this.prisma.platformSetting.findUnique({
            where: { key },
        }) as PlatformSetting | null;
        
        return setting?.value ?? null;
    }

    private async setSetting(key: string, value: any): Promise<void> {
        await this.prisma.platformSetting.upsert({
            where: { key },
            create: { key, value },
            update: { value },
        });
    }
}
