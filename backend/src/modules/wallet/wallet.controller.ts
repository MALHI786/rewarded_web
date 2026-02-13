import { Controller, Get, Post, Body, Query } from '@nestjs/common';
import { WalletService } from './wallet.service';
import { CurrentUser } from '../auth/decorators';

class WithdrawDto {
    amount: number;
    paymentMethod: string;
    paymentDetails: any;
}

@Controller('wallet')
export class WalletController {
    constructor(private walletService: WalletService) { }

    @Get()
    async getWallet(@CurrentUser('id') userId: string) {
        return this.walletService.getWallet(userId);
    }

    @Get('transactions')
    async getTransactions(
        @CurrentUser('id') userId: string,
        @Query('page') page?: string,
        @Query('limit') limit?: string,
    ) {
        return this.walletService.getTransactions(
            userId,
            parseInt(page || '1'),
            parseInt(limit || '20'),
        );
    }

    @Post('withdraw')
    async requestWithdrawal(
        @CurrentUser('id') userId: string,
        @Body() dto: WithdrawDto,
    ) {
        return this.walletService.requestWithdrawal(
            userId,
            dto.amount,
            dto.paymentMethod,
            dto.paymentDetails,
        );
    }

    @Get('withdrawals')
    async getWithdrawals(
        @CurrentUser('id') userId: string,
        @Query('page') page?: string,
        @Query('limit') limit?: string,
    ) {
        return this.walletService.getWithdrawals(
            userId,
            parseInt(page || '1'),
            parseInt(limit || '10'),
        );
    }
}
