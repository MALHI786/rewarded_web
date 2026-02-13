/**
 * Reward Lifecycle Service
 * 
 * WHY: Manages the complete reward lifecycle with full transparency:
 *      PENDING → VALIDATING → CONFIRMED → CREDITED
 *      (or REJECTED / CLAWED_BACK for fraud)
 * 
 * This service ensures:
 * 1. No reward without server-side confirmation from ad network
 * 2. Clear audit trail for each status change
 * 3. Platform 30% cut is logged transparently
 * 4. Users can see pending vs confirmed earnings
 */

import {
    Injectable,
    BadRequestException,
    NotFoundException,
    Logger,
} from '@nestjs/common';
import { PrismaService } from '../../../common/prisma.service';
import { WalletService } from '../../wallet/wallet.service';
import { Decimal } from '@prisma/client/runtime/library';
import { RewardStatus, RewardClaimInfo, RewardSummary } from '../types';

@Injectable()
export class RewardLifecycleService {
    private readonly logger = new Logger(RewardLifecycleService.name);

    constructor(
        private prisma: PrismaService,
        private walletService: WalletService,
    ) {}

    /**
     * Transition reward from PENDING to VALIDATING
     * 
     * WHY: Called when we start server-side verification with the ad network.
     */
    async startValidation(rewardClaimId: string): Promise<RewardClaimInfo> {
        const claim = await this.prisma.rewardClaim.findUnique({
            where: { id: rewardClaimId },
            include: { adUnit: true, network: true },
        });

        if (!claim) {
            throw new NotFoundException('Reward claim not found');
        }

        if (claim.status !== 'PENDING') {
            throw new BadRequestException(`Cannot validate claim in ${claim.status} status`);
        }

        const updated = await this.prisma.rewardClaim.update({
            where: { id: rewardClaimId },
            data: {
                status: 'VALIDATING',
                validatingAt: new Date(),
            },
            include: { adUnit: true, network: true },
        });

        this.logger.log(`Reward ${rewardClaimId} moved to VALIDATING`);

        return this.mapToClaimInfo(updated);
    }

    /**
     * Confirm reward after network validation
     * 
     * WHY: Called when ad network confirms the conversion is valid.
     * This is typically via postback callback from the network.
     */
    async confirmReward(
        rewardClaimId: string,
        networkPostbackData?: any,
    ): Promise<RewardClaimInfo> {
        const claim = await this.prisma.rewardClaim.findUnique({
            where: { id: rewardClaimId },
            include: { adUnit: true, network: true },
        });

        if (!claim) {
            throw new NotFoundException('Reward claim not found');
        }

        if (!['PENDING', 'VALIDATING'].includes(claim.status)) {
            throw new BadRequestException(`Cannot confirm claim in ${claim.status} status`);
        }

        const updated = await this.prisma.rewardClaim.update({
            where: { id: rewardClaimId },
            data: {
                status: 'CONFIRMED',
                confirmedAt: new Date(),
                networkPostbackData: networkPostbackData || claim.networkPostbackData,
            },
            include: { adUnit: true, network: true },
        });

        this.logger.log(`Reward ${rewardClaimId} CONFIRMED`);

        return this.mapToClaimInfo(updated);
    }

    /**
     * Credit reward to user's wallet
     * 
     * WHY: Final step - moves credits to user's available balance.
     * The 30% platform cut is automatically deducted and logged.
     */
    async creditToWallet(rewardClaimId: string): Promise<RewardClaimInfo> {
        const claim = await this.prisma.rewardClaim.findUnique({
            where: { id: rewardClaimId },
            include: { adUnit: true, network: true },
        });

        if (!claim) {
            throw new NotFoundException('Reward claim not found');
        }

        if (claim.status !== 'CONFIRMED') {
            throw new BadRequestException(`Cannot credit claim in ${claim.status} status. Must be CONFIRMED first.`);
        }

        // Credit to wallet
        const userAmount = parseFloat(claim.userAmount.toString());
        const { transaction } = await this.walletService.creditReward(
            claim.userId,
            userAmount,
            'reward_claim',
            claim.id,
            `Reward: ${claim.adUnit.title} (70% of ${claim.grossAmount} credits)`,
        );

        // Update claim status
        const updated = await this.prisma.rewardClaim.update({
            where: { id: rewardClaimId },
            data: {
                status: 'CREDITED',
                creditedAt: new Date(),
                walletTransactionId: transaction.id,
            },
            include: { adUnit: true, network: true },
        });

        this.logger.log(
            `Reward ${rewardClaimId} CREDITED: ${userAmount} credits to user ${claim.userId}. ` +
            `Platform cut: ${claim.platformCut} credits`
        );

        return this.mapToClaimInfo(updated);
    }

