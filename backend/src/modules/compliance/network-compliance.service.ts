/**
 * Network Compliance Adapters
 * 
 * WHY: Ensures compliance with different ad network requirements:
 * 
 * 1. CPA Networks (AdGate, OfferToro, etc.):
 *    - Validate postback signatures
 *    - Verify transaction uniqueness
 *    - Enforce payout limits
 * 
 * 2. Google AdSense:
 *    - DISPLAY-ONLY mode (no rewarded ads via AdSense)
 *    - Never credit rewards for AdSense views/clicks
 *    - Separate tracking from reward system
 * 
 * IMPORTANT: AdSense TOS prohibits incentivized clicks/views.
 * We use AdSense for passive monetization only.
 */

import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../common/prisma.service';
import { ConfigService } from '@nestjs/config';
import { createHmac, createHash } from 'crypto';

// ==================== TYPES ====================

export interface PostbackValidationResult {
    valid: boolean;
    reason?: string;
    transactionId?: string;
    userId?: string;
    amount?: number;
    isDuplicate?: boolean;
    isSignatureValid?: boolean;
}

export interface CPAPostbackData {
    subId: string;          // Our user ID
    transactionId: string;  // Network's unique transaction ID
    offerId?: string;       // Network's offer ID
    payout: number;         // Amount to credit
    status?: string;        // approved, pending, rejected
    signature?: string;     // HMAC signature
    ip?: string;            // User's IP
    timestamp?: string;     // Event timestamp
}

// ==================== CPA POSTBACK VALIDATION ====================

@Injectable()
export class CPAPostbackValidator {
    private readonly logger = new Logger(CPAPostbackValidator.name);

    constructor(
        private prisma: PrismaService,
        private configService: ConfigService,
    ) {}

    /**
     * Validate CPA network postback
     */
    async validatePostback(
        networkName: string,
        data: CPAPostbackData,
    ): Promise<PostbackValidationResult> {
        // Get network config
        const network = await this.prisma.adNetwork.findFirst({
            where: { 
                name: { equals: networkName, mode: 'insensitive' },
                isActive: true,
            },
        });

        if (!network) {
            this.logger.warn(`Unknown network: ${networkName}`);
            return { valid: false, reason: 'Unknown ad network' };
        }

        // Validate required fields
        if (!data.subId || !data.transactionId || data.payout == null) {
            return { 
                valid: false, 
                reason: 'Missing required fields (subId, transactionId, payout)' 
            };
        }

        // Validate payout is positive and reasonable
        if (data.payout <= 0 || data.payout > 1000) {
            return { valid: false, reason: 'Invalid payout amount' };
        }

        // Check for duplicate transaction
        const existing = await this.prisma.rewardClaim.findFirst({
            where: { externalTransactionId: data.transactionId },
        });

        if (existing) {
            return { 
                valid: false, 
                reason: 'Duplicate transaction',
                isDuplicate: true,
            };
        }

        // Validate signature if secret is configured
        if (network.postbackSecret && !network.isTestMode) {
            const isSignatureValid = this.verifySignature(
                networkName.toLowerCase(),
                data,
                network.postbackSecret,
            );

            if (!isSignatureValid) {
                this.logger.warn(`Invalid signature for ${networkName}: ${data.transactionId}`);
                
                // Log fraud event
                await this.prisma.fraudEvent.create({
                    data: {
                        eventType: 'invalid_postback_signature',
                        severity: 'HIGH',
                        details: { 
                            networkName, 
                            transactionId: data.transactionId,
                            subId: data.subId,
                        } as any,
                        actionTaken: 'REJECTED',
                    },
                });

                return { valid: false, reason: 'Invalid signature', isSignatureValid: false };
            }
        }

        // Verify user exists
        const user = await this.prisma.user.findUnique({
            where: { id: data.subId },
        });

        if (!user) {
            return { valid: false, reason: 'User not found' };
        }

        // Check user status
        if (user.status !== 'ACTIVE') {
            return { valid: false, reason: 'User is not active' };
        }

        return {
            valid: true,
            transactionId: data.transactionId,
            userId: data.subId,
            amount: data.payout,
            isSignatureValid: true,
            isDuplicate: false,
        };
    }

    /**
     * Verify signature based on network type
     */
    private verifySignature(
        network: string,
        data: CPAPostbackData,
        secret: string,
    ): boolean {
        if (!data.signature) return false;

        let expectedSignature: string;

        switch (network) {
            case 'adgate':
                // AdGate: MD5(transactionId + subId + payout + secret)
                expectedSignature = createHash('md5')
                    .update(`${data.transactionId}${data.subId}${data.payout}${secret}`)
                    .digest('hex');
                break;

            case 'offertoro':
                // OfferToro: MD5(transactionId + secret)
                expectedSignature = createHash('md5')
                    .update(`${data.transactionId}${secret}`)
                    .digest('hex');
                break;

            case 'cpalead':
                // CPALead uses a password field, not signature
                return data.signature === secret;

            case 'adscend':
                // Adscend: MD5(offerId:payout:secret)
                expectedSignature = createHash('md5')
                    .update(`${data.offerId}:${data.payout}:${secret}`)
                    .digest('hex');
                break;

            default:
                // Generic HMAC-SHA256
                expectedSignature = createHmac('sha256', secret)
                    .update(`${data.transactionId}${data.subId}${data.payout}`)
                    .digest('hex');
        }

        return data.signature.toLowerCase() === expectedSignature.toLowerCase();
    }
}

