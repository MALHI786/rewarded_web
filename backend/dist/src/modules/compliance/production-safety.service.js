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
var ProductionSafetyService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.ProductionSafetyService = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const prisma_service_1 = require("../../common/prisma.service");
let ProductionSafetyService = ProductionSafetyService_1 = class ProductionSafetyService {
    prisma;
    configService;
    logger = new common_1.Logger(ProductionSafetyService_1.name);
    THRESHOLDS = {
        completionsPerHourAlert: 100,
        completionsPerHourCritical: 500,
        rewardClaimsPerHourAlert: 50,
        rewardClaimsPerHourCritical: 200,
        registrationsPerHourAlert: 50,
        registrationsPerHourCritical: 200,
        failedPostbacksPerHourAlert: 20,
        failedPostbacksPerHourCritical: 100,
        singleIPActivityPerHourAlert: 20,
        singleIPActivityPerHourCritical: 50,
    };
    constructor(prisma, configService) {
        this.prisma = prisma;
        this.configService = configService;
    }
    async getSafetyStatus() {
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
    async disableAds(reason, adminId) {
        await this.setSetting('ads_enabled', {
            enabled: false,
            reason,
            disabledAt: new Date().toISOString(),
            disabledBy: adminId,
        });
        this.logger.warn(`ADS DISABLED by ${adminId}: ${reason}`);
        await this.prisma.fraudEvent.create({
            data: {
                eventType: 'ads_kill_switch',
                severity: 'CRITICAL',
                details: { reason, adminId },
                actionTaken: 'ADS_DISABLED',
            },
        });
    }
    async disableRewards(reason, adminId) {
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
                details: { reason, adminId },
                actionTaken: 'REWARDS_DISABLED',
            },
        });
    }
    async disableWithdrawals(reason, adminId) {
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
                details: { reason, adminId },
                actionTaken: 'WITHDRAWALS_DISABLED',
            },
        });
    }
    async enableAds(adminId) {
        await this.setSetting('ads_enabled', { enabled: true });
        this.logger.log(`ADS RE-ENABLED by ${adminId}`);
    }
    async enableRewards(adminId) {
        await this.setSetting('rewards_enabled', { enabled: true });
        this.logger.log(`REWARDS RE-ENABLED by ${adminId}`);
    }
    async enableWithdrawals(adminId) {
        await this.setSetting('withdrawals_enabled', { enabled: true });
        this.logger.log(`WITHDRAWALS RE-ENABLED by ${adminId}`);
    }
    async checkSuspiciousActivity() {
        const alerts = [];
        const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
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
        }
        else if (completions >= this.THRESHOLDS.completionsPerHourAlert) {
            alerts.push({
                type: 'COMPLETIONS_SPIKE',
                severity: 'HIGH',
                metric: 'completions_per_hour',
                currentValue: completions,
                threshold: this.THRESHOLDS.completionsPerHourAlert,
                timestamp: new Date(),
            });
        }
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
        }
        else if (rewardClaims >= this.THRESHOLDS.rewardClaimsPerHourAlert) {
            alerts.push({
                type: 'REWARD_CLAIMS_SPIKE',
                severity: 'HIGH',
                metric: 'reward_claims_per_hour',
                currentValue: rewardClaims,
                threshold: this.THRESHOLDS.rewardClaimsPerHourAlert,
                timestamp: new Date(),
            });
        }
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
        }
        else if (registrations >= this.THRESHOLDS.registrationsPerHourAlert) {
            alerts.push({
                type: 'REGISTRATIONS_SPIKE',
                severity: 'HIGH',
                metric: 'registrations_per_hour',
                currentValue: registrations,
                threshold: this.THRESHOLDS.registrationsPerHourAlert,
                timestamp: new Date(),
            });
        }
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
        }
        else if (fraudEvents >= this.THRESHOLDS.failedPostbacksPerHourAlert) {
            alerts.push({
                type: 'FRAUD_EVENTS_SPIKE',
                severity: 'HIGH',
                metric: 'fraud_events_per_hour',
                currentValue: fraudEvents,
                threshold: this.THRESHOLDS.failedPostbacksPerHourAlert,
                timestamp: new Date(),
            });
        }
        if (alerts.some(a => a.severity === 'CRITICAL')) {
            await this.handleCriticalAlerts(alerts);
        }
        return alerts;
    }
    async handleCriticalAlerts(alerts) {
        const autoDisable = this.configService.get('AUTO_DISABLE_ON_CRITICAL', 'false') === 'true';
        if (autoDisable) {
            const reason = `Auto-disabled due to: ${alerts.map(a => a.type).join(', ')}`;
            await this.disableRewards(reason, 'SYSTEM');
            this.logger.error(`AUTO-DISABLED REWARDS: ${reason}`);
        }
        else {
            this.logger.warn(`CRITICAL ALERTS DETECTED (no auto-disable): ${JSON.stringify(alerts)}`);
        }
        await this.prisma.fraudEvent.create({
            data: {
                eventType: 'critical_activity_spike',
                severity: 'CRITICAL',
                details: alerts,
                actionTaken: autoDisable ? 'AUTO_DISABLED' : 'ALERT_ONLY',
            },
        });
    }
    async getSettingValue(key) {
        const setting = await this.prisma.platformSetting.findUnique({
            where: { key },
        });
        return setting?.value ?? null;
    }
    async setSetting(key, value) {
        await this.prisma.platformSetting.upsert({
            where: { key },
            create: { key, value },
            update: { value },
        });
    }
};
exports.ProductionSafetyService = ProductionSafetyService;
exports.ProductionSafetyService = ProductionSafetyService = ProductionSafetyService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        config_1.ConfigService])
], ProductionSafetyService);
//# sourceMappingURL=production-safety.service.js.map