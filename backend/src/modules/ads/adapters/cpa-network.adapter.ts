/**
 * CPA Network Adapter
 * 
 * WHY: Handles integration with CPA (Cost-Per-Action) networks like:
 *      - AdGate Media
 *      - OfferToro
 *      - CPALead
 *      - Adscend Media
 * 
 * These networks provide offer walls where users complete actions (surveys, 
 * app installs, sign-ups) to earn rewards.
 * 
 * Key responsibilities:
 * 1. Validate postback signatures (prevents fake postbacks)
 * 2. Generate tracking URLs with proper subId attribution
 * 3. Handle network-specific postback formats
 */

import { Injectable } from '@nestjs/common';
import { BaseNetworkAdapter } from './base-adapter';
import {
    AdNetworkType,
    PostbackData,
    PostbackValidationResult,
    AdUnitInfo,
    AdNetworkConfig,
} from '../types';
import { createHash } from 'crypto';

@Injectable()
export class CPANetworkAdapter extends BaseNetworkAdapter {
    readonly networkType = AdNetworkType.CPA_NETWORK;
    readonly networkName = 'CPA Network';

    // Supported CPA networks and their postback formats
    private readonly NETWORK_CONFIGS: Record<string, {
        signatureField: string;
        signatureMethod: 'hmac' | 'md5' | 'sha1' | 'plain';
        signatureData: (data: PostbackData) => string;
    }> = {
        adgate: {
            signatureField: 'signature',
            signatureMethod: 'md5',
            signatureData: (data) => `${data.transactionId}${data.subId}${data.payout}`,
        },
        offertoro: {
            signatureField: 'sig',
            signatureMethod: 'md5',
            signatureData: (data) => `${data.transactionId}${this.config?.secretKey}`,
        },
        cpalead: {
            signatureField: 'password',
            signatureMethod: 'plain',
            signatureData: () => '',
        },
        adscend: {
            signatureField: 'signature',
            signatureMethod: 'md5',
            signatureData: (data) => `${data.offerId}:${data.payout}:${this.config?.secretKey}`,
        },
        generic: {
            signatureField: 'signature',
            signatureMethod: 'plain',
            signatureData: () => '',
        },
    };

    override async initialize(config: AdNetworkConfig): Promise<void> {
        await super.initialize(config);
        
        // Validate required config
        if (!config.secretKey && !config.isTestMode) {
            this.logger.warn(`No secret key configured for ${config.name}. Signature verification may fail.`);
        }
    }

    /**
     * Validate postback from CPA network
     * 
     * WHY: CPA networks send postbacks when a user completes an offer.
     * We must verify the signature to ensure it's from the real network,
     * not a fraudster trying to credit fake rewards.
     */
    async validatePostback(
        data: PostbackData,
        signature?: string,
    ): Promise<PostbackValidationResult> {
        // In test mode, accept all postbacks
        if (this.config?.isTestMode) {
            this.logger.warn('Test mode: Accepting postback without signature verification');
            return { isValid: true, isSignatureValid: true, isDuplicate: false };
        }

        // Validate required fields
        if (!data.subId || !data.transactionId || !data.payout) {
            return {
                isValid: false,
                isSignatureValid: false,
                isDuplicate: false,
                reason: 'Missing required fields (subId, transactionId, or payout)',
            };
        }

        // Validate payout is positive
        if (data.payout <= 0) {
            return {
                isValid: false,
                isSignatureValid: false,
                isDuplicate: false,
                reason: 'Invalid payout amount',
            };
        }

        // Get network-specific config
        const networkConfig = this.NETWORK_CONFIGS[this.config?.name?.toLowerCase() || 'generic'];

        // Verify signature
        const isSignatureValid = this.verifyNetworkSignature(data, signature, networkConfig);

        if (!isSignatureValid && this.config?.secretKey) {
            return {
                isValid: false,
                isSignatureValid: false,
                isDuplicate: false,
                reason: 'Invalid postback signature',
            };
        }

        return {
            isValid: true,
            isSignatureValid,
            isDuplicate: false,
        };
    }

    /**
     * Generate tracking URL for user to start offer
     * 
     * WHY: The tracking URL contains our subId (user ID) so when the network
     * sends a postback, we know which user to credit.
     */
    generateTrackingUrl(adUnit: AdUnitInfo, userId: string, sessionId: string): string {
        if (!adUnit.targetUrl) {
            throw new Error('Ad unit has no target URL');
        }

        const params: Record<string, string> = {
            subId: userId,
            sessionId,
            adUnitId: adUnit.externalId,
        };

        // Add publisher ID if configured
        if (this.config?.publisherId) {
            params.pubId = this.config.publisherId;
        }

        const queryString = this.buildQueryString(params);
        const separator = adUnit.targetUrl.includes('?') ? '&' : '?';

        return `${adUnit.targetUrl}${separator}${queryString}`;
    }

    /**
     * Parse network-specific postback format
     * 
     * WHY: Each network sends data in slightly different formats.
     * This normalizes it to our standard PostbackData format.
     */
    parseNetworkPostback(rawData: Record<string, any>, networkName: string): PostbackData {
        // Common field mappings for different networks
        const fieldMappings: Record<string, Record<string, string>> = {
            adgate: {
                subId: 'subid',
                transactionId: 'transaction_id',
                payout: 'points',
                offerId: 'offer_id',
            },
            offertoro: {
                subId: 'user_id',
                transactionId: 'trans_id',
                payout: 'amount',
                offerId: 'offer_id',
            },
            cpalead: {
                subId: 'subid',
                transactionId: 'lead_id',
                payout: 'payout',
                offerId: 'offer',
            },
            adscend: {
                subId: 'subid1',
                transactionId: 'click_id',
                payout: 'currency_amount',
                offerId: 'offer_id',
            },
        };

        const mapping = fieldMappings[networkName.toLowerCase()] || {};

        return {
            subId: rawData[mapping.subId] || rawData.subId || rawData.sub_id || rawData.user_id,
            transactionId: rawData[mapping.transactionId] || rawData.transactionId || rawData.transaction_id,
            payout: parseFloat(rawData[mapping.payout] || rawData.payout || rawData.amount || '0'),
            offerId: rawData[mapping.offerId] || rawData.offerId || rawData.offer_id,
            status: rawData.status || 'completed',
            signature: rawData.signature || rawData.sig || rawData.hash,
            rawData,
        };
    }

    private verifyNetworkSignature(
        data: PostbackData,
        signature: string | undefined,
        config: typeof this.NETWORK_CONFIGS[string],
    ): boolean {
        if (!signature || !this.config?.secretKey) {
            return !this.config?.secretKey; // If no secret configured, accept without signature
        }

        const dataString = config.signatureData(data);

        switch (config.signatureMethod) {
            case 'md5':
                const md5Hash = createHash('md5')
                    .update(dataString + this.config.secretKey)
                    .digest('hex');
                return signature.toLowerCase() === md5Hash.toLowerCase();

            case 'sha1':
                const sha1Hash = createHash('sha1')
                    .update(dataString + this.config.secretKey)
                    .digest('hex');
                return signature.toLowerCase() === sha1Hash.toLowerCase();

            case 'hmac':
                return this.verifyHmacSignature(dataString, signature, this.config.secretKey);

            case 'plain':
                return signature === this.config.secretKey;

            default:
                return false;
        }
    }
}
