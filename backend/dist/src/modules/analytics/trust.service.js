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
exports.TrustService = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("../../common/prisma.service");
let TrustService = class TrustService {
    prisma;
    constructor(prisma) {
        this.prisma = prisma;
    }
    getEarningsDisclaimers() {
        return [
            {
                title: 'Earnings Are Not Guaranteed',
                content: 'Credits are earned by completing sponsored offers. The amount you earn depends on the offers you complete and their current payout rates. Payouts may vary and are subject to advertiser terms.',
            },
            {
                title: 'Verification Required',
                content: 'All completed offers are verified by our advertising partners. Rewards are credited only after successful verification, which typically takes 1-72 hours depending on the offer type.',
            },
            {
                title: 'Complete Offers Honestly',
                content: 'Only complete offers if you are genuinely interested. Fraudulent completions (using fake information, VPNs, or multiple accounts) will result in reward rejection and possible account suspension.',
            },
            {
                title: 'Platform Fee',
                content: 'A 30% platform fee is applied to all earnings to maintain the service. The remaining 70% is credited to your account. This split is shown transparently for each offer.',
            },
            {
                title: 'Withdrawal Terms',
                content: 'Withdrawals require a minimum balance and are processed within 1-5 business days. We reserve the right to review withdrawals for fraud prevention.',
            },
        ];
    }
    getRewardStatusExplanations() {
        return [
            {
                status: 'PENDING',
                title: 'Pending Verification',
                description: 'Your completion has been recorded and is waiting for initial verification. This is normal and happens for all offer completions.',
                estimatedTime: '1-24 hours',
                userAction: null,
            },
            {
                status: 'VALIDATING',
                title: 'Being Validated',
                description: 'The advertising partner is confirming your completion. This may take longer for high-value offers like app installs.',
                estimatedTime: '24-72 hours',
                userAction: null,
            },
            {
                status: 'CONFIRMED',
                title: 'Confirmed',
                description: 'Your reward has been verified by the advertiser. Credits will be added to your balance shortly.',
                estimatedTime: 'Within 1 hour',
                userAction: null,
            },
            {
                status: 'CREDITED',
                title: 'Credited',
                description: 'Credits have been added to your wallet balance. You can now use them or request a withdrawal.',
                estimatedTime: 'Complete',
                userAction: null,
            },
            {
                status: 'REJECTED',
                title: 'Not Approved',
                description: 'The advertiser could not verify your completion. This can happen if the offer requirements were not fully met, or if suspicious activity was detected.',
                estimatedTime: 'N/A',
                userAction: 'Contact support if you believe this is an error.',
            },
            {
                status: 'CLAWED_BACK',
                title: 'Reversed',
                description: 'This reward was reversed after being credited. This typically happens when an advertiser reports fraud or when an action was later cancelled (e.g., subscription cancelled within trial).',
                estimatedTime: 'N/A',
                userAction: 'Review your completion history to avoid future reversals.',
            },
        ];
    }
    async getUserTransparentEarnings(userId) {
        const wallet = await this.prisma.wallet.findUnique({
            where: { userId },
        });
        const pendingRewards = await this.prisma.rewardClaim.aggregate({
            where: {
                userId,
                status: { in: ['PENDING', 'VALIDATING'] },
            },
            _sum: { userAmount: true },
            _count: true,
        });
        const confirmedRewards = await this.prisma.rewardClaim.aggregate({
            where: {
                userId,
                status: 'CONFIRMED',
            },
            _sum: { userAmount: true },
        });
        const allTimeRewards = await this.prisma.rewardClaim.aggregate({
            where: {
                userId,
                status: 'CREDITED',
            },
            _sum: { grossAmount: true, platformCut: true, userAmount: true },
        });
        const grossAmount = parseFloat(allTimeRewards._sum.grossAmount?.toString() || '0');
        const platformFee = parseFloat(allTimeRewards._sum.platformCut?.toString() || '0');
        const yourEarnings = parseFloat(allTimeRewards._sum.userAmount?.toString() || '0');
        const platformFeePercent = grossAmount > 0 ? Math.round((platformFee / grossAmount) * 100) : 30;
        const oldestPending = await this.prisma.rewardClaim.findFirst({
            where: { userId, status: 'PENDING' },
            orderBy: { pendingAt: 'asc' },
        });
        let estimatedPendingTime = 'No pending rewards';
        if (oldestPending) {
            const hoursWaiting = Math.floor((Date.now() - oldestPending.pendingAt.getTime()) / (1000 * 60 * 60));
            if (hoursWaiting < 24) {
                estimatedPendingTime = `Up to ${24 - hoursWaiting} hours remaining`;
            }
            else {
                estimatedPendingTime = 'Within 48 hours (awaiting advertiser confirmation)';
            }
        }
        return {
            pendingRewards: parseFloat(pendingRewards._sum.userAmount?.toString() || '0'),
            confirmedRewards: parseFloat(confirmedRewards._sum.userAmount?.toString() || '0'),
            creditedBalance: parseFloat(wallet?.creditsBalance.toString() || '0'),
            estimatedPendingTime,
            earningsBreakdown: {
                grossAmount,
                platformFee,
                platformFeePercent,
                yourEarnings,
            },
        };
    }
    getOfferDisclaimer(offerType) {
        const disclaimers = {
            SURVEY: 'This is a sponsored survey. Answer honestly to earn credits. Fraudulent or random responses may result in rejection.',
            APP_INSTALL: 'This is a sponsored app download. Install and reach the required level to earn credits. Uninstalling before completion will result in rejection.',
            VIDEO_REWARD: 'This is a sponsored video. Watch completely without skipping to earn credits.',
            OFFER_WALL: 'This is a sponsored offer. Complete all required steps as described to earn credits.',
            default: 'This is a sponsored offer. Complete the required action honestly to earn credits. Your completion will be verified by the advertiser.',
        };
        return disclaimers[offerType] || disclaimers.default;
    }
    getPlatformPolicies() {
        return {
            noGuaranteedIncome: 'We do not guarantee any specific level of earnings. The amount you earn depends entirely on the offers you choose to complete and their verification by advertisers.',
            fraudPrevention: 'We actively monitor for fraudulent activity including multiple accounts, VPN usage, and automated completions. Violations result in immediate account suspension and forfeiture of earnings.',
            rewardTiming: 'Rewards are not instant. All completions go through a verification process that typically takes 1-72 hours. High-value offers may take longer.',
            withdrawalPolicy: 'Minimum withdrawal is 500 credits. Withdrawals are processed within 1-5 business days and may be delayed for fraud review.',
            accountTermination: 'We reserve the right to terminate accounts that violate our terms of service. This includes fraudulent activity, abuse of the platform, or violation of advertiser terms.',
        };
    }
    async getUserTrustBadges(userId) {
        const user = await this.prisma.user.findUnique({
            where: { id: userId },
            include: { wallet: true },
        });
        if (!user)
            return [];
        const completedOffers = await this.prisma.offerCompletion.count({
            where: { userId, status: 'APPROVED' },
        });
        const rejectedOffers = await this.prisma.offerCompletion.count({
            where: { userId, status: 'REJECTED' },
        });
        const accountAgeMonths = Math.floor((Date.now() - user.createdAt.getTime()) / (1000 * 60 * 60 * 24 * 30));
        return [
            {
                badge: 'verified_email',
                title: 'Verified Email',
                description: 'Email address has been verified',
                earned: user.emailVerified,
            },
            {
                badge: 'first_reward',
                title: 'First Reward',
                description: 'Completed your first offer',
                earned: completedOffers > 0,
            },
            {
                badge: 'consistent_earner',
                title: 'Consistent Earner',
                description: 'Completed 10+ offers successfully',
                earned: completedOffers >= 10,
            },
            {
                badge: 'trusted_user',
                title: 'Trusted User',
                description: 'High approval rate with no fraud flags',
                earned: completedOffers >= 5 && rejectedOffers === 0,
            },
            {
                badge: 'long_term_member',
                title: 'Long Term Member',
                description: 'Account older than 3 months',
                earned: accountAgeMonths >= 3,
            },
        ];
    }
};
exports.TrustService = TrustService;
exports.TrustService = TrustService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], TrustService);
//# sourceMappingURL=trust.service.js.map