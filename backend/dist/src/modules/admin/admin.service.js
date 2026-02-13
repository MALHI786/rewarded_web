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
Object.defineProperty(exports, "__esModule", { value: true });
exports.AdminService = void 0;
const common_1 = require("@nestjs/common");
const library_1 = require("@prisma/client/runtime/library");
const prisma_service_1 = require("../../common/prisma.service");
let AdminService = class AdminService {
    prisma;
    constructor(prisma) {
        this.prisma = prisma;
    }
    async getUsers(page = 1, limit = 20, search) {
        const where = {};
        if (search) {
            where.OR = [
                { email: { contains: search, mode: 'insensitive' } },
                { firstName: { contains: search, mode: 'insensitive' } },
                { lastName: { contains: search, mode: 'insensitive' } },
            ];
        }
        const [users, total] = await Promise.all([
            this.prisma.user.findMany({
                where,
                include: { wallet: true },
                skip: (page - 1) * limit,
                take: limit,
                orderBy: { createdAt: 'desc' },
            }),
            this.prisma.user.count({ where }),
        ]);
        return {
            users: users.map((u) => ({
                ...u,
                passwordHash: undefined,
            })),
            pagination: { page, limit, total, pages: Math.ceil(total / limit) },
        };
    }
    async getUser(id) {
        const user = await this.prisma.user.findUnique({
            where: { id },
            include: {
                wallet: true,
                listings: { take: 10, orderBy: { createdAt: 'desc' } },
                offerCompletions: { take: 10, orderBy: { completedAt: 'desc' }, include: { offer: true } },
                fraudEvents: { take: 10, orderBy: { createdAt: 'desc' } },
                withdrawalRequests: { take: 10, orderBy: { requestedAt: 'desc' } },
            },
        });
        if (!user)
            throw new common_1.NotFoundException('User not found');
        return { ...user, passwordHash: undefined };
    }
    async updateUserStatus(id, status, adminId) {
        const user = await this.prisma.user.findUnique({ where: { id } });
        if (!user)
            throw new common_1.NotFoundException('User not found');
        await this.prisma.user.update({
            where: { id },
            data: { status: status },
        });
        await this.prisma.fraudEvent.create({
            data: {
                userId: id,
                eventType: 'admin_status_change',
                severity: 'LOW',
                details: { newStatus: status, changedBy: adminId },
                actionTaken: `Status changed to ${status}`,
            },
        });
        return { message: `User status updated to ${status}` };
    }
    async getPendingWithdrawals(page = 1, limit = 20) {
        const [withdrawals, total] = await Promise.all([
            this.prisma.withdrawalRequest.findMany({
                where: { status: 'PENDING' },
                include: { user: { select: { id: true, email: true, firstName: true, lastName: true } } },
                orderBy: { requestedAt: 'asc' },
                skip: (page - 1) * limit,
                take: limit,
            }),
            this.prisma.withdrawalRequest.count({ where: { status: 'PENDING' } }),
        ]);
        return { withdrawals, pagination: { page, limit, total, pages: Math.ceil(total / limit) } };
    }
    async approveWithdrawal(id, adminId, notes) {
        const withdrawal = await this.prisma.withdrawalRequest.findUnique({
            where: { id },
            include: { user: { include: { wallet: true } } },
        });
        if (!withdrawal)
            throw new common_1.NotFoundException('Withdrawal not found');
        if (withdrawal.status !== 'PENDING')
            throw new common_1.BadRequestException('Withdrawal is not pending');
        await this.prisma.$transaction([
            this.prisma.withdrawalRequest.update({
                where: { id },
                data: {
                    status: 'APPROVED',
                    reviewedBy: adminId,
                    reviewNotes: notes,
                    processedAt: new Date(),
                },
            }),
            this.prisma.wallet.update({
                where: { id: withdrawal.user.wallet.id },
                data: {
                    pendingBalance: { decrement: parseFloat(withdrawal.netAmount.toString()) },
                    lifetimeWithdrawn: { increment: parseFloat(withdrawal.netAmount.toString()) },
                },
            }),
        ]);
        return { message: 'Withdrawal approved successfully' };
    }
    async rejectWithdrawal(id, adminId, reason) {
        const withdrawal = await this.prisma.withdrawalRequest.findUnique({
            where: { id },
            include: { user: { include: { wallet: true } } },
        });
        if (!withdrawal)
            throw new common_1.NotFoundException('Withdrawal not found');
        if (withdrawal.status !== 'PENDING')
            throw new common_1.BadRequestException('Withdrawal is not pending');
        const refundAmount = parseFloat(withdrawal.amount.toString());
        await this.prisma.$transaction([
            this.prisma.withdrawalRequest.update({
                where: { id },
                data: {
                    status: 'REJECTED',
                    reviewedBy: adminId,
                    reviewNotes: reason,
                    processedAt: new Date(),
                },
            }),
            this.prisma.wallet.update({
                where: { id: withdrawal.user.wallet.id },
                data: {
                    creditsBalance: { increment: refundAmount },
                    pendingBalance: { decrement: parseFloat(withdrawal.netAmount.toString()) },
                },
            }),
        ]);
        return { message: 'Withdrawal rejected and credits refunded' };
    }
    async getFraudEvents(page = 1, limit = 20, severity) {
        const where = {};
        if (severity)
            where.severity = severity;
        const [events, total] = await Promise.all([
            this.prisma.fraudEvent.findMany({
                where,
                include: { user: { select: { id: true, email: true, firstName: true } } },
                orderBy: { createdAt: 'desc' },
                skip: (page - 1) * limit,
                take: limit,
            }),
            this.prisma.fraudEvent.count({ where }),
        ]);
        return { events, pagination: { page, limit, total, pages: Math.ceil(total / limit) } };
    }
    async createOffer(data) {
        const platformCommission = 0.30;
        const payoutUser = data.payoutAdvertiser * (1 - platformCommission);
        const payoutPlatform = data.payoutAdvertiser * platformCommission;
        return this.prisma.offer.create({
            data: {
                externalId: data.externalId,
                network: data.network,
                title: data.title,
                description: data.description,
                instructions: data.instructions,
                payoutAdvertiser: new library_1.Decimal(data.payoutAdvertiser),
                payoutUser: new library_1.Decimal(payoutUser),
                payoutPlatform: new library_1.Decimal(payoutPlatform),
                category: data.category,
                targetUrl: data.targetUrl,
                dailyLimit: data.dailyLimit,
                lifetimeLimit: data.lifetimeLimit,
            },
        });
    }
    async updateOffer(id, data) {
        return this.prisma.offer.update({
            where: { id },
            data,
        });
    }
    async getOffers(page = 1, limit = 20) {
        const [offers, total] = await Promise.all([
            this.prisma.offer.findMany({
                orderBy: { createdAt: 'desc' },
                skip: (page - 1) * limit,
                take: limit,
            }),
            this.prisma.offer.count(),
        ]);
        return { offers, pagination: { page, limit, total, pages: Math.ceil(total / limit) } };
    }
    async getDashboardStats() {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const [totalUsers, newUsersToday, totalListings, activeListings, pendingWithdrawals, todayEarnings, totalFraudEvents,] = await Promise.all([
            this.prisma.user.count(),
            this.prisma.user.count({ where: { createdAt: { gte: today } } }),
            this.prisma.listing.count(),
            this.prisma.listing.count({ where: { status: 'ACTIVE' } }),
            this.prisma.withdrawalRequest.count({ where: { status: 'PENDING' } }),
            this.prisma.offerCompletion.aggregate({
                where: { completedAt: { gte: today }, status: 'APPROVED' },
                _sum: { earnedCredits: true },
            }),
            this.prisma.fraudEvent.count({ where: { createdAt: { gte: today } } }),
        ]);
        return {
            users: { total: totalUsers, newToday: newUsersToday },
            listings: { total: totalListings, active: activeListings },
            withdrawals: { pending: pendingWithdrawals },
            earnings: { today: todayEarnings._sum.earnedCredits || 0 },
            fraud: { eventsToday: totalFraudEvents },
        };
    }
};
exports.AdminService = AdminService;
exports.AdminService = AdminService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], AdminService);
//# sourceMappingURL=admin.service.js.map