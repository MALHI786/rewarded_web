import { Injectable, NotFoundException, BadRequestException, ForbiddenException } from '@nestjs/common';
import { Decimal } from '@prisma/client/runtime/library';
import { PrismaService } from '../../common/prisma.service';
import { WalletService } from '../wallet/wallet.service';

interface CreateListingDto {
    title: string;
    description?: string;
    price: number;
    category: string;
    subcategory?: string;
    condition?: string;
    images?: string[];
    location?: string;
    city?: string;
    phone?: string;
    isFeatured?: boolean;
    isUrgent?: boolean;
}

interface UpdateListingDto extends Partial<CreateListingDto> {
    status?: string;
}

// Pricing for premium features (in credits)
const BOOST_PRICES = {
    feature: { price: 50, duration: 7 }, // 7 days featured
    boost: { price: 30, duration: 3 },   // 3 days boosted
    urgent: { price: 20, duration: 1 },  // 1 day urgent
};

@Injectable()
export class MarketplaceService {
    constructor(
        private prisma: PrismaService,
        private walletService: WalletService,
    ) { }

    /**
     * Browse listings with filters
     */
    async getListings(filters: {
        category?: string;
        city?: string;
        minPrice?: number;
        maxPrice?: number;
        search?: string;
        page?: number;
        limit?: number;
    }) {
        const { category, city, minPrice, maxPrice, search, page = 1, limit = 20 } = filters;

        const where: any = { status: 'ACTIVE' };

        if (category) where.category = category;
        if (city) where.city = city;
        if (minPrice !== undefined) where.price = { ...where.price, gte: minPrice };
        if (maxPrice !== undefined) where.price = { ...where.price, lte: maxPrice };
        if (search) {
            where.OR = [
                { title: { contains: search, mode: 'insensitive' } },
                { description: { contains: search, mode: 'insensitive' } },
            ];
        }

        const [listings, total] = await Promise.all([
            this.prisma.listing.findMany({
                where,
                include: {
                    user: {
                        select: { id: true, firstName: true, lastName: true, avatar: true },
                    },
                },
                orderBy: [
                    { isFeatured: 'desc' },
                    { boostLevel: 'desc' },
                    { createdAt: 'desc' },
                ],
                skip: (page - 1) * limit,
                take: limit,
            }),
            this.prisma.listing.count({ where }),
        ]);

        return {
            listings,
            pagination: { page, limit, total, pages: Math.ceil(total / limit) },
        };
    }

    /**
     * Get single listing
     */
    async getListing(id: string) {
        const listing = await this.prisma.listing.findUnique({
            where: { id },
            include: {
                user: {
                    select: { id: true, firstName: true, lastName: true, avatar: true, createdAt: true },
                },
            },
        });

        if (!listing) {
            throw new NotFoundException('Listing not found');
        }

        // Increment view count
        await this.prisma.listing.update({
            where: { id },
            data: { viewCount: { increment: 1 } },
        });

        return listing;
    }

    /**
     * Create new listing
     */
    async createListing(userId: string, dto: CreateListingDto) {
        // Calculate total cost for premium features
        let totalCost = 0;
        const boosts: any[] = [];

        if (dto.isFeatured) {
            totalCost += BOOST_PRICES.feature.price;
            boosts.push({ boostType: 'feature', boostLevel: 2, ...BOOST_PRICES.feature });
        }
        if (dto.isUrgent) {
            totalCost += BOOST_PRICES.urgent.price;
            boosts.push({ boostType: 'urgent', boostLevel: 1, ...BOOST_PRICES.urgent });
        }

        // Check if user has enough credits for premium features
        if (totalCost > 0) {
            const wallet = await this.prisma.wallet.findUnique({ where: { userId } });
            if (!wallet || wallet.creditsBalance.toNumber() < totalCost) {
                throw new BadRequestException(`Insufficient credits. Need ${totalCost} credits.`);
            }
        }

        const listing = await this.prisma.listing.create({
            data: {
                userId,
                title: dto.title,
                description: dto.description,
                price: new Decimal(dto.price),
                category: dto.category,
                subcategory: dto.subcategory,
                condition: dto.condition,
                images: dto.images || [],
                location: dto.location,
                city: dto.city,
                phone: dto.phone,
                status: 'ACTIVE',
                expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days
                ...(dto.isFeatured && { isFeatured: true }),
                ...(dto.isUrgent && { isUrgent: true }),
            },
        });

        // Apply premium features and deduct credits
        for (const boost of boosts) {
            const endsAt = new Date(Date.now() + boost.duration * 24 * 60 * 60 * 1000);
            const boostLabel = boost.boostType === 'feature' ? 'Featured' : 'Urgent';
            
            // Debit credits and get transaction
            const { transaction } = await this.walletService.debitCredits(
                userId,
                boost.price,
                'LISTING_BOOST',
                listing.id,
                `${boostLabel} listing: ${listing.title}`,
            );

            // Create listing boost record
            await this.prisma.listingBoost.create({
                data: {
                    listingId: listing.id,
                    transactionId: transaction.id,
                    boostType: boost.boostType,
                    boostLevel: boost.boostLevel,
                    creditsSpent: new Decimal(boost.price),
                    startsAt: new Date(),
                    endsAt,
                },
            });
        }

        return listing;
    }

