/**
 * Ads Controller
 * 
 * API endpoints for the ad monetization system.
 * 
 * WHY: These endpoints follow ad network best practices:
 * 1. Clear separation of view/click/completion tracking
 * 2. Server-side validation before any rewards
 * 3. Transparent earnings display
 * 4. Compliance-friendly responses with disclaimers
 */

import {
    Controller,
    Get,
    Post,
    Body,
    Query,
    Param,
    Ip,
    Headers,
    Req,
    HttpCode,
    HttpStatus,
    BadRequestException,
} from '@nestjs/common';
import { AdEventService } from './services/ad-event.service';
import { RewardLifecycleService } from './services/reward-lifecycle.service';
import { RateLimitingService } from './services/rate-limiting.service';
import { AdFraudService } from './services/ad-fraud.service';
import { AdNetworkRegistry } from './adapters/network-registry';
import { CurrentUser, Public } from '../auth/decorators';
import { AdEventType } from './types';
import {
    StartAdSessionDto,
    RecordAdClickDto,
    RecordAdCompletionDto,
    GetAdUnitsQueryDto,
    GetRewardHistoryQueryDto,
    AdDisplayResponseDto,
    RewardSummaryResponseDto,
    EarningsTransparencyResponseDto,
} from './dto';

@Controller('ads')
export class AdsController {
    constructor(
        private adEventService: AdEventService,
        private rewardLifecycleService: RewardLifecycleService,
        private rateLimitingService: RateLimitingService,
        private fraudService: AdFraudService,
        private networkRegistry: AdNetworkRegistry,
    ) {}

    // ==================== User-Facing Endpoints ====================

    /**
     * GET /ads/units - Get available ad units
     * 
     * WHY: Returns ad units with compliance elements (disclaimers, sponsor labels).
     * Essential for showing users what they can earn and setting expectations.
     */
    @Get('units')
    async getAvailableAdUnits(
        @CurrentUser('id') userId: string,
        @Query() query: GetAdUnitsQueryDto,
    ) {
        const adUnits = await this.adEventService.getAvailableAdUnits(
            userId,
            query.category,
            query.type,
        );

        return {
            adUnits,
            disclaimer: 'All offers are sponsored. Complete only if genuinely interested.',
            termsUrl: '/terms',
        };
    }

    /**
     * POST /ads/start - Start an ad session (triggers AD_VIEW)
     * 
     * WHY: First step in the ad lifecycle. Creates session and records view.
     * Returns tracking URL for user to complete the offer.
     */
    @Post('start')
    async startAdSession(
        @CurrentUser('id') userId: string,
        @Body() dto: StartAdSessionDto,
        @Ip() ipAddress: string,
        @Headers('user-agent') userAgent: string,
    ): Promise<AdDisplayResponseDto> {
        const result = await this.adEventService.startAdSession(
            userId,
            dto.adUnitId,
            ipAddress,
            dto.deviceFingerprint,
            userAgent,
        );

        return result as AdDisplayResponseDto;
    }

    /**
     * POST /ads/click - Record ad click (triggers AD_CLICK)
     * 
     * WHY: Tracks when user clicks to complete offer.
     * Validates timing to detect bot behavior.
     */
    @Post('click')
    async recordAdClick(
        @CurrentUser('id') userId: string,
        @Body() dto: RecordAdClickDto,
        @Ip() ipAddress: string,
        @Headers('user-agent') userAgent: string,
    ) {
        const result = await this.adEventService.recordClick({
            userId,
            adUnitId: dto.adUnitId,
            sessionId: dto.sessionId,
            eventType: AdEventType.AD_CLICK,
            viewDuration: dto.viewDuration,
            ipAddress,
            deviceFingerprint: dto.deviceFingerprint,
            userAgent,
        });

        return {
            success: result.isValid,
            fraudScore: result.fraudScore,
            reason: result.reason,
        };
    }

