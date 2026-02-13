import { IAdNetworkAdapter, AdNetworkType, AdNetworkConfig, PostbackData, PostbackValidationResult, AdUnitInfo } from '../types';
import { Logger } from '@nestjs/common';
export declare abstract class BaseNetworkAdapter implements IAdNetworkAdapter {
    protected config: AdNetworkConfig | null;
    protected readonly logger: Logger;
    abstract readonly networkType: AdNetworkType;
    abstract readonly networkName: string;
    constructor();
    initialize(config: AdNetworkConfig): Promise<void>;
    abstract validatePostback(data: PostbackData, signature?: string): Promise<PostbackValidationResult>;
    abstract generateTrackingUrl(adUnit: AdUnitInfo, userId: string, sessionId: string): string;
    protected verifyHmacSignature(data: string, signature: string, secret: string): boolean;
    protected buildQueryString(params: Record<string, string>): string;
}
