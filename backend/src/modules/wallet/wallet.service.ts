import { Injectable, BadRequestException, Logger } from '@nestjs/common';
import { Decimal } from '@prisma/client/runtime/library';
import { PrismaService } from '../../common/prisma.service';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class WalletService {
    private readonly logger = new Logger(WalletService.name);
    private readonly minWithdrawal: number;
    private readonly withdrawalFee: number;

    constructor(
        private prisma: PrismaService,
        private configService: ConfigService,
    ) {
        this.minWithdrawal = parseFloat(
            this.configService.get('MIN_WITHDRAWAL', '500'),
        );
        this.withdrawalFee = parseFloat(
            this.configService.get('WITHDRAWAL_FEE', '25'),
        );
    }

    /**
     * Get user's wallet
     */
    async getWallet(userId: string) {
        const wallet = await this.prisma.wallet.findUnique({
            where: { userId },
        });

        if (!wallet) {
            // Create wallet if doesn't exist
            return this.prisma.wallet.create({
                data: { userId },
            });
        }

        return wallet;
    }

    /**
     * Credit reward to user's wallet
     */
    async creditReward(
        userId: string,
        amount: number,
        referenceType: string,
        referenceId: string,
        description: string,
    ) {
        const wallet = await this.getWallet(userId);
        const newBalance = parseFloat(wallet.creditsBalance.toString()) + amount;

        // Update wallet and create transaction atomically
        const [updatedWallet, transaction] = await this.prisma.$transaction([
            this.prisma.wallet.update({
                where: { id: wallet.id },
                data: {
                    creditsBalance: new Decimal(newBalance),
                    lifetimeEarned: {
                        increment: amount,
                    },
                },
            }),
            this.prisma.transaction.create({
                data: {
                    walletId: wallet.id,
                    type: 'CREDIT',
                    amount: new Decimal(amount),
                    balanceAfter: new Decimal(newBalance),
                    referenceType,
                    referenceId,
                    description,
                    status: 'COMPLETED',
                },
            }),
        ]);

        this.logger.log(`Credited ${amount} to user ${userId}. New balance: ${newBalance}`);

        return { wallet: updatedWallet, transaction };
    }

    /**
     * Debit credits from user's wallet (for purchases/boosts)
     */
    async debitCredits(
        userId: string,
        amount: number,
        referenceType: string,
        referenceId: string,
        description: string,
    ) {
        const wallet = await this.getWallet(userId);
        const currentBalance = parseFloat(wallet.creditsBalance.toString());

        if (currentBalance < amount) {
            throw new BadRequestException('Insufficient credits');
        }

        const newBalance = currentBalance - amount;

        const [updatedWallet, transaction] = await this.prisma.$transaction([
            this.prisma.wallet.update({
                where: { id: wallet.id },
                data: {
                    creditsBalance: new Decimal(newBalance),
                    lifetimeSpent: {
                        increment: amount,
                    },
                },
            }),
            this.prisma.transaction.create({
                data: {
                    walletId: wallet.id,
                    type: 'DEBIT',
                    amount: new Decimal(-amount),
                    balanceAfter: new Decimal(newBalance),
                    referenceType,
                    referenceId,
                    description,
                    status: 'COMPLETED',
                },
            }),
        ]);

        this.logger.log(`Debited ${amount} from user ${userId}. New balance: ${newBalance}`);

        return { wallet: updatedWallet, transaction };
    }

    /**
     * Get transaction history
     */
    async getTransactions(userId: string, page = 1, limit = 20) {
        const wallet = await this.getWallet(userId);

        const [transactions, total] = await Promise.all([
            this.prisma.transaction.findMany({
                where: { walletId: wallet.id },
                orderBy: { createdAt: 'desc' },
                skip: (page - 1) * limit,
                take: limit,
            }),
            this.prisma.transaction.count({ where: { walletId: wallet.id } }),
        ]);

        return {
            transactions,
            pagination: {
                page,
                limit,
                total,
                pages: Math.ceil(total / limit),
            },
        };
    }

    /**
     * Request withdrawal
     */
    async requestWithdrawal(
        userId: string,
        amount: number,
        paymentMethod: string,
        paymentDetails: any,
    ) {
        if (amount < this.minWithdrawal) {
            throw new BadRequestException(
                `Minimum withdrawal is ${this.minWithdrawal} credits`,
            );
        }

        const wallet = await this.getWallet(userId);
        const currentBalance = parseFloat(wallet.creditsBalance.toString());

        if (currentBalance < amount) {
            throw new BadRequestException('Insufficient credits');
        }

        // Check for pending withdrawals
        const pendingWithdrawals = await this.prisma.withdrawalRequest.count({
            where: { userId, status: 'PENDING' },
        });

        if (pendingWithdrawals > 0) {
            throw new BadRequestException(
                'You already have a pending withdrawal request',
            );
        }

        const netAmount = amount - this.withdrawalFee;

        // Debit credits and create withdrawal request
        const [updatedWallet, withdrawal] = await this.prisma.$transaction([
            this.prisma.wallet.update({
                where: { id: wallet.id },
                data: {
                    creditsBalance: {
                        decrement: amount,
                    },
                    pendingBalance: {
                        increment: netAmount,
                    },
                },
            }),
            this.prisma.withdrawalRequest.create({
                data: {
                    userId,
                    amount: new Decimal(amount),
                    fee: new Decimal(this.withdrawalFee),
                    netAmount: new Decimal(netAmount),
                    paymentMethod,
                    paymentDetails,
                    status: 'PENDING',
                },
            }),
        ]);

        this.logger.log(
            `Withdrawal request created: ${withdrawal.id} for ${netAmount} credits`,
        );

        return {
            withdrawal,
            message: 'Withdrawal request submitted for review',
        };
    }

    /**
     * Get user's withdrawal requests
     */
    async getWithdrawals(userId: string, page = 1, limit = 10) {
        const [withdrawals, total] = await Promise.all([
            this.prisma.withdrawalRequest.findMany({
                where: { userId },
                orderBy: { requestedAt: 'desc' },
                skip: (page - 1) * limit,
                take: limit,
            }),
            this.prisma.withdrawalRequest.count({ where: { userId } }),
        ]);

        return {
            withdrawals,
            pagination: {
                page,
                limit,
                total,
                pages: Math.ceil(total / limit),
            },
        };
    }
}