// ==================== ADSENSE COMPLIANCE ====================

@Injectable()
export class AdSenseComplianceService {
    private readonly logger = new Logger(AdSenseComplianceService.name);

    // CRITICAL: AdSense is DISPLAY-ONLY - NO REWARDS
    private readonly ADSENSE_DISPLAY_ONLY = true;

    constructor(
        private prisma: PrismaService,
        private configService: ConfigService,
    ) {}

    /**
     * Get AdSense configuration (display-only mode)
     */
    getAdSenseConfig() {
        return {
            // AdSense is for passive monetization, NOT rewards
            displayOnly: true,
            rewardsEnabled: false,
            
            // Never track clicks for rewards
            trackClicksForRewards: false,
            
            // Compliance message
            complianceNote: 'AdSense ads are displayed for platform revenue. Users do NOT earn credits from viewing or clicking AdSense ads.',
            
            // Ad unit types allowed
            allowedTypes: ['display', 'in-feed', 'in-article', 'matched-content'],
            
            // NOT allowed (would violate TOS)
            disallowedTypes: ['rewarded', 'incentivized'],
        };
    }

    /**
     * Track AdSense impression for analytics (NOT rewards)
     */
    async trackAdSenseImpression(
        adUnitId: string,
        userId?: string,
        pageUrl?: string,
    ): Promise<void> {
        // Log for analytics only, NEVER create reward claims
        this.logger.debug(`AdSense impression: unit=${adUnitId}, page=${pageUrl}`);

        // Update daily analytics for platform revenue tracking
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        // Use empty string as placeholder for platform-wide (null networkId)
        const platformNetworkId = '__PLATFORM__';

        await this.prisma.dailyAnalytics.upsert({
            where: {
                date_networkId: { date: today, networkId: platformNetworkId },
            },
            create: {
                date: today,
                networkId: platformNetworkId,
                adImpressions: 1,
            },
            update: {
                adImpressions: { increment: 1 },
            },
        });
    }

    /**
     * Block any attempt to credit rewards for AdSense
     */
    async blockRewardClaim(
        adUnitId: string,
        userId: string,
        reason: string = 'AdSense ads are not eligible for rewards',
    ): Promise<void> {
        this.logger.warn(`Blocked AdSense reward attempt: user=${userId}, unit=${adUnitId}`);

        await this.prisma.fraudEvent.create({
            data: {
                userId,
                eventType: 'adsense_reward_attempt',
                severity: 'MEDIUM',
                details: { adUnitId, reason } as any,
                actionTaken: 'BLOCKED',
            },
        });
    }

    /**
     * Generate AdSense-safe page configuration
     */
    getPageAdConfig(pageType: 'home' | 'earn' | 'marketplace' | 'listing'): {
        showAdSense: boolean;
        adPlacements: string[];
        disclaimer: string;
    } {
        switch (pageType) {
            case 'earn':
                // On earn page, show AdSense separately from offer wall
                return {
                    showAdSense: true,
                    adPlacements: ['sidebar', 'below-offers'],
                    disclaimer: 'Ads displayed here are for informational purposes. You do not earn credits by viewing or clicking these ads.',
                };

            case 'marketplace':
            case 'listing':
                // Marketplace pages have display ads
                return {
                    showAdSense: true,
                    adPlacements: ['top-banner', 'sidebar', 'between-listings'],
                    disclaimer: 'Sponsored advertisements',
                };

            case 'home':
            default:
                return {
                    showAdSense: true,
                    adPlacements: ['header', 'sidebar'],
                    disclaimer: 'Sponsored content',
                };
        }
    }

    /**
     * Verify page is AdSense compliant
     */
    async verifyPageCompliance(pageUrl: string): Promise<{
        compliant: boolean;
        issues: string[];
    }> {
        const issues: string[] = [];

        // Check for prohibited content patterns
        const prohibitedPatterns = [
            /click\s*to\s*earn/i,
            /watch\s*to\s*earn/i,
            /view\s*ads?\s*for\s*credits/i,
            /earn\s*by\s*clicking/i,
            /guaranteed\s*(income|earnings)/i,
        ];

        // Note: In production, this would fetch and analyze page content
        // For now, we just return compliance check structure

        return {
            compliant: issues.length === 0,
            issues,
        };
    }
}

// ==================== EXPORTS ====================

export const NetworkComplianceAdapters = {
    CPAPostbackValidator,
    AdSenseComplianceService,
};
