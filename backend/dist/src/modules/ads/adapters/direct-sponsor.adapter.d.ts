import { BaseNetworkAdapter } from './base-adapter';
import { AdNetworkType, PostbackData, PostbackValidationResult, AdUnitInfo } from '../types';
export declare class DirectSponsorAdapter extends BaseNetworkAdapter {
    readonly networkType = AdNetworkType.DIRECT_SPONSOR;
    readonly networkName = "Direct Sponsor";
    validatePostback(data: PostbackData, signature?: string): Promise<PostbackValidationResult>;
    generateTrackingUrl(adUnit: AdUnitInfo, userId: string, sessionId: string): string;
}
