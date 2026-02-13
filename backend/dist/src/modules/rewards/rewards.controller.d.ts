import { RewardsService } from './rewards.service';
import { StartOfferDto } from './dto';
export declare class RewardsController {
    private rewardsService;
    constructor(rewardsService: RewardsService);
    getOffers(category?: string, page?: string, limit?: string): Promise<{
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
            payoutAdvertiser: import("@prisma/client/runtime/library").Decimal;
            payoutUser: import("@prisma/client/runtime/library").Decimal;
            payoutPlatform: import("@prisma/client/runtime/library").Decimal;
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
        payoutAdvertiser: import("@prisma/client/runtime/library").Decimal;
        payoutUser: import("@prisma/client/runtime/library").Decimal;
        payoutPlatform: import("@prisma/client/runtime/library").Decimal;
        requirements: string | null;
        lifetimeLimit: number | null;
    }>;
    startOffer(offerId: string, userId: string, ipAddress: string, userAgent: string, dto: StartOfferDto): Promise<{
        trackingUrl: string;
        offer: {
            id: string;
            title: string;
            payout: import("@prisma/client/runtime/library").Decimal;
            instructions: string | null;
        };
    }>;
    getRewardHistory(userId: string, page?: string, limit?: string): Promise<{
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
                payoutAdvertiser: import("@prisma/client/runtime/library").Decimal;
                payoutUser: import("@prisma/client/runtime/library").Decimal;
                payoutPlatform: import("@prisma/client/runtime/library").Decimal;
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
            earnedCredits: import("@prisma/client/runtime/library").Decimal;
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
    getRewardStats(userId: string): Promise<{
        totalEarned: number;
        totalCompleted: number;
        totalApproved: number;
        totalPending: number;
        pendingEarnings: number;
        todayEarned: number;
        todayCompletions: number;
    }>;
    handlePostbackGet(network: string, subId: string, offerId: string, transactionId: string, payout: string, status: string, signature: string, ipAddress: string, userAgent: string): Promise<{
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
    handlePostbackPost(network: string, body: any, ipAddress: string, userAgent: string): Promise<{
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
}
