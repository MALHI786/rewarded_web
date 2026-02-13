/**
 * Compliance Controller
 * 
 * Exposes compliance-related endpoints for:
 * - Production safety controls (admin only)
 * - User-facing notices and disclaimers
 * - Withdrawal compliance info
 */

import {
    Controller,
    Get,
    Post,
    Body,
    Param,
    UseGuards,
    Request,
    Query,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { Public } from '../auth/decorators/public.decorator';
import { ProductionSafetyService } from './production-safety.service';
import { ComplianceGuardsService } from './compliance-guards.service';
import { WithdrawalComplianceService } from './withdrawal-compliance.service';
import { CPAPostbackValidator, AdSenseComplianceService } from './network-compliance.service';
import { UserNoticesService } from './user-notices.service';

@Controller('compliance')
export class ComplianceController {
    constructor(
        private productionSafety: ProductionSafetyService,
        private complianceGuards: ComplianceGuardsService,
        private withdrawalCompliance: WithdrawalComplianceService,
        private cpaValidator: CPAPostbackValidator,
        private adSenseCompliance: AdSenseComplianceService,
        private userNotices: UserNoticesService,
    ) {}

    // ==================== PUBLIC NOTICES ====================

    /**
     * Get user-facing notices for a page
     */
    @Public()
    @Get('notices/:pageType')
    getNoticesForPage(@Param('pageType') pageType: string) {
        return this.userNotices.getNoticesForPage(pageType);
    }

    /**
     * Get legal disclaimers
     */
    @Public()
    @Get('disclaimers')
    getDisclaimers() {
        return this.userNotices.getLegalDisclaimers();
    }

    /**
     * Get critical notices (must-show warnings)
     */
    @Public()
    @Get('notices/critical')
    getCriticalNotices() {
        return this.userNotices.getCriticalNotices();
    }

    /**
     * Get short disclaimer for footer
     */
    @Public()
    @Get('disclaimer/short')
    getShortDisclaimer() {
        return { disclaimer: this.userNotices.getShortDisclaimer() };
    }

    // ==================== USER COMPLIANCE ====================

    /**
     * Get withdrawal eligibility for current user
     */
    @UseGuards(JwtAuthGuard)
    @Get('withdrawal/eligibility')
    async getWithdrawalEligibility(@Request() req: any) {
        return this.withdrawalCompliance.checkWithdrawalEligibility(req.user.id);
    }

    /**
     * Get fee breakdown for withdrawal amount
     */
    @UseGuards(JwtAuthGuard)
    @Get('withdrawal/fees')
    getWithdrawalFees(@Query('amount') amount: string) {
        return this.withdrawalCompliance.calculateFeeBreakdown(parseFloat(amount) || 0);
    }

    /**
     * Get reward delay info
     */
    @UseGuards(JwtAuthGuard)
    @Get('reward-delays')
    getRewardDelays() {
        return {
            AD_VIEW: this.complianceGuards.getRewardDelay('AD_VIEW'),
            OFFER_COMPLETION: this.complianceGuards.getRewardDelay('OFFER_COMPLETION'),
            REFERRAL: this.complianceGuards.getRewardDelay('REFERRAL'),
            SURVEY: this.complianceGuards.getRewardDelay('SURVEY'),
        };
    }

    /**
     * Get AdSense configuration (display-only mode)
     */
    @Public()
    @Get('adsense/config')
    getAdSenseConfig() {
        return this.adSenseCompliance.getAdSenseConfig();
    }

    /**
     * Get ad placements for a page
     */
    @Public()
    @Get('adsense/placements/:pageType')
    getAdPlacements(@Param('pageType') pageType: 'home' | 'earn' | 'marketplace' | 'listing') {
        return this.adSenseCompliance.getPageAdConfig(pageType);
    }

    // ==================== ADMIN SAFETY CONTROLS ====================

    /**
     * Get current safety status (admin)
     */
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles('ADMIN')
    @Get('admin/safety-status')
    async getSafetyStatus() {
        return this.productionSafety.getSafetyStatus();
    }

    /**
     * Check for suspicious activity (admin)
     */
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles('ADMIN')
    @Get('admin/suspicious-activity')
    async checkSuspiciousActivity() {
        return this.productionSafety.checkSuspiciousActivity();
    }

    /**
     * Kill switch: Disable ads (admin)
     */
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles('ADMIN')
    @Post('admin/disable-ads')
    async disableAds(
        @Request() req: any,
        @Body('reason') reason: string,
    ) {
        await this.productionSafety.disableAds(reason, req.user.id);
        return { success: true, message: 'Ads disabled' };
    }

    /**
     * Enable ads (admin)
     */
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles('ADMIN')
    @Post('admin/enable-ads')
    async enableAds(@Request() req: any) {
        await this.productionSafety.enableAds(req.user.id);
        return { success: true, message: 'Ads enabled' };
    }

    /**
     * Kill switch: Disable rewards (admin)
     */
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles('ADMIN')
    @Post('admin/disable-rewards')
    async disableRewards(
        @Request() req: any,
        @Body('reason') reason: string,
    ) {
        await this.productionSafety.disableRewards(reason, req.user.id);
        return { success: true, message: 'Rewards disabled' };
    }

    /**
     * Enable rewards (admin)
     */
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles('ADMIN')
    @Post('admin/enable-rewards')
    async enableRewards(@Request() req: any) {
        await this.productionSafety.enableRewards(req.user.id);
        return { success: true, message: 'Rewards enabled' };
    }

    /**
     * Kill switch: Disable withdrawals (admin)
     */
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles('ADMIN')
    @Post('admin/disable-withdrawals')
    async disableWithdrawals(
        @Request() req: any,
        @Body('reason') reason: string,
    ) {
        await this.productionSafety.disableWithdrawals(reason, req.user.id);
        return { success: true, message: 'Withdrawals disabled' };
    }

    /**
     * Enable withdrawals (admin)
     */
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles('ADMIN')
    @Post('admin/enable-withdrawals')
    async enableWithdrawals(@Request() req: any) {
        await this.productionSafety.enableWithdrawals(req.user.id);
        return { success: true, message: 'Withdrawals enabled' };
    }

    // ==================== CPA POSTBACK (NETWORK ONLY) ====================

    /**
     * CPA network postback endpoint
     * Note: In production, this should have IP whitelisting
     */
    @Public()
    @Get('postback/:network')
    async handlePostback(
        @Param('network') network: string,
        @Query() query: any,
    ) {
        const result = await this.cpaValidator.validatePostback(network, {
            subId: query.subId || query.sub_id || query.userId,
            transactionId: query.transactionId || query.transaction_id || query.txn,
            offerId: query.offerId || query.offer_id,
            payout: parseFloat(query.payout || query.amount || '0'),
            status: query.status,
            signature: query.signature || query.sig || query.hash,
            ip: query.ip,
            timestamp: query.timestamp,
        });

        if (result.valid) {
            return { status: 'ok', message: 'Postback received' };
        } else {
            return { status: 'error', message: result.reason };
        }
    }
}
