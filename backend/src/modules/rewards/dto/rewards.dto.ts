import { IsString, IsNumber, IsOptional, IsEnum } from 'class-validator';

export class CreateOfferDto {
    @IsString()
    externalId: string;

    @IsString()
    network: string;

    @IsString()
    title: string;

    @IsOptional()
    @IsString()
    description?: string;

    @IsNumber()
    payoutAdvertiser: number;

    @IsOptional()
    @IsString()
    category?: string;

    @IsOptional()
    @IsString()
    targetUrl?: string;
}

export class PostbackQueryDto {
    @IsString()
    subId: string; // User ID

    @IsOptional()
    @IsString()
    offerId?: string;

    @IsString()
    transactionId: string;

    @IsNumber()
    payout: number;

    @IsOptional()
    @IsString()
    status?: string;

    @IsOptional()
    @IsString()
    signature?: string;
}

export class StartOfferDto {
    @IsString()
    offerId: string;

    @IsOptional()
    @IsString()
    deviceFingerprint?: string;
}
