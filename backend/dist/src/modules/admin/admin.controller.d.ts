import { AdminService } from './admin.service';
export declare class AdminController {
    private adminService;
    constructor(adminService: AdminService);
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
            today: number | import("@prisma/client/runtime/library").Decimal;
        };
        fraud: {
            eventsToday: number;
        };
    }>;
    getUsers(page?: string, limit?: string, search?: string): Promise<{
        users: {
            passwordHash: undefined;
            wallet: {
                id: string;
                updatedAt: Date;
                creditsBalance: import("@prisma/client/runtime/library").Decimal;
                pendingBalance: import("@prisma/client/runtime/library").Decimal;
                lifetimeEarned: import("@prisma/client/runtime/library").Decimal;
                lifetimeWithdrawn: import("@prisma/client/runtime/library").Decimal;
                lifetimeSpent: import("@prisma/client/runtime/library").Decimal;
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
            creditsBalance: import("@prisma/client/runtime/library").Decimal;
            pendingBalance: import("@prisma/client/runtime/library").Decimal;
            lifetimeEarned: import("@prisma/client/runtime/library").Decimal;
            lifetimeWithdrawn: import("@prisma/client/runtime/library").Decimal;
            lifetimeSpent: import("@prisma/client/runtime/library").Decimal;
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
            price: import("@prisma/client/runtime/library").Decimal;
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
            amount: import("@prisma/client/runtime/library").Decimal;
            fee: import("@prisma/client/runtime/library").Decimal;
            netAmount: import("@prisma/client/runtime/library").Decimal;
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
    getPendingWithdrawals(page?: string, limit?: string): Promise<{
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
            amount: import("@prisma/client/runtime/library").Decimal;
            fee: import("@prisma/client/runtime/library").Decimal;
            netAmount: import("@prisma/client/runtime/library").Decimal;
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
    getFraudEvents(page?: string, limit?: string, severity?: string): Promise<{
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
    getOffers(page?: string, limit?: string): Promise<{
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
    createOffer(data: any): Promise<{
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
    updateOffer(id: string, data: any): Promise<{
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
}
