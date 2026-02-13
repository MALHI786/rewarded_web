import {
    Controller,
    Get,
    Post,
    Put,
    Body,
    Param,
    Query,
    UseGuards,
} from '@nestjs/common';
import { AdminService } from './admin.service';
import { Roles, CurrentUser } from '../auth/decorators';
import { RolesGuard } from '../auth/guards';

@Controller('admin')
@Roles('ADMIN')
@UseGuards(RolesGuard)
export class AdminController {
    constructor(private adminService: AdminService) { }

    // Dashboard
    @Get('dashboard')
    async getDashboardStats() {
        return this.adminService.getDashboardStats();
    }

    // Users
    @Get('users')
    async getUsers(
        @Query('page') page?: string,
        @Query('limit') limit?: string,
        @Query('search') search?: string,
    ) {
        return this.adminService.getUsers(
            parseInt(page || '1'),
            parseInt(limit || '20'),
            search,
        );
    }

    @Get('users/:id')
    async getUser(@Param('id') id: string) {
        return this.adminService.getUser(id);
    }

    @Put('users/:id/status')
    async updateUserStatus(
        @Param('id') id: string,
        @Body('status') status: string,
        @CurrentUser('id') adminId: string,
    ) {
        return this.adminService.updateUserStatus(id, status, adminId);
    }

    // Withdrawals
    @Get('withdrawals')
    async getPendingWithdrawals(
        @Query('page') page?: string,
        @Query('limit') limit?: string,
    ) {
        return this.adminService.getPendingWithdrawals(
            parseInt(page || '1'),
            parseInt(limit || '20'),
        );
    }

    @Put('withdrawals/:id/approve')
    async approveWithdrawal(
        @Param('id') id: string,
        @CurrentUser('id') adminId: string,
        @Body('notes') notes?: string,
    ) {
        return this.adminService.approveWithdrawal(id, adminId, notes);
    }

    @Put('withdrawals/:id/reject')
    async rejectWithdrawal(
        @Param('id') id: string,
        @CurrentUser('id') adminId: string,
        @Body('reason') reason: string,
    ) {
        return this.adminService.rejectWithdrawal(id, adminId, reason);
    }

    // Fraud
    @Get('fraud')
    async getFraudEvents(
        @Query('page') page?: string,
        @Query('limit') limit?: string,
        @Query('severity') severity?: string,
    ) {
        return this.adminService.getFraudEvents(
            parseInt(page || '1'),
            parseInt(limit || '20'),
            severity,
        );
    }

    // Offers
    @Get('offers')
    async getOffers(
        @Query('page') page?: string,
        @Query('limit') limit?: string,
    ) {
        return this.adminService.getOffers(
            parseInt(page || '1'),
            parseInt(limit || '20'),
        );
    }

    @Post('offers')
    async createOffer(@Body() data: any) {
        return this.adminService.createOffer(data);
    }

    @Put('offers/:id')
    async updateOffer(@Param('id') id: string, @Body() data: any) {
        return this.adminService.updateOffer(id, data);
    }
}
