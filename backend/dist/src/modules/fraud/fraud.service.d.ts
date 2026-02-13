import { PrismaService } from '../../common/prisma.service';
interface FraudCheckResult {
    allowed: boolean;
    blocked: boolean;
    reason?: string;
    severity?: string;
    requiresReview: boolean;
}
export declare class FraudService {
    private prisma;
    private readonly logger;
    private readonly OFFERS_PER_IP_PER_DAY;
    private readonly OFFERS_PER_DEVICE_PER_DAY;
    private readonly NEW_ACCOUNT_EARNING_LIMIT;
    private readonly SUSPICIOUS_VELOCITY_THRESHOLD;
    constructor(prisma: PrismaService);
    checkOfferStartAllowed(userId: string, ipAddress: string, deviceFingerprint?: string): Promise<FraudCheckResult>;
    runPostbackFraudChecks(userId: string, ipAddress?: string, offerId?: string): Promise<FraudCheckResult>;
    private checkIPLimit;
    private checkDeviceLimit;
    private checkUserStatus;
    private checkVelocity;
    private checkNewAccountEarnings;
    private checkDuplicateOffer;
    trackDevice(userId: string, fingerprint: string, ipAddress?: string, userAgent?: string): Promise<void>;
    private logFraudEvent;
    private getHighestSeverity;
}
export {};
