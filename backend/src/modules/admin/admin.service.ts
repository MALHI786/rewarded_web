import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { Decimal } from '@prisma/client/runtime/library';
import { PrismaService } from '../../common/prisma.service';

@Injectable()
export class AdminService {
    constructor(private prisma: PrismaService) { }

    // ==================== User Management ====================

    async getUsers(page = 1, limit = 20, search?: string) {
        const where: any = {};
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
                passwordHash: undefined, // Never expose password
            })),
            pagination: { page, limit, total, pages: Math.ceil(total / limit) },
        };
    }

    async getUser(id: string) {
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

        if (!user) throw new NotFoundException('User not found');

        return { ...user, passwordHash: undefined };
    }

    async updateUserStatus(id: string, status: string, adminId: string) {
        const user = await this.prisma.user.findUnique({ where: { id } });
        if (!user) throw new NotFoundException('User not found');

        await this.prisma.user.update({
            where: { id },
            data: { status: status as any },
        });

        // Log the action
        await this.prisma.fraudEvent.create({
            data: {
                userId: id,
                eventType: 'admin_status_change',
                severity: 'LOW',
                details: { newStatus: status, changedBy: adminId } as any,
                actionTaken: `Status changed to ${status}`,
            },
        });

        return { message: `User status updated to ${status}` };
    }

    // ==================== Withdrawal Management ====================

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

    async approveWithdrawal(id: string, adminId: string, notes?: string) {
        const withdrawal = await this.prisma.withdrawalRequest.findUnique({
            where: { id },
            include: { user: { include: { wallet: true } } },
        });

        if (!withdrawal) throw new NotFoundException('Withdrawal not found');
        if (withdrawal.status !== 'PENDING') throw new BadRequestException('Withdrawal is not pending');

        // Move from pending to withdrawn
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
                where: { id: withdrawal.user.wallet!.id },
                data: {
                    pendingBalance: { decrement: parseFloat(withdrawal.netAmount.toString()) },
                    lifetimeWithdrawn: { increment: parseFloat(withdrawal.netAmount.toString()) },
                },
            }),
        ]);

        return { message: 'Withdrawal approved successfully' };
    }

    async rejectWithdrawal(id: string, adminId: string, reason: string) {
        const withdrawal = await this.prisma.withdrawalRequest.findUnique({
            where: { id },
            include: { user: { include: { wallet: true } } },
        });

        if (!withdrawal) throw new NotFoundException('Withdrawal not found');
        if (withdrawal.status !== 'PENDING') throw new BadRequestException('Withdrawal is not pending');

        // Refund credits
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
                where: { id: withdrawal.user.wallet!.id },
                data: {
                    creditsBalance: { increment: refundAmount },
                    pendingBalance: { decrement: parseFloat(withdrawal.netAmount.toString()) },
                },
            }),
        ]);

        return { message: 'Withdrawal rejected and credits refunded' };
    }

    // ==================== Fraud Dashboard ====================

    async getFraudEvents(page = 1, limit = 20, severity?: string) {
        const where: any = {};
        if (severity) where.severity = severity;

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

    // ==================== Offer Management ====================

    async createOffer(data: {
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
    }) {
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
                payoutAdvertiser: new Decimal(data.payoutAdvertiser),
                payoutUser: new Decimal(payoutUser),
                payoutPlatform: new Decimal(payoutPlatform),
                category: data.category,
                targetUrl: data.targetUrl,
                dailyLimit: data.dailyLimit,
                lifetimeLimit: data.lifetimeLimit,
            },
        });
    }

    async updateOffer(id: string, data: { isActive?: boolean; dailyLimit?: number; lifetimeLimit?: number }) {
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

    // ==================== Analytics ====================

    async getDashboardStats() {
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const [
            totalUsers,
            newUsersToday,
            totalListings,
            activeListings,
            pendingWithdrawals,
            todayEarnings,
            totalFraudEvents,
        ] = await Promise.all([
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
}
