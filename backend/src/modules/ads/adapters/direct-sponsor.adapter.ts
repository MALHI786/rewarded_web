/**
 * Direct Sponsor Adapter
 * 
 * WHY: Handles direct advertising deals where sponsors pay flat rates
 * for specific actions (e.g., newsletter signups, product trials).
 * 
 * Unlike CPA networks, direct sponsors:
 * - Have custom integration requirements
 * - May use webhooks or API calls for confirmation
 * - Often have fixed payout amounts
 */

import { Injectable } from '@nestjs/common';
import { BaseNetworkAdapter } from './base-adapter';
import {
    AdNetworkType,
    PostbackData,
    PostbackValidationResult,
    AdUnitInfo,
} from '../types';

@Injectable()
export class DirectSponsorAdapter extends BaseNetworkAdapter {
    readonly networkType = AdNetworkType.DIRECT_SPONSOR;
    readonly networkName = 'Direct Sponsor';

    /**
     * Validate webhook from direct sponsor
     */
    async validatePostback(
        data: PostbackData,
        signature?: string,
    ): Promise<PostbackValidationResult> {
        // Validate required fields
        if (!data.subId || !data.transactionId) {
            return {
                isValid: false,
                isSignatureValid: false,
                isDuplicate: false,
                reason: 'Missing required fields',
            };
        }

        // Verify signature if secret is configured
        if (this.config?.secretKey && signature) {
            const isValid = this.verifyHmacSignature(
                JSON.stringify({ subId: data.subId, transactionId: data.transactionId, payout: data.payout }),
                signature,
                this.config.secretKey,
            );

            if (!isValid) {
                return {
                    isValid: false,
                    isSignatureValid: false,
                    isDuplicate: false,
                    reason: 'Invalid signature',
                };
            }
        }

        return {
            isValid: true,
            isSignatureValid: true,
            isDuplicate: false,
        };
    }

    /**
     * Generate tracking URL for direct sponsor offer
     */
    generateTrackingUrl(adUnit: AdUnitInfo, userId: string, sessionId: string): string {
        if (!adUnit.targetUrl) {
            throw new Error('Ad unit has no target URL');
        }

        const params: Record<string, string> = {
            ref: userId,
            sid: sessionId,
            campaign: adUnit.externalId,
        };

        const queryString = this.buildQueryString(params);
        const separator = adUnit.targetUrl.includes('?') ? '&' : '?';

        return `${adUnit.targetUrl}${separator}${queryString}`;
    }
}
