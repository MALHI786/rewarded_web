import { BaseNetworkAdapter } from './base-adapter';
import { AdNetworkType, PostbackData, PostbackValidationResult, AdUnitInfo, AdNetworkConfig } from '../types';
export declare class CPANetworkAdapter extends BaseNetworkAdapter {
    readonly networkType = AdNetworkType.CPA_NETWORK;
    readonly networkName = "CPA Network";
    private readonly NETWORK_CONFIGS;
    initialize(config: AdNetworkConfig): Promise<void>;
    validatePostback(data: PostbackData, signature?: string): Promise<PostbackValidationResult>;
    generateTrackingUrl(adUnit: AdUnitInfo, userId: string, sessionId: string): string;
    parseNetworkPostback(rawData: Record<string, any>, networkName: string): PostbackData;
    private verifyNetworkSignature;
}
