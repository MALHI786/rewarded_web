import {
    Controller,
    Get,
    Post,
    Body,
    Param,
    Query,
    Req,
    Ip,
    Headers,
} from '@nestjs/common';
import { RewardsService } from './rewards.service';
import { StartOfferDto } from './dto';
import { Public, CurrentUser } from '../auth/decorators';

@Controller()
export class RewardsController {
    constructor(private rewardsService: RewardsService) { }

    // ==================== User-facing endpoints ====================

    @Get('offers')
    async getOffers(
        @Query('category') category?: string,
        @Query('page') page?: string,
        @Query('limit') limit?: string,
    ) {
        return this.rewardsService.getOffers(
            category,
            parseInt(page || '1'),
            parseInt(limit || '20'),
        );
    }

    @Get('offers/:id')
    async getOffer(@Param('id') id: string) {
        return this.rewardsService.getOffer(id);
    }

    @Post('offers/:id/start')
    async startOffer(
        @Param('id') offerId: string,
        @CurrentUser('id') userId: string,
        @Ip() ipAddress: string,
        @Headers('user-agent') userAgent: string,
        @Body() dto: StartOfferDto,
    ) {
        return this.rewardsService.startOffer(
            userId,
            offerId,
            ipAddress,
            dto.deviceFingerprint,
            userAgent,
        );
    }

    @Get('rewards/history')
    async getRewardHistory(
        @CurrentUser('id') userId: string,
        @Query('page') page?: string,
        @Query('limit') limit?: string,
    ) {
        return this.rewardsService.getUserRewardHistory(
            userId,
            parseInt(page || '1'),
            parseInt(limit || '20'),
        );
    }

    @Get('rewards/stats')
    async getRewardStats(@CurrentUser('id') userId: string) {
        return this.rewardsService.getUserStats(userId);
    }

    // ==================== Postback endpoints (public, from CPA networks) ====================

    @Public()
    @Get('postback/:network')
    async handlePostbackGet(
        @Param('network') network: string,
        @Query('subId') subId: string,
        @Query('offerId') offerId: string,
        @Query('transactionId') transactionId: string,
        @Query('payout') payout: string,
        @Query('status') status: string,
        @Query('signature') signature: string,
        @Ip() ipAddress: string,
        @Headers('user-agent') userAgent: string,
    ) {
        return this.rewardsService.handlePostback(network, {
            subId,
            offerId,
            transactionId,
            payout: parseFloat(payout),
            status,
            signature,
            ipAddress,
            userAgent,
        });
    }

    @Public()
    @Post('postback/:network')
    async handlePostbackPost(
        @Param('network') network: string,
        @Body() body: any,
        @Ip() ipAddress: string,
        @Headers('user-agent') userAgent: string,
    ) {
        return this.rewardsService.handlePostback(network, {
            ...body,
            payout: parseFloat(body.payout),
            ipAddress,
            userAgent,
        });
    }
}