    /**
     * POST /ads/complete - Record ad completion (triggers AD_COMPLETION)
     * 
     * WHY: Final step - user completed the required action.
     * Creates pending reward claim if valid.
     */
    @Post('complete')
    async recordAdCompletion(
        @CurrentUser('id') userId: string,
        @Body() dto: RecordAdCompletionDto,
        @Ip() ipAddress: string,
        @Headers('user-agent') userAgent: string,
    ) {
        const result = await this.adEventService.recordCompletion({
            userId,
            adUnitId: dto.adUnitId,
            sessionId: dto.sessionId,
            eventType: AdEventType.AD_COMPLETION,
            ipAddress,
            deviceFingerprint: dto.deviceFingerprint,
            userAgent,
        });

        return {
            success: true,
            isValid: result.isValid,
            fraudScore: result.fraudScore,
            rewardClaimId: result.rewardClaimId,
            pendingAmount: result.pendingAmount,
            reason: result.reason,
            message: result.isValid 
                ? 'Completion recorded. Reward pending verification.'
                : 'Completion recorded but flagged for review.',
        };
    }

    // ==================== Rewards & Earnings ====================

    /**
     * GET /ads/earnings - Get user's earning summary
     * 
     * WHY: Shows transparent breakdown of pending, confirmed, and paid earnings.
     * Users need to understand their balance status.
     */
    @Get('earnings')
    async getEarningSummary(
        @CurrentUser('id') userId: string,
    ): Promise<RewardSummaryResponseDto> {
        const summary = await this.rewardLifecycleService.getUserRewardSummary(userId);

        return {
            ...summary,
            // Transparency: Always show the platform split
            platformCutPercent: 30,
            userSharePercent: 70,
        };
    }

    /**
     * GET /ads/earnings/transparency - Explain how earnings work
     * 
     * WHY: Ad policy compliance requires clear disclosure of how
     * rewards are calculated. This builds user trust.
     */
    @Get('earnings/transparency')
    getEarningsTransparency(): EarningsTransparencyResponseDto {
        return {
            example: {
                advertiserPays: 100,
                platformCut: 30,
                platformCutPercent: '30%',
                youReceive: 70,
                youReceivePercent: '70%',
            },
            disclosure: `
                When you complete sponsored offers, advertisers pay for your action.
                We share 70% of this payment with you as credits.
                The remaining 30% covers platform operations, fraud prevention, and development.
                
                All earnings are subject to:
                - Verification by the ad network (usually instant, sometimes up to 24 hours)
                - Fraud checks to protect the platform
                - Our Terms of Service
                
                Pending earnings may be rejected if:
                - The advertiser reports the action as invalid
                - Fraud is detected
                - Terms of Service are violated
            `.trim(),
        };
    }

    /**
     * GET /ads/rewards - Get reward history
     * 
     * WHY: Users should see all their rewards with status.
     * Shows pending, confirmed, credited, and rejected claims.
     */
    @Get('rewards')
    async getRewardHistory(
        @CurrentUser('id') userId: string,
        @Query() query: GetRewardHistoryQueryDto,
    ) {
        return this.rewardLifecycleService.getUserRewardHistory(
            userId,
            query.status,
            query.page,
            query.limit,
        );
    }

    /**
     * GET /ads/rewards/:id - Get specific reward claim details
     */
    @Get('rewards/:id')
    async getRewardDetails(
        @CurrentUser('id') userId: string,
        @Param('id') claimId: string,
    ) {
        return this.rewardLifecycleService.getClaimDetails(claimId, userId);
    }

    // ==================== Rate Limits ====================

    /**
     * GET /ads/limits - Get current rate limit status
     * 
     * WHY: Users should know their limits before starting offers.
     * Prevents frustration from hitting limits unexpectedly.
     */
    @Get('limits')
    async getRateLimitStatus(
        @CurrentUser('id') userId: string,
    ) {
        return this.rateLimitingService.getUserRateLimitStatus(userId);
    }

    // ==================== Postback Endpoints (Public, from Ad Networks) ====================