    /**
     * Reject a reward claim
     * 
     * WHY: Called when fraud is detected or network rejects the conversion.
     */
    async rejectReward(
        rewardClaimId: string,
        reason: string,
    ): Promise<RewardClaimInfo> {
        const claim = await this.prisma.rewardClaim.findUnique({
            where: { id: rewardClaimId },
            include: { adUnit: true, network: true },
        });

        if (!claim) {
            throw new NotFoundException('Reward claim not found');
        }

        if (claim.status === 'CREDITED' || claim.status === 'CLAWED_BACK') {
            throw new BadRequestException(`Cannot reject claim in ${claim.status} status`);
        }

        const updated = await this.prisma.rewardClaim.update({
            where: { id: rewardClaimId },
            data: {
                status: 'REJECTED',
                rejectedAt: new Date(),
                rejectionReason: reason,
            },
            include: { adUnit: true, network: true },
        });

        this.logger.warn(`Reward ${rewardClaimId} REJECTED: ${reason}`);

        return this.mapToClaimInfo(updated);
    }

    /**
     * Claw back a credited reward (for fraud discovered later)
     * 
     * WHY: Sometimes fraud is discovered after credits were already paid.
     * This reverses the transaction and marks the claim.
     */
    async clawBackReward(
        rewardClaimId: string,
        reason: string,
    ): Promise<RewardClaimInfo> {
        const claim = await this.prisma.rewardClaim.findUnique({
            where: { id: rewardClaimId },
            include: { adUnit: true, network: true },
        });

        if (!claim) {
            throw new NotFoundException('Reward claim not found');
        }

        if (claim.status !== 'CREDITED') {
            throw new BadRequestException(`Can only claw back CREDITED claims`);
        }

        // Debit the amount from user's wallet
        const userAmount = parseFloat(claim.userAmount.toString());
        
        try {
            await this.walletService.debitCredits(
                claim.userId,
                userAmount,
                'reward_clawback',
                claim.id,
                `Clawback: ${reason}`,
            );
        } catch (error) {
            // If user doesn't have enough balance, still mark as clawed back
            this.logger.warn(`Could not debit clawback amount: ${error.message}`);
        }

        const updated = await this.prisma.rewardClaim.update({
            where: { id: rewardClaimId },
            data: {
                status: 'CLAWED_BACK',
                clawedBackAt: new Date(),
                rejectionReason: `Clawback: ${reason}`,
            },
            include: { adUnit: true, network: true },
        });

        this.logger.warn(`Reward ${rewardClaimId} CLAWED_BACK: ${reason}`);

        return this.mapToClaimInfo(updated);
    }

    /**
     * Process confirmed rewards into credits (batch job)
     * 
     * WHY: Can be run as a cron job to auto-credit confirmed rewards.
     */
    async processConfirmedRewards(): Promise<{ processed: number; failed: number }> {
        const confirmedClaims = await this.prisma.rewardClaim.findMany({
            where: { status: 'CONFIRMED' },
            take: 100,
        });

        let processed = 0;
        let failed = 0;

        for (const claim of confirmedClaims) {
            try {
                await this.creditToWallet(claim.id);
                processed++;
            } catch (error) {
                this.logger.error(`Failed to credit reward ${claim.id}: ${error.message}`);
                failed++;
            }
        }

        return { processed, failed };
    }

    /**
     * Handle network postback (callback from ad network)
     * 
     * WHY: Ad networks call this endpoint when a conversion is confirmed.
     * This is the server-side validation that prevents fake rewards.
     */
    async handleNetworkPostback(
        networkName: string,
        transactionId: string,
        userId: string,
        payout: number,
        postbackData: any,
    ): Promise<{ status: string; rewardClaimId?: string }> {
        // Find existing claim by transaction ID or create new one
        let claim = await this.prisma.rewardClaim.findUnique({
            where: { externalTransactionId: transactionId },
        });

        if (claim) {
            // Update existing claim
            if (claim.status === 'PENDING' || claim.status === 'VALIDATING') {
                await this.confirmReward(claim.id, postbackData);
                await this.creditToWallet(claim.id);
                return { status: 'credited', rewardClaimId: claim.id };
            }
            return { status: 'already_processed', rewardClaimId: claim.id };
        }

        // Find network
        const network = await this.prisma.adNetwork.findUnique({
            where: { name: networkName },
        });

        if (!network) {
            this.logger.warn(`Unknown network: ${networkName}`);
            return { status: 'unknown_network' };
        }

        // Calculate split
        const platformCut = payout * parseFloat(network.defaultPlatformSplit.toString());
        const userAmount = payout - platformCut;

        // Find or create a generic ad unit for this network
        let adUnit = await this.prisma.adUnit.findFirst({
            where: { networkId: network.id, externalId: postbackData.offerId || 'generic' },
        });

        if (!adUnit) {
            adUnit = await this.prisma.adUnit.create({
                data: {
                    networkId: network.id,
                    externalId: postbackData.offerId || `${networkName}-generic`,
                    name: `${networkName} Offer`,
                    type: 'OFFER_WALL',
                    title: `${networkName} Offer`,
                    payoutAmount: new Decimal(payout),
                    userPayout: new Decimal(userAmount),
                    platformPayout: new Decimal(platformCut),
                },
            });
        }

        // Create new reward claim and immediately credit
        claim = await this.prisma.rewardClaim.create({
            data: {
                userId,
                adUnitId: adUnit.id,
                networkId: network.id,
                externalTransactionId: transactionId,
                sessionId: `postback-${transactionId}`,
                grossAmount: new Decimal(payout),
                platformCut: new Decimal(platformCut),
                userAmount: new Decimal(userAmount),
                status: 'CONFIRMED',
                confirmedAt: new Date(),
                networkPostbackData: postbackData,
            },
        });

        await this.creditToWallet(claim.id);

        this.logger.log(`Postback processed: user=${userId}, amount=${userAmount}, transactionId=${transactionId}`);

        return { status: 'credited', rewardClaimId: claim.id };
    }

