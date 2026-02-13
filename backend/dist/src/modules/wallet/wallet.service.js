"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var WalletService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.WalletService = void 0;
const common_1 = require("@nestjs/common");
const library_1 = require("@prisma/client/runtime/library");
const prisma_service_1 = require("../../common/prisma.service");
const config_1 = require("@nestjs/config");
let WalletService = WalletService_1 = class WalletService {
    prisma;
    configService;
    logger = new common_1.Logger(WalletService_1.name);
    minWithdrawal;
    withdrawalFee;
    constructor(prisma, configService) {
        this.prisma = prisma;
        this.configService = configService;
        this.minWithdrawal = parseFloat(this.configService.get('MIN_WITHDRAWAL', '500'));
        this.withdrawalFee = parseFloat(this.configService.get('WITHDRAWAL_FEE', '25'));
    }
    async getWallet(userId) {
        const wallet = await this.prisma.wallet.findUnique({
            where: { userId },
        });
        if (!wallet) {
            return this.prisma.wallet.create({
                data: { userId },
            });
        }
        return wallet;
    }
    async creditReward(userId, amount, referenceType, referenceId, description) {
        const wallet = await this.getWallet(userId);
        const newBalance = parseFloat(wallet.creditsBalance.toString()) + amount;
        const [updatedWallet, transaction] = await this.prisma.$transaction([
            this.prisma.wallet.update({
                where: { id: wallet.id },
                data: {
                    creditsBalance: new library_1.Decimal(newBalance),
                    lifetimeEarned: {
                        increment: amount,
                    },
                },
            }),
            this.prisma.transaction.create({
                data: {
                    walletId: wallet.id,
                    type: 'CREDIT',
                    amount: new library_1.Decimal(amount),
                    balanceAfter: new library_1.Decimal(newBalance),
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
    async debitCredits(userId, amount, referenceType, referenceId, description) {
        const wallet = await this.getWallet(userId);
        const currentBalance = parseFloat(wallet.creditsBalance.toString());
        if (currentBalance < amount) {
            throw new common_1.BadRequestException('Insufficient credits');
        }
        const newBalance = currentBalance - amount;
        const [updatedWallet, transaction] = await this.prisma.$transaction([
            this.prisma.wallet.update({
                where: { id: wallet.id },
                data: {
                    creditsBalance: new library_1.Decimal(newBalance),
                    lifetimeSpent: {
                        increment: amount,
                    },
                },
            }),
            this.prisma.transaction.create({
                data: {
                    walletId: wallet.id,
                    type: 'DEBIT',
                    amount: new library_1.Decimal(-amount),
                    balanceAfter: new library_1.Decimal(newBalance),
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
    async getTransactions(userId, page = 1, limit = 20) {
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
    async requestWithdrawal(userId, amount, paymentMethod, paymentDetails) {
        if (amount < this.minWithdrawal) {
            throw new common_1.BadRequestException(`Minimum withdrawal is ${this.minWithdrawal} credits`);
        }
        const wallet = await this.getWallet(userId);
        const currentBalance = parseFloat(wallet.creditsBalance.toString());
        if (currentBalance < amount) {
            throw new common_1.BadRequestException('Insufficient credits');
        }
        const pendingWithdrawals = await this.prisma.withdrawalRequest.count({
            where: { userId, status: 'PENDING' },
        });
        if (pendingWithdrawals > 0) {
            throw new common_1.BadRequestException('You already have a pending withdrawal request');
        }
        const netAmount = amount - this.withdrawalFee;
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
                    amount: new library_1.Decimal(amount),
                    fee: new library_1.Decimal(this.withdrawalFee),
                    netAmount: new library_1.Decimal(netAmount),
                    paymentMethod,
                    paymentDetails,
                    status: 'PENDING',
                },
            }),
        ]);
        this.logger.log(`Withdrawal request created: ${withdrawal.id} for ${netAmount} credits`);
        return {
            withdrawal,
            message: 'Withdrawal request submitted for review',
        };
    }
    async getWithdrawals(userId, page = 1, limit = 10) {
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
};
exports.WalletService = WalletService;
exports.WalletService = WalletService = WalletService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        config_1.ConfigService])
], WalletService);
//# sourceMappingURL=wallet.service.js.map