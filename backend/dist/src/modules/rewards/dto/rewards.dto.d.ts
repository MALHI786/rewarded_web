export declare class CreateOfferDto {
    externalId: string;
    network: string;
    title: string;
    description?: string;
    payoutAdvertiser: number;
    category?: string;
    targetUrl?: string;
}
export declare class PostbackQueryDto {
    subId: string;
    offerId?: string;
    transactionId: string;
    payout: number;
    status?: string;
    signature?: string;
}
export declare class StartOfferDto {
    offerId: string;
    deviceFingerprint?: string;
}
