/**
 * Analytics Controller
 * 
 * API endpoints for traffic analytics, admin dashboard, and trust/transparency.
 */

import {
    Controller,
    Get,
    Post,
    Body,
    Query,
    Param,
    UseGuards,
    Ip,
    Headers,
    BadRequestException,
} from '@nestjs/common';
import { TrafficAnalyticsService } from './traffic-analytics.service';
import { TrafficQualityService } from './traffic-quality.service';
import { AdminAnalyticsService } from './admin-analytics.service';
import { TrustService } from './trust.service';
import { CurrentUser, Public, Roles } from '../auth/decorators';
import { RolesGuard } from '../auth/guards';

@Controller('analytics')
export class AnalyticsController {
    constructor(
        private trafficAnalytics: TrafficAnalyticsService,
        private trafficQuality: TrafficQualityService,
        private adminAnalytics: AdminAnalyticsService,
        private trustService: TrustService,
    ) {}

    // ==================== PUBLIC ENDPOINTS ====================

    /**
     * Record a page view (called from frontend)
     */
    @Public()
    @Post('pageview')
    async recordPageView(
        @Body() body: {
            pagePath: string;
            pageType: 'home' | 'earn' | 'marketplace' | 'listing' | 'offer' | 'dashboard' | 'wallet';
            sessionId?: string;
            referrer?: string;
            deviceFingerprint?: string;
        },
        @Ip() ipAddress: string,
        @Headers('user-agent') userAgent: string,
        @CurrentUser('id') userId?: string,
    ) {
        return this.trafficAnalytics.recordPageView({
            pagePath: body.pagePath,
            pageType: body.pageType,
            userId,
            sessionId: body.sessionId,
            ipAddress,
            deviceFingerprint: body.deviceFingerprint,
            userAgent,
            referrer: body.referrer,
        });
    }

    /**
     * Update page view with engagement data (called on page exit)
     */
    @Public()
    @Post('pageview/:id/update')
    async updatePageView(
        @Param('id') pageViewId: string,
        @Body() body: {
            timeOnPage?: number;
            scrollDepth?: number;
            clickCount?: number;
        },
    ) {
        await this.trafficAnalytics.updatePageView({
            pageViewId,
            timeOnPage: body.timeOnPage,
            scrollDepth: body.scrollDepth,
            clickCount: body.clickCount,
        });
        return { success: true };
    }

    // ==================== ADMIN ENDPOINTS ====================

    /**
     * Get earnings dashboard
     */
    @Get('admin/earnings')
    @UseGuards(RolesGuard)
    @Roles('ADMIN')
    async getEarningsDashboard() {
        return this.adminAnalytics.getEarningsDashboard();
    }

    /**
     * Get fraud alerts
     */
    @Get('admin/fraud-alerts')
    @UseGuards(RolesGuard)
    @Roles('ADMIN')
    async getFraudAlerts() {
        return this.adminAnalytics.getFraudAlerts();
    }

    /**
     * Get network performance comparison
     */
    @Get('admin/networks')
    @UseGuards(RolesGuard)
    @Roles('ADMIN')
    async getNetworkPerformance(@Query('days') days?: string) {
        return this.adminAnalytics.getNetworkPerformance(parseInt(days || '7'));
    }

    /**
     * Get traffic quality overview
     */
    @Get('admin/traffic-quality')
    @UseGuards(RolesGuard)
    @Roles('ADMIN')
    async getTrafficQualityOverview() {
        return this.adminAnalytics.getTrafficQualityOverview();
    }

    /**
     * Get conversion funnel
     */
    @Get('admin/funnel')
    @UseGuards(RolesGuard)
    @Roles('ADMIN')
    async getConversionFunnel(
        @Query('period') period: 'day' | 'week' | 'month' = 'week',
        @Query('networkId') networkId?: string,
    ) {
        return this.trafficAnalytics.getConversionFunnel(period, networkId);
    }