    /**
     * GET /ads/postback/:network - Handle GET postback from ad network
     * 
     * WHY: CPA networks send postbacks when a user completes an offer.
     * This is server-to-server - the only way to confirm real completions.
     * 
     * IMPORTANT: This is a PUBLIC endpoint (no auth required).
     * Security is via signature verification.
     */
    @Public()
    @Get('postback/:network')
    @HttpCode(HttpStatus.OK)
    async handlePostbackGet(
        @Param('network') network: string,
        @Query('subId') subId: string,
        @Query('sub_id') subIdAlt: string,
        @Query('user_id') userId: string,
        @Query('transactionId') transactionId: string,
        @Query('transaction_id') transactionIdAlt: string,
        @Query('payout') payout: string,
        @Query('amount') amount: string,
        @Query('signature') signature: string,
        @Query('sig') sigAlt: string,
        @Query() allParams: Record<string, any>,
        @Ip() ipAddress: string,
    ) {
        // Normalize parameters (different networks use different names)
        const normalizedSubId = subId || subIdAlt || userId || allParams.subid;
        const normalizedTransactionId = transactionId || transactionIdAlt || allParams.trans_id || allParams.lead_id;
        const normalizedPayout = parseFloat(payout || amount || allParams.points || '0');
        const normalizedSignature = signature || sigAlt || allParams.hash;

        if (!normalizedSubId || !normalizedTransactionId) {
            return { status: 'error', message: 'Missing required parameters' };
        }

        const result = await this.rewardLifecycleService.handleNetworkPostback(
            network,
            normalizedTransactionId,
            normalizedSubId,
            normalizedPayout,
            { ...allParams, signature: normalizedSignature, ipAddress },
        );

        // Return simple response for ad networks
        return { status: result.status, message: 'OK' };
    }

    /**
     * POST /ads/postback/:network - Handle POST postback from ad network
     */
    @Public()
    @Post('postback/:network')
    @HttpCode(HttpStatus.OK)
    async handlePostbackPost(
        @Param('network') network: string,
        @Body() body: any,
        @Headers('x-signature') headerSignature: string,
        @Ip() ipAddress: string,
    ) {
        const subId = body.subId || body.sub_id || body.user_id || body.subid;
        const transactionId = body.transactionId || body.transaction_id || body.trans_id;
        const payout = parseFloat(body.payout || body.amount || '0');
        const signature = body.signature || body.sig || headerSignature;

        if (!subId || !transactionId) {
            return { status: 'error', message: 'Missing required parameters' };
        }

        const result = await this.rewardLifecycleService.handleNetworkPostback(
            network,
            transactionId,
            subId,
            payout,
            { ...body, signature, ipAddress },
        );

        return { status: result.status, message: 'OK' };
    }

    // ==================== Admin Endpoints ====================

    /**
     * GET /ads/admin/networks - Get all registered networks (Admin only)
     */
    @Get('admin/networks')
    async getRegisteredNetworks() {
        return {
            networks: this.networkRegistry.getRegisteredNetworks(),
        };
    }

    /**
     * POST /ads/admin/rewards/:id/confirm - Manually confirm a reward (Admin only)
     */
    @Post('admin/rewards/:id/confirm')
    async adminConfirmReward(@Param('id') claimId: string) {
        await this.rewardLifecycleService.confirmReward(claimId);
        await this.rewardLifecycleService.creditToWallet(claimId);
        return { success: true, message: 'Reward confirmed and credited' };
    }

    /**
     * POST /ads/admin/rewards/:id/reject - Reject a reward (Admin only)
     */
    @Post('admin/rewards/:id/reject')
    async adminRejectReward(
        @Param('id') claimId: string,
        @Body('reason') reason: string,
    ) {
        await this.rewardLifecycleService.rejectReward(claimId, reason);
        return { success: true, message: 'Reward rejected' };
    }

    /**
     * POST /ads/admin/rewards/:id/clawback - Claw back a credited reward (Admin only)
     */
    @Post('admin/rewards/:id/clawback')
    async adminClawbackReward(
        @Param('id') claimId: string,
        @Body('reason') reason: string,
    ) {
        await this.rewardLifecycleService.clawBackReward(claimId, reason);
        return { success: true, message: 'Reward clawed back' };
    }

    /**
     * POST /ads/admin/process-confirmed - Process all confirmed rewards (Admin only)
     */
    @Post('admin/process-confirmed')
    async processConfirmedRewards() {
        const result = await this.rewardLifecycleService.processConfirmedRewards();
        return {
            success: true,
            processed: result.processed,
            failed: result.failed,
        };
    }

    /**
     * POST /ads/admin/cleanup-rate-limits - Clean up old rate limit entries (Admin only)
     */
    @Post('admin/cleanup-rate-limits')
    async cleanupRateLimits() {
        const cleaned = await this.rateLimitingService.cleanupOldEntries();
        return { success: true, cleaned };
    }
}
