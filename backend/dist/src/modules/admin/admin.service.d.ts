import { Decimal } from '@prisma/client/runtime/library';
import { PrismaService } from '../../common/prisma.service';
export declare class AdminService {
    private prisma;
    constructor(prisma: PrismaService);
    getUsers(page?: number, limit?: number, search?: string): Promise<{
        users: {
            passwordHash: undefined;
            wallet: {
                id: string;
                updatedAt: Date;
                creditsBalance: Decimal;
                pendingBalance: Decimal;
                lifetimeEarned: Decimal;
                lifetimeWithdrawn: Decimal;
                lifetimeSpent: Decimal;
                userId: string;
            } | null;
            id: string;
            createdAt: Date;
            updatedAt: Date;
            email: string;
            googleId: string | null;
            phone: string | null;
            firstName: string | null;
            lastName: string | null;
            avatar: string | null;
            emailVerified: boolean;
            emailVerifyToken: string | null;
            phoneVerified: boolean;
            resetToken: string | null;
            resetTokenExpiry: Date | null;
            role: import(".prisma/client").$Enums.UserRole;
            status: import(".prisma/client").$Enums.UserStatus;
            lastLoginAt: Date | null;
        }[];
        pagination: {
            page: number;
            limit: number;
            total: number;
            pages: number;
        };
    }>;
    getUser(id: string): Promise<{
        passwordHash: undefined;
        wallet: {
            id: string;
            updatedAt: Date;
            creditsBalance: Decimal;
            pendingBalance: Decimal;
            lifetimeEarned: Decimal;
            lifetimeWithdrawn: Decimal;
            lifetimeSpent: Decimal;
            userId: string;
        } | null;
        listings: {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            title: string;
            description: string | null;
            category: string;
            phone: string | null;
            status: import(".prisma/client").$Enums.ListingStatus;
            userId: string;
            expiresAt: Date | null;
            price: Decimal;
            subcategory: string | null;
            condition: string | null;
            images: string[];
            location: string | null;
            city: string | null;
            isFeatured: boolean;
            isUrgent: boolean;
            currency: string;
            viewCount: number;
            featuredUntil: Date | null;
            boostLevel: number;
        }[];
        offerCompletions: ({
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
        fraudEvents: {
            id: string;
            createdAt: Date;
            userId: string | null;
            severity: import(".prisma/client").$Enums.FraudSeverity;
            ipAddress: string | null;
            fingerprint: string | null;
            eventType: string;
            details: import("@prisma/client/runtime/library").JsonValue | null;
            actionTaken: string | null;
        }[];
        withdrawalRequests: {
            id: string;
            status: import(".prisma/client").$Enums.WithdrawalStatus;
            userId: string;
            amount: Decimal;
            fee: Decimal;
            netAmount: Decimal;
            paymentMethod: string;
            paymentDetails: import("@prisma/client/runtime/library").JsonValue;
            reviewedBy: string | null;
            reviewNotes: string | null;
            requestedAt: Date;
            processedAt: Date | null;
        }[];
        id: string;
        createdAt: Date;
        updatedAt: Date;
        email: string;
        googleId: string | null;
        phone: string | null;
        firstName: string | null;
        lastName: string | null;
        avatar: string | null;
        emailVerified: boolean;
        emailVerifyToken: string | null;
        phoneVerified: boolean;
        resetToken: string | null;
        resetTokenExpiry: Date | null;
        role: import(".prisma/client").$Enums.UserRole;
        status: import(".prisma/client").$Enums.UserStatus;
        lastLoginAt: Date | null;
    }>;
    updateUserStatus(id: string, status: string, adminId: string): Promise<{
        message: string;
    }>;
    getPendingWithdrawals(page?: number, limit?: number): Promise<{
        withdrawals: ({
            user: {
                id: string;
                email: string;
                firstName: string | null;
                lastName: string | null;
            };
        } & {
            id: string;
            status: import(".prisma/client").$Enums.WithdrawalStatus;
            userId: string;
            amount: Decimal;
            fee: Decimal;
            netAmount: Decimal;
            paymentMethod: string;
            paymentDetails: import("@prisma/client/runtime/library").JsonValue;
            reviewedBy: string | null;
            reviewNotes: string | null;
            requestedAt: Date;
            processedAt: Date | null;
        })[];
        pagination: {
            page: number;
            limit: number;
            total: number;
            pages: number;
        };
    }>;
    approveWithdrawal(id: string, adminId: string, notes?: string): Promise<{
        message: string;
    }>;
    rejectWithdrawal(id: string, adminId: string, reason: string): Promise<{
        message: string;
    }>;
    getFraudEvents(page?: number, limit?: number, severity?: string): Promise<{
        events: ({
            user: {
                id: string;
                email: string;
                firstName: string | null;
            } | null;
        } & {
            id: string;
            createdAt: Date;
            userId: string | null;
            severity: import(".prisma/client").$Enums.FraudSeverity;
            ipAddress: string | null;
            fingerprint: string | null;
            eventType: string;
            details: import("@prisma/client/runtime/library").JsonValue | null;
            actionTaken: string | null;
        })[];
        pagination: {
            page: number;
            limit: number;
            total: number;
            pages: number;
        };
    }>;
    createOffer(data: {
        externalId: string;
        network: string;
        title: string;
        description?: string;
        payoutAdvertiser: number;
        category?: string;
        targetUrl: string;
        instructions?: string;
        dailyLimit?: number;
        lifetimeLimit?: number;
    }): Promise<{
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
    updateOffer(id: string, data: {
        isActive?: boolean;
        dailyLimit?: number;
        lifetimeLimit?: number;
    }): Promise<{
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
    getOffers(page?: number, limit?: number): Promise<{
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
    getDashboardStats(): Promise<{
        users: {
            total: number;
            newToday: number;
        };
        listings: {
            total: number;
            active: number;
        };
        withdrawals: {
            pending: number;
        };
        earnings: {
            today: number | Decimal;
        };
        fraud: {
            eventsToday: number;
        };
    }>;
}
