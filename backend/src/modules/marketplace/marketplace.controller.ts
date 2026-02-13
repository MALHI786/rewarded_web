import {
    Controller,
    Get,
    Post,
    Put,
    Delete,
    Body,
    Param,
    Query,
} from '@nestjs/common';
import { IsString, IsNumber, IsOptional, IsBoolean, IsArray } from 'class-validator';
import { MarketplaceService } from './marketplace.service';
import { CurrentUser, Public } from '../auth/decorators';

class CreateListingDto {
    @IsString()
    title: string;

    @IsOptional()
    @IsString()
    description?: string;

    @IsNumber()
    price: number;

    @IsString()
    category: string;

    @IsOptional()
    @IsString()
    subcategory?: string;

    @IsOptional()
    @IsString()
    condition?: string;

    @IsOptional()
    @IsArray()
    @IsString({ each: true })
    images?: string[];

    @IsOptional()
    @IsString()
    location?: string;

    @IsOptional()
    @IsString()
    city?: string;

    @IsOptional()
    @IsString()
    phone?: string;

    @IsOptional()
    @IsBoolean()
    isFeatured?: boolean;

    @IsOptional()
    @IsBoolean()
    isUrgent?: boolean;
}

@Controller('listings')
export class MarketplaceController {
    constructor(private marketplaceService: MarketplaceService) { }

    @Public()
    @Get()
    async getListings(
        @Query('category') category?: string,
        @Query('city') city?: string,
        @Query('minPrice') minPrice?: string,
        @Query('maxPrice') maxPrice?: string,
        @Query('search') search?: string,
        @Query('page') page?: string,
        @Query('limit') limit?: string,
    ) {
        return this.marketplaceService.getListings({
            category,
            city,
            minPrice: minPrice ? parseFloat(minPrice) : undefined,
            maxPrice: maxPrice ? parseFloat(maxPrice) : undefined,
            search,
            page: parseInt(page || '1'),
            limit: parseInt(limit || '20'),
        });
    }

    @Public()
    @Get('pricing')
    getBoostPricing() {
        return this.marketplaceService.getBoostPricing();
    }

    @Public()
    @Get(':id')
    async getListing(@Param('id') id: string) {
        return this.marketplaceService.getListing(id);
    }

    @Post()
    async createListing(
        @CurrentUser('id') userId: string,
        @Body() dto: CreateListingDto,
    ) {
        return this.marketplaceService.createListing(userId, dto);
    }

    @Put(':id')
    async updateListing(
        @CurrentUser('id') userId: string,
        @Param('id') listingId: string,
        @Body() dto: Partial<CreateListingDto>,
    ) {
        return this.marketplaceService.updateListing(userId, listingId, dto);
    }

    @Delete(':id')
    async deleteListing(
        @CurrentUser('id') userId: string,
        @Param('id') listingId: string,
    ) {
        return this.marketplaceService.deleteListing(userId, listingId);
    }

    @Get('my/all')
    async getMyListings(
        @CurrentUser('id') userId: string,
        @Query('page') page?: string,
        @Query('limit') limit?: string,
    ) {
        return this.marketplaceService.getMyListings(
            userId,
            parseInt(page || '1'),
            parseInt(limit || '20'),
        );
    }

    @Post(':id/feature')
    async featureListing(
        @CurrentUser('id') userId: string,
        @Param('id') listingId: string,
    ) {
        return this.marketplaceService.featureListing(userId, listingId);
    }

    @Post(':id/boost')
    async boostListing(
        @CurrentUser('id') userId: string,
        @Param('id') listingId: string,
        @Body('type') boostType: 'boost' | 'urgent',
    ) {
        return this.marketplaceService.boostListing(userId, listingId, boostType);
    }
}