    /**
     * Update listing
     */
    async updateListing(userId: string, listingId: string, dto: UpdateListingDto) {
        const listing = await this.prisma.listing.findUnique({
            where: { id: listingId },
        });

        if (!listing) {
            throw new NotFoundException('Listing not found');
        }

        if (listing.userId !== userId) {
            throw new ForbiddenException('You can only edit your own listings');
        }

        return this.prisma.listing.update({
            where: { id: listingId },
            data: {
                ...(dto.title && { title: dto.title }),
                ...(dto.description && { description: dto.description }),
                ...(dto.price && { price: new Decimal(dto.price) }),
                ...(dto.category && { category: dto.category }),
                ...(dto.subcategory && { subcategory: dto.subcategory }),
                ...(dto.condition && { condition: dto.condition }),
                ...(dto.images && { images: dto.images }),
                ...(dto.location && { location: dto.location }),
                ...(dto.city && { city: dto.city }),
                ...(dto.status && { status: dto.status as any }),
            },
        });
    }

    /**
     * Delete listing
     */
    async deleteListing(userId: string, listingId: string) {
        const listing = await this.prisma.listing.findUnique({
            where: { id: listingId },
        });

        if (!listing) {
            throw new NotFoundException('Listing not found');
        }

        if (listing.userId !== userId) {
            throw new ForbiddenException('You can only delete your own listings');
        }

        await this.prisma.listing.delete({ where: { id: listingId } });

        return { message: 'Listing deleted successfully' };
    }

    /**
     * Get user's own listings
     */
    async getMyListings(userId: string, page = 1, limit = 20) {
        const [listings, total] = await Promise.all([
            this.prisma.listing.findMany({
                where: { userId },
                orderBy: { createdAt: 'desc' },
                skip: (page - 1) * limit,
                take: limit,
            }),
            this.prisma.listing.count({ where: { userId } }),
        ]);

        return { listings, pagination: { page, limit, total, pages: Math.ceil(total / limit) } };
    }

    /**
     * Feature a listing using credits
     */
    async featureListing(userId: string, listingId: string) {
        const listing = await this.prisma.listing.findUnique({ where: { id: listingId } });

        if (!listing) throw new NotFoundException('Listing not found');
        if (listing.userId !== userId) throw new ForbiddenException('Not your listing');
        if (listing.isFeatured && listing.featuredUntil && listing.featuredUntil > new Date()) {
            throw new BadRequestException('Listing is already featured');
        }

        const { price, duration } = BOOST_PRICES.feature;

        // Debit credits
        const { transaction } = await this.walletService.debitCredits(
            userId,
            price,
            'listing_feature',
            listingId,
            `Featured listing: ${listing.title}`,
        );

        const featuredUntil = new Date();
        featuredUntil.setDate(featuredUntil.getDate() + duration);

        // Update listing and create boost record
        await this.prisma.$transaction([
            this.prisma.listing.update({
                where: { id: listingId },
                data: { isFeatured: true, featuredUntil },
            }),
            this.prisma.listingBoost.create({
                data: {
                    listingId,
                    transactionId: transaction.id,
                    boostType: 'feature',
                    boostLevel: 1,
                    creditsSpent: new Decimal(price),
                    startsAt: new Date(),
                    endsAt: featuredUntil,
                },
            }),
        ]);

        return { message: 'Listing featured successfully', featuredUntil, creditsSpent: price };
    }

    /**
     * Boost a listing using credits
     */
    async boostListing(userId: string, listingId: string, boostType: 'boost' | 'urgent') {
        const listing = await this.prisma.listing.findUnique({ where: { id: listingId } });

        if (!listing) throw new NotFoundException('Listing not found');
        if (listing.userId !== userId) throw new ForbiddenException('Not your listing');

        const boostInfo = BOOST_PRICES[boostType];
        if (!boostInfo) throw new BadRequestException('Invalid boost type');

        const { price, duration } = boostInfo;

        // Debit credits
        const { transaction } = await this.walletService.debitCredits(
            userId,
            price,
            `listing_${boostType}`,
            listingId,
            `${boostType.charAt(0).toUpperCase() + boostType.slice(1)} boost: ${listing.title}`,
        );

        const endsAt = new Date();
        endsAt.setDate(endsAt.getDate() + duration);

        // Update listing and create boost record
        await this.prisma.$transaction([
            this.prisma.listing.update({
                where: { id: listingId },
                data: { boostLevel: { increment: 1 } },
            }),
            this.prisma.listingBoost.create({
                data: {
                    listingId,
                    transactionId: transaction.id,
                    boostType,
                    boostLevel: 1,
                    creditsSpent: new Decimal(price),
                    startsAt: new Date(),
                    endsAt,
                },
            }),
        ]);

        return { message: `Listing ${boostType}ed successfully`, endsAt, creditsSpent: price };
    }

    /**
     * Get boost pricing
     */
    getBoostPricing() {
        return BOOST_PRICES;
    }
}
