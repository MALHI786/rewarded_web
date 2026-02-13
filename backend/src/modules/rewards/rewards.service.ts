import {
    Injectable,
    NotFoundException,
    BadRequestException,
    Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Decimal } from '@prisma/client/runtime/library';
import { PrismaService } from '../../common/prisma.service';
import { FraudService } from '../fraud/fraud.service';
import { WalletService } from '../wallet/wallet.service';

interface RewardSplit {
    userCredits: number;
    platformRevenue: number;
    totalPayout: number;
}

interface PostbackData {
    subId: string;
    offerId?: string;
    transactionId: string;
    payout: number;
    status?: string;
    signature?: string;
    ipAddress?: string;
    userAgent?: string;
}

@Injectable()
export class RewardsService {
    private readonly logger = new Logger(RewardsService.name);
    private readonly platformCommission: number;

    constructor(
        private prisma: PrismaService,
        private configService: ConfigService,
        private fraudService: FraudService,
        private walletService: WalletService,
    ) {
        this.platformCommission = parseFloat(
            this.configService.get('PLATFORM_COMMISSION', '0.30'),
        );
    }

    /**
     * Calculate the 70/30 reward split
     */
    calculateRewardSplit(advertiserPayout: number): RewardSplit {
        const platformRevenue = advertiserPayout * this.platformCommission;
        const userCredits = advertiserPayout - platformRevenue;

        return {
            userCredits: Math.round(userCredits * 100) / 100,
            platformRevenue: Math.round(platformRevenue * 100) / 100,
            totalPayout: advertiserPayout,
        };
    }

    /**
     * Get all active offers
     */
    async getOffers(category?: string, page = 1, limit = 20) {
        const where: any = { isActive: true };
        if (category) {
            where.category = category;
        }

        const [offers, total] = await Promise.all([
            this.prisma.offer.findMany({
                where,
                skip: (page - 1) * limit,
                take: limit,
                orderBy: { payoutUser: 'desc' },
            }),
            this.prisma.offer.count({ where }),
        ]);

        return {
            offers,
            pagination: {
                page,
                limit,
                total,
                pages: Math.ceil(total / limit),
            },
        };
    }

    /**
     * Get offer by ID
     */
    async getOffer(id: string) {
        const offer = await this.prisma.offer.findUnique({ where: { id } });
        if (!offer) {
            throw new NotFoundException('Offer not found');
        }
        return offer;
    }

    /**
     * Start an offer - generate tracking URL
     */
    async startOffer(
        userId: string,
        offerId: string,
        ipAddress: string,
        deviceFingerprint?: string,
        userAgent?: string,
    ) {
        const offer = await this.getOffer(offerId);

        // Check fraud limits
        const fraudCheck = await this.fraudService.checkOfferStartAllowed(
            userId,
            ipAddress,
            deviceFingerprint,
        );

        if (!fraudCheck.allowed) {
            throw new BadRequestException(fraudCheck.reason);
        }

        // Track device
        if (deviceFingerprint) {
            await this.fraudService.trackDevice(
                userId,
                deviceFingerprint,
                ipAddress,
                userAgent,
            );
        }

        // Generate tracking URL with user's subId
        const trackingUrl = `${offer.targetUrl}?subId=${userId}&offerId=${offer.externalId}`;

        return {
            trackingUrl,
            offer: {
                id: offer.id,
                title: offer.title,
                payout: offer.payoutUser,
                instructions: offer.instructions,
            },
        };
    }

