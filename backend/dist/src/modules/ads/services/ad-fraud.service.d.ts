import { PrismaService } from '../../../common/prisma.service';
import { FraudCheckResult } from '../types';
interface SuspiciousActivityLog {
    userId: string;
    eventType: string;
    severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
    details: any;
}
interface PreSessionCheckInput {
    userId: string;
    ipAddress: string;
    deviceFingerprint?: string;
    userAgent?: string;
    adUnitId: string;
}
export declare class AdFraudService {
    private prisma;
    private readonly logger;
    private readonly THRESHOLDS;
    constructor(prisma: PrismaService);
    preSessionCheck(input: PreSessionCheckInput): Promise<FraudCheckResult>;
    postCompletionCheck(userId: string, sessionId: string, ipAddress?: string): Promise<FraudCheckResult>;
    logSuspiciousActivity(log: SuspiciousActivityLog): Promise<void>;
    private checkUserStatus;
    private checkIPReputation;
    private checkDevice;
    private checkUserVelocity;
    private checkNewAccountRestrictions;
    private checkUserAgent;
    private validateSessionFlow;
    private analyzeEventTiming;
    private checkIPConsistency;
    private checkCompletionPatterns;
    private logFraudCheck;
    getUserFraudProfile(userId: string): Promise<{
        riskScore: number;
        riskLevel: string;
        recentFlags: number;
        accountStatus: string;
    }>;
}
export {};