    /**
     * Get user's reward summary with full transparency
     * 
     * WHY: Users see exactly what they've earned, what's pending, and platform cut.
     */
    async getUserRewardSummary(userId: string): Promise<RewardSummary> {
        const now = new Date();
        const todayStart = new Date(now);
        todayStart.setHours(0, 0, 0, 0);

        const weekStart = new Date(now);
        weekStart.setDate(weekStart.getDate() - 7);

        const monthStart = new Date(now);
        monthStart.setMonth(monthStart.getMonth() - 1);

        // Get all claims
        const claims = await this.prisma.rewardClaim.findMany({
            where: { userId },
        });

        // Calculate summaries
        const credited = claims.filter(c => c.status === 'CREDITED');
        const pending = claims.filter(c => ['PENDING', 'VALIDATING', 'CONFIRMED'].includes(c.status));
        const rejected = claims.filter(c => ['REJECTED', 'CLAWED_BACK'].includes(c.status));

        const sumUserAmount = (arr: any[]) => 
            arr.reduce((sum, c) => sum + parseFloat(c.userAmount.toString()), 0);

        const todayCredited = credited.filter(c => c.creditedAt && c.creditedAt >= todayStart);
        const weekCredited = credited.filter(c => c.creditedAt && c.creditedAt >= weekStart);
        const monthCredited = credited.filter(c => c.creditedAt && c.creditedAt >= monthStart);

        return {
            available: sumUserAmount(credited),
            pending: sumUserAmount(pending),
            lifetime: sumUserAmount(credited),
            todayEarned: sumUserAmount(todayCredited),
            thisWeekEarned: sumUserAmount(weekCredited),
            thisMonthEarned: sumUserAmount(monthCredited),
            pendingClaims: pending.length,
            totalClaims: claims.length,
            rejectedClaims: rejected.length,
        };
    }

    /**
     * Get user's reward history with transparency
     */
    async getUserRewardHistory(
        userId: string,
        status?: RewardStatus,
        page = 1,
        limit = 20,
    ): Promise<{ claims: RewardClaimInfo[]; total: number; page: number; pages: number }> {
        const where: any = { userId };
        if (status) where.status = status;

        const [claims, total] = await Promise.all([
            this.prisma.rewardClaim.findMany({
                where,
                include: { adUnit: true, network: true },
                orderBy: { createdAt: 'desc' },
                skip: (page - 1) * limit,
                take: limit,
            }),
            this.prisma.rewardClaim.count({ where }),
        ]);

        return {
            claims: claims.map(c => this.mapToClaimInfo(c)),
            total,
            page,
            pages: Math.ceil(total / limit),
        };
    }

    /**
     * Get claim by ID with full details
     */
    async getClaimDetails(claimId: string, userId?: string): Promise<RewardClaimInfo> {
        const where: any = { id: claimId };
        if (userId) where.userId = userId;

        const claim = await this.prisma.rewardClaim.findFirst({
            where,
            include: { adUnit: true, network: true },
        });

        if (!claim) {
            throw new NotFoundException('Reward claim not found');
        }

        return this.mapToClaimInfo(claim);
    }

    private mapToClaimInfo(claim: any): RewardClaimInfo {
        return {
            id: claim.id,
            userId: claim.userId,
            grossAmount: parseFloat(claim.grossAmount.toString()),
            platformCut: parseFloat(claim.platformCut.toString()),
            userAmount: parseFloat(claim.userAmount.toString()),
            status: claim.status as RewardStatus,
            pendingAt: claim.pendingAt,
            confirmedAt: claim.confirmedAt,
            creditedAt: claim.creditedAt,
            rejectedAt: claim.rejectedAt,
            rejectionReason: claim.rejectionReason,
            adUnitName: claim.adUnit?.title,
            networkName: claim.network?.displayName,
        };
    }
}