    /**
     * Handle CPA network postback
     */
    async handlePostback(network: string, data: PostbackData) {
        this.logger.log(`Postback received from ${network}: ${JSON.stringify(data)}`);

        // 1. Verify postback signature (network-specific)
        const isValid = this.verifyPostbackSignature(network, data);
        if (!isValid) {
            this.logger.warn(`Invalid postback signature from ${network}`);
            throw new BadRequestException('Invalid postback signature');
        }

        // 2. Check for duplicate transaction
        const existingCompletion = await this.prisma.offerCompletion.findUnique({
            where: { transactionId: data.transactionId },
        });

        if (existingCompletion) {
            this.logger.log(`Duplicate postback: ${data.transactionId}`);
            return { status: 'duplicate', message: 'Transaction already processed' };
        }

        // 3. Find user
        const user = await this.prisma.user.findUnique({
            where: { id: data.subId },
            include: { wallet: true },
        });

        if (!user) {
            this.logger.warn(`User not found for postback: ${data.subId}`);
            return { status: 'error', message: 'User not found' };
        }

        // 4. Find or create offer
        let offer = await this.prisma.offer.findFirst({
            where: { externalId: data.offerId || 'unknown', network },
        });

        if (!offer) {
            // Create placeholder offer
            const split = this.calculateRewardSplit(data.payout);
            offer = await this.prisma.offer.create({
                data: {
                    externalId: data.offerId || `${network}-${Date.now()}`,
                    network,
                    title: `${network} Offer`,
                    targetUrl: '',
                    payoutAdvertiser: new Decimal(data.payout),
                    payoutUser: new Decimal(split.userCredits),
                    payoutPlatform: new Decimal(split.platformRevenue),
                },
            });
        }

        // 5. Run fraud checks
        const fraudResult = await this.fraudService.runPostbackFraudChecks(
            user.id,
            data.ipAddress,
            offer.id,
        );

        if (fraudResult.blocked) {
            this.logger.warn(
                `Postback blocked by fraud check: ${fraudResult.reason}`,
            );

            // Log the blocked completion
            await this.prisma.offerCompletion.create({
                data: {
                    userId: user.id,
                    offerId: offer.id,
                    transactionId: data.transactionId,
                    earnedCredits: new Decimal(0),
                    status: 'REJECTED',
                    ipAddress: data.ipAddress,
                    userAgent: data.userAgent,
                    postbackData: data as any,
                },
            });

            return {
                status: 'blocked',
                reason: fraudResult.reason,
            };
        }

        // 6. Calculate rewards
        const split = this.calculateRewardSplit(data.payout);

        // 7. Create completion record
        const completion = await this.prisma.offerCompletion.create({
            data: {
                userId: user.id,
                offerId: offer.id,
                transactionId: data.transactionId,
                earnedCredits: new Decimal(split.userCredits),
                status: fraudResult.requiresReview ? 'PENDING' : 'APPROVED',
                ipAddress: data.ipAddress,
                userAgent: data.userAgent,
                postbackData: data as any,
                verifiedAt: fraudResult.requiresReview ? null : new Date(),
            },
        });

        // 8. Credit user wallet (if approved immediately)
        if (!fraudResult.requiresReview) {
            await this.walletService.creditReward(
                user.id,
                split.userCredits,
                'offer_completion',
                completion.id,
                `Reward for completing offer: ${offer.title}`,
            );
        }

        this.logger.log(
            `Postback processed: User ${user.id} earned ${split.userCredits} credits`,
        );

        return {
            status: fraudResult.requiresReview ? 'pending_review' : 'success',
            credited: fraudResult.requiresReview ? 0 : split.userCredits,
        };
    }

    /**
     * Verify postback signature based on network
     */
    private verifyPostbackSignature(network: string, data: PostbackData): boolean {
        // Each CPA network has different signature verification
        // This is a simplified example - implement actual verification per network
        const secrets: Record<string, string> = {
            adgate: this.configService.get('ADGATE_SECRET', ''),
            offertoro: this.configService.get('OFFERTORO_SECRET', ''),
            cpalead: this.configService.get('CPALEAD_SECRET', ''),
        };

        const secret = secrets[network.toLowerCase()];

        // If no secret configured, allow in development
        if (!secret && this.configService.get('NODE_ENV') === 'development') {
            return true;
        }

        // In production, verify signature
        // Actual implementation depends on network's signature method
        if (data.signature) {
            // Example: Simple secret check
            return data.signature === secret;
        }

        return true; // Allow if no signature required
    }

    /**
     * Get user's reward history
     */
    async getUserRewardHistory(userId: string, page = 1, limit = 20) {
        const [completions, total] = await Promise.all([
            this.prisma.offerCompletion.findMany({
                where: { userId },
                include: { offer: true },
                orderBy: { completedAt: 'desc' },
                skip: (page - 1) * limit,
                take: limit,
            }),
            this.prisma.offerCompletion.count({ where: { userId } }),
        ]);

        return {
            completions,
            pagination: {
                page,
                limit,
                total,
                pages: Math.ceil(total / limit),
            },
        };
    }

    /**
     * Get user's earning statistics
     */
    async getUserStats(userId: string) {
        const [allCompletions, approvedCompletions] = await Promise.all([
            this.prisma.offerCompletion.findMany({
                where: { userId },
            }),
            this.prisma.offerCompletion.findMany({
                where: { userId, status: 'APPROVED' },
            }),
        ]);

        const totalEarned = approvedCompletions.reduce(
            (sum, c) => sum + parseFloat(c.earnedCredits.toString()),
            0,
        );

        const pendingEarnings = allCompletions
            .filter((c) => c.status === 'PENDING')
            .reduce((sum, c) => sum + parseFloat(c.earnedCredits.toString()), 0);

        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const todayCompletions = approvedCompletions.filter(
            (c) => c.completedAt >= today,
        );
        const todayEarned = todayCompletions.reduce(
            (sum, c) => sum + parseFloat(c.earnedCredits.toString()),
            0,
        );

        return {
            totalEarned,
            totalCompleted: allCompletions.length,
            totalApproved: approvedCompletions.length,
            totalPending: allCompletions.filter((c) => c.status === 'PENDING').length,
            pendingEarnings,
            todayEarned,
            todayCompletions: todayCompletions.length,
        };
    }
}
