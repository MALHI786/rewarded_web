import { PrismaService } from '../../../common/prisma.service';
import { RateLimitResult } from '../types';
interface RateLimitCheckInput {
    userId?: string;
    ipAddress?: string;
    deviceFingerprint?: string;
    action: string;
}
export declare class RateLimitingService {
    private prisma;
    private readonly logger;
    private readonly DEFAULT_LIMITS;
    constructor(prisma: PrismaService);
    checkLimit(input: RateLimitCheckInput): Promise<RateLimitResult>;
    incrementCounter(input: RateLimitCheckInput): Promise<void>;
    private checkIdentifierLimit;
    private incrementIdentifierCounter;
    private getLimitForAction;
    private getWindowForAction;
    cleanupOldEntries(): Promise<number>;
    getUserRateLimitStatus(userId: string): Promise<{
        views: {
            used: number;
            limit: number;
            resetAt: Date;
        };
        clicks: {
            used: number;
            limit: number;
            resetAt: Date;
        };
        completions: {
            used: number;
            limit: number;
            resetAt: Date;
        };
    }>;
}
export {};
