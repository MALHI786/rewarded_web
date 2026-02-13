/**
 * Base Ad Network Adapter
 * 
 * WHY: Abstract base class that all network adapters extend.
 * Provides common functionality for:
 * - Signature verification
 * - URL generation
 * - Logging
 */

import {
    IAdNetworkAdapter,
    AdNetworkType,
    AdNetworkConfig,
    PostbackData,
    PostbackValidationResult,
    AdUnitInfo,
} from '../types';
import { createHmac } from 'crypto';
import { Logger } from '@nestjs/common';

export abstract class BaseNetworkAdapter implements IAdNetworkAdapter {
    protected config: AdNetworkConfig | null = null;
    protected readonly logger: Logger;

    abstract readonly networkType: AdNetworkType;
    abstract readonly networkName: string;

    constructor() {
        this.logger = new Logger(this.constructor.name);
    }

    async initialize(config: AdNetworkConfig): Promise<void> {
        this.config = config;
        this.logger.log(`Initialized ${this.networkName} adapter`);
    }

    abstract validatePostback(data: PostbackData, signature?: string): Promise<PostbackValidationResult>;
    abstract generateTrackingUrl(adUnit: AdUnitInfo, userId: string, sessionId: string): string;

    /**
     * Common signature verification using HMAC-SHA256
     */
    protected verifyHmacSignature(data: string, signature: string, secret: string): boolean {
        if (!signature || !secret) return false;
        
        const expectedSignature = createHmac('sha256', secret)
            .update(data)
            .digest('hex');
        
        return signature.toLowerCase() === expectedSignature.toLowerCase();
    }

    /**
     * Build query string from params
     */
    protected buildQueryString(params: Record<string, string>): string {
        return Object.entries(params)
            .filter(([_, v]) => v != null)
            .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
            .join('&');
    }
}
