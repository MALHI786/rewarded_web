import { Decimal } from '@prisma/client/runtime/library';
import { PrismaService } from '../../common/prisma.service';
import { ConfigService } from '@nestjs/config';
export declare class WalletService {
    private prisma;
    private configService;
    private readonly logger;
    private readonly minWithdrawal;
    private readonly withdrawalFee;
    constructor(prisma: PrismaService, configService: ConfigService);
    getWallet(userId: string): Promise<{
        id: string;
        updatedAt: Date;
        creditsBalance: Decimal;
        pendingBalance: Decimal;
        lifetimeEarned: Decimal;
        lifetimeWithdrawn: Decimal;
        lifetimeSpent: Decimal;
        userId: string;
    }>;
    creditReward(userId: string, amount: number, referenceType: string, referenceId: string, description: string): Promise<{
        wallet: {
            id: string;
            updatedAt: Date;
            creditsBalance: Decimal;
            pendingBalance: Decimal;
            lifetimeEarned: Decimal;
            lifetimeWithdrawn: Decimal;
            lifetimeSpent: Decimal;
            userId: string;
        };
        transaction: {
            id: string;
            type: import(".prisma/client").$Enums.TransactionType;
            metadata: import("@prisma/client/runtime/library").JsonValue | null;
            createdAt: Date;
            description: string | null;
            status: import(".prisma/client").$Enums.TransactionStatus;
            walletId: string;
            amount: Decimal;
            balanceAfter: Decimal;
            referenceType: string | null;
            referenceId: string | null;
        };
    }>;
    debitCredits(userId: string, amount: number, referenceType: string, referenceId: string, description: string): Promise<{
        wallet: {
            id: string;
            updatedAt: Date;
            creditsBalance: Decimal;
            pendingBalance: Decimal;
            lifetimeEarned: Decimal;
            lifetimeWithdrawn: Decimal;
            lifetimeSpent: Decimal;
            userId: string;
        };
        transaction: {
            id: string;
            type: import(".prisma/client").$Enums.TransactionType;
            metadata: import("@prisma/client/runtime/library").JsonValue | null;
            createdAt: Date;
            description: string | null;
            status: import(".prisma/client").$Enums.TransactionStatus;
            walletId: string;
            amount: Decimal;
            balanceAfter: Decimal;
            referenceType: string | null;
            referenceId: string | null;
        };
    }>;
    getTransactions(userId: string, page?: number, limit?: number): Promise<{
        transactions: {
            id: string;
            type: import(".prisma/client").$Enums.TransactionType;
            metadata: import("@prisma/client/runtime/library").JsonValue | null;
            createdAt: Date;
            description: string | null;
            status: import(".prisma/client").$Enums.TransactionStatus;
            walletId: string;
            amount: Decimal;
            balanceAfter: Decimal;
            referenceType: string | null;
            referenceId: string | null;
        }[];
        pagination: {
            page: number;
            limit: number;
            total: number;
            pages: number;
        };
    }>;
    requestWithdrawal(userId: string, amount: number, paymentMethod: string, paymentDetails: any): Promise<{
        withdrawal: {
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
        };
        message: string;
    }>;
    getWithdrawals(userId: string, page?: number, limit?: number): Promise<{
        withdrawals: {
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
        pagination: {
            page: number;
            limit: number;
            total: number;
            pages: number;
        };
    }>;
}
