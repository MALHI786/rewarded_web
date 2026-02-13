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
export declare class ProductionSafetyService {
    private prisma;
    private configService;
    private readonly logger;
    private readonly THRESHOLDS;
    constructor(prisma: PrismaService, configService: ConfigService);
    getSafetyStatus(): Promise<SafetyStatus>;
    disableAds(reason: string, adminId: string): Promise<void>;
    disableRewards(reason: string, adminId: string): Promise<void>;
    disableWithdrawals(reason: string, adminId: string): Promise<void>;
    enableAds(adminId: string): Promise<void>;
    enableRewards(adminId: string): Promise<void>;
    enableWithdrawals(adminId: string): Promise<void>;
    checkSuspiciousActivity(): Promise<SuspiciousActivityAlert[]>;
    private handleCriticalAlerts;
    private getSettingValue;
    private setSetting;
}
