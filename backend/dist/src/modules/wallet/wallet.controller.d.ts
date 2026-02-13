import { WalletService } from './wallet.service';
declare class WithdrawDto {
    amount: number;
    paymentMethod: string;
    paymentDetails: any;
}
export declare class WalletController {
    private walletService;
    constructor(walletService: WalletService);
    getWallet(userId: string): Promise<{
        id: string;
        updatedAt: Date;
        creditsBalance: import("@prisma/client/runtime/library").Decimal;
        pendingBalance: import("@prisma/client/runtime/library").Decimal;
        lifetimeEarned: import("@prisma/client/runtime/library").Decimal;
        lifetimeWithdrawn: import("@prisma/client/runtime/library").Decimal;
        lifetimeSpent: import("@prisma/client/runtime/library").Decimal;
        userId: string;
    }>;
    getTransactions(userId: string, page?: string, limit?: string): Promise<{
        transactions: {
            id: string;
            type: import(".prisma/client").$Enums.TransactionType;
            metadata: import("@prisma/client/runtime/library").JsonValue | null;
            createdAt: Date;
            description: string | null;
            status: import(".prisma/client").$Enums.TransactionStatus;
            walletId: string;
            amount: import("@prisma/client/runtime/library").Decimal;
            balanceAfter: import("@prisma/client/runtime/library").Decimal;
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
    requestWithdrawal(userId: string, dto: WithdrawDto): Promise<{
        withdrawal: {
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
        };
        message: string;
    }>;
    getWithdrawals(userId: string, page?: string, limit?: string): Promise<{
        withdrawals: {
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
        pagination: {
            page: number;
            limit: number;
            total: number;
            pages: number;
        };
    }>;
}
export {};