    /**
     * Get impressions vs rewards ratio
     */
    @Get('admin/impressions-ratio')
    @UseGuards(RolesGuard)
    @Roles('ADMIN')
    async getImpressionsRatio(@Query('days') days?: string, @Query('networkId') networkId?: string) {
        const daysNum = parseInt(days || '7');
        const startDate = new Date();
        startDate.setDate(startDate.getDate() - daysNum);
        return this.trafficAnalytics.getImpressionsRewardsRatio(startDate, new Date(), networkId);
    }

    /**
     * Get suspicious patterns
     */
    @Get('admin/suspicious-patterns')
    @UseGuards(RolesGuard)
    @Roles('ADMIN')
    async getSuspiciousPatterns(@Query('limit') limit?: string) {
        return this.trafficQuality.getSuspiciousPatterns(parseInt(limit || '50'));
    }

    /**
     * Block an identifier
     */
    @Post('admin/block')
    @UseGuards(RolesGuard)
    @Roles('ADMIN')
    async blockIdentifier(
        @Body() body: { identifier: string; type: 'ip' | 'device' | 'user'; reason: string },
        @CurrentUser('id') adminId: string,
    ) {
        if (!body.identifier || !body.type || !body.reason) {
            throw new BadRequestException('identifier, type, and reason are required');
        }
        await this.trafficQuality.blockIdentifier(body.identifier, body.type, body.reason, adminId);
        return { success: true, message: `${body.type} blocked successfully` };
    }

    /**
     * Get traffic overview
     */
    @Get('admin/traffic')
    @UseGuards(RolesGuard)
    @Roles('ADMIN')
    async getTrafficOverview(@Query('days') days?: string) {
        return this.trafficAnalytics.getTrafficOverview(parseInt(days || '7'));
    }

    /**
     * Get compliance report for ad network review
     */
    @Get('admin/compliance')
    @UseGuards(RolesGuard)
    @Roles('ADMIN')
    async getComplianceReport() {
        return this.adminAnalytics.getComplianceReport();
    }

    /**
     * Trigger daily analytics aggregation (can be called by cron job)
     */
    @Post('admin/aggregate')
    @UseGuards(RolesGuard)
    @Roles('ADMIN')
    async aggregateDailyAnalytics(@Body() body: { date?: string; networkId?: string }) {
        const date = body.date ? new Date(body.date) : new Date();
        date.setDate(date.getDate() - 1); // Yesterday by default
        await this.trafficAnalytics.aggregateDailyAnalytics(date, body.networkId);
        return { success: true, message: `Analytics aggregated for ${date.toISOString().split('T')[0]}` };
    }

    // ==================== TRUST & TRANSPARENCY ENDPOINTS ====================

    /**
     * Get earnings disclaimers (public)
     */
    @Public()
    @Get('trust/disclaimers')
    getEarningsDisclaimers() {
        return this.trustService.getEarningsDisclaimers();
    }

    /**
     * Get reward status explanations (public)
     */
    @Public()
    @Get('trust/reward-statuses')
    getRewardStatusExplanations() {
        return this.trustService.getRewardStatusExplanations();
    }

    /**
     * Get platform policies (public)
     */
    @Public()
    @Get('trust/policies')
    getPlatformPolicies() {
        return this.trustService.getPlatformPolicies();
    }

    /**
     * Get offer disclaimer for specific offer type (public)
     */
    @Public()
    @Get('trust/offer-disclaimer/:type')
    getOfferDisclaimer(@Param('type') offerType: string) {
        return { disclaimer: this.trustService.getOfferDisclaimer(offerType) };
    }

    /**
     * Get user's transparent earnings (authenticated)
     */
    @Get('trust/my-earnings')
    async getMyTransparentEarnings(@CurrentUser('id') userId: string) {
        return this.trustService.getUserTransparentEarnings(userId);
    }

    /**
     * Get user's trust badges (authenticated)
     */
    @Get('trust/my-badges')
    async getMyTrustBadges(@CurrentUser('id') userId: string) {
        return this.trustService.getUserTrustBadges(userId);
    }
}
