import { ConfigService } from '@nestjs/config';
import { Decimal } from '@prisma/client/runtime/library';
import { PrismaService } from '../../common/prisma.service';
import { FraudService } from '../fraud/fraud.service';
import { WalletService } from '../wallet/wallet.service';
interface RewardSplit {
    userCredits: number;
    platformRevenue: number;
    totalPayout: number;
}
interface PostbackData {
    subId: string;
    offerId?: string;
    transactionId: string;
    payout: number;
    status?: string;
    signature?: string;
    ipAddress?: string;
    userAgent?: string;
}
export declare class RewardsService {
    private prisma;
    private configService;
    private fraudService;
    private walletService;
    private readonly logger;
    private readonly platformCommission;
    constructor(prisma: PrismaService, configService: ConfigService, fraudService: FraudService, walletService: WalletService);
    calculateRewardSplit(advertiserPayout: number): RewardSplit;
    getOffers(category?: string, page?: number, limit?: number): Promise<{
        offers: {
            id: string;
            isActive: boolean;
            createdAt: Date;
            updatedAt: Date;
            externalId: string;
            title: string;
            description: string | null;
            iconUrl: string | null;
            instructions: string | null;
            category: string | null;
            countries: string[];
            dailyLimit: number | null;
            targetUrl: string;
            network: string;
            payoutAdvertiser: Decimal;
            payoutUser: Decimal;
            payoutPlatform: Decimal;
            requirements: string | null;
            lifetimeLimit: number | null;
        }[];
        pagination: {
            page: number;
            limit: number;
            total: number;
            pages: number;
        };
    }>;
    getOffer(id: string): Promise<{
        id: string;
        isActive: boolean;
        createdAt: Date;
        updatedAt: Date;
        externalId: string;
        title: string;
        description: string | null;
        iconUrl: string | null;
        instructions: string | null;
        category: string | null;
        countries: string[];
        dailyLimit: number | null;
        targetUrl: string;
        network: string;
        payoutAdvertiser: Decimal;
        payoutUser: Decimal;
        payoutPlatform: Decimal;
        requirements: string | null;
        lifetimeLimit: number | null;
    }>;
    startOffer(userId: string, offerId: string, ipAddress: string, deviceFingerprint?: string, userAgent?: string): Promise<{
        trackingUrl: string;
        offer: {
            id: string;
            title: string;
            payout: Decimal;
            instructions: string | null;
        };
    }>;
    handlePostback(network: string, data: PostbackData): Promise<{
        status: string;
        message: string;
        reason?: undefined;
        credited?: undefined;
    } | {
        status: string;
        reason: string | undefined;
        message?: undefined;
        credited?: undefined;
    } | {
        status: string;
        credited: number;
        message?: undefined;
        reason?: undefined;
    }>;
    private verifyPostbackSignature;
    getUserRewardHistory(userId: string, page?: number, limit?: number): Promise<{
        completions: ({
            offer: {
                id: string;
                isActive: boolean;
                createdAt: Date;
                updatedAt: Date;
                externalId: string;
                title: string;
                description: string | null;
                iconUrl: string | null;
                instructions: string | null;
                category: string | null;
                countries: string[];
                dailyLimit: number | null;
                targetUrl: string;
                network: string;
                payoutAdvertiser: Decimal;
                payoutUser: Decimal;
                payoutPlatform: Decimal;
                requirements: string | null;
                lifetimeLimit: number | null;
            };
        } & {
            id: string;
            status: import(".prisma/client").$Enums.OfferCompletionStatus;
            userId: string;
            ipAddress: string | null;
            userAgent: string | null;
            offerId: string;
            transactionId: string;
            earnedCredits: Decimal;
            deviceFingerprint: string | null;
            postbackData: import("@prisma/client/runtime/library").JsonValue | null;
            completedAt: Date;
            verifiedAt: Date | null;
        })[];
        pagination: {
            page: number;
            limit: number;
            total: number;
            pages: number;
        };
    }>;
    getUserStats(userId: string): Promise<{
        totalEarned: number;
        totalCompleted: number;
        totalApproved: number;
        totalPending: number;
        pendingEarnings: number;
        todayEarned: number;
        todayCompletions: number;
    }>;
}
export {};
