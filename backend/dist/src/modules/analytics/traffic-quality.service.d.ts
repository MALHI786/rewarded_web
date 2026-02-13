import { PrismaService } from '../../common/prisma.service';
interface TrafficQualityInput {
    userId?: string;
    ipAddress?: string;
    deviceFingerprint?: string;
    userAgent?: string;
    sessionId?: string;
}
interface TrafficQualityResult {
    overallScore: number;
    allowed: boolean;
    riskLevel: 'low' | 'medium' | 'high' | 'critical';
    flags: string[];
    recommendations: string[];
}
export declare class TrafficQualityService {
    private prisma;
    private readonly logger;
    private readonly QUALITY_THRESHOLDS;
    constructor(prisma: PrismaService);
    evaluateTrafficQuality(input: TrafficQualityInput): Promise<TrafficQualityResult>;
    private analyzeUserAgent;
    private analyzeIPBehavior;
    private analyzeDeviceBehavior;
    private analyzeSessionBehavior;
    private analyzeUserHistory;
    private updateStoredQualityScore;
    getSuspiciousPatterns(limit?: number): Promise<{
        patterns: Array<{
            identifier: string;
            type: string;
            score: number;
            flags: string[];
            lastSeen: Date;
        }>;
        summary: {
            totalHighRisk: number;
            totalCritical: number;
        };
    }>;
    blockIdentifier(identifier: string, type: 'ip' | 'device' | 'user', reason: string, adminId: string): Promise<void>;
}
export {};
