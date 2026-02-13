"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.MarketplaceService = void 0;
const common_1 = require("@nestjs/common");
const library_1 = require("@prisma/client/runtime/library");
const prisma_service_1 = require("../../common/prisma.service");
const wallet_service_1 = require("../wallet/wallet.service");
const BOOST_PRICES = {
    feature: { price: 50, duration: 7 },
    boost: { price: 30, duration: 3 },
    urgent: { price: 20, duration: 1 },
};
let MarketplaceService = class MarketplaceService {
    prisma;
    walletService;
    constructor(prisma, walletService) {
        this.prisma = prisma;
        this.walletService = walletService;
    }
    async getListings(filters) {
        const { category, city, minPrice, maxPrice, search, page = 1, limit = 20 } = filters;
        const where = { status: 'ACTIVE' };
        if (category)
            where.category = category;
        if (city)
            where.city = city;
        if (minPrice !== undefined)
            where.price = { ...where.price, gte: minPrice };
        if (maxPrice !== undefined)
            where.price = { ...where.price, lte: maxPrice };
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
    async getListing(id) {
        const listing = await this.prisma.listing.findUnique({
            where: { id },
            include: {
                user: {
                    select: { id: true, firstName: true, lastName: true, avatar: true, createdAt: true },
                },
            },
        });
        if (!listing) {
            throw new common_1.NotFoundException('Listing not found');
        }
        await this.prisma.listing.update({
            where: { id },
            data: { viewCount: { increment: 1 } },
        });
        return listing;
    }
    async createListing(userId, dto) {
        let totalCost = 0;
        const boosts = [];
        if (dto.isFeatured) {
            totalCost += BOOST_PRICES.feature.price;
            boosts.push({ boostType: 'feature', boostLevel: 2, ...BOOST_PRICES.feature });
        }
        if (dto.isUrgent) {
            totalCost += BOOST_PRICES.urgent.price;
            boosts.push({ boostType: 'urgent', boostLevel: 1, ...BOOST_PRICES.urgent });
        }
        if (totalCost > 0) {
            const wallet = await this.prisma.wallet.findUnique({ where: { userId } });
            if (!wallet || wallet.creditsBalance.toNumber() < totalCost) {
                throw new common_1.BadRequestException(`Insufficient credits. Need ${totalCost} credits.`);
            }
        }
        const listing = await this.prisma.listing.create({
            data: {
                userId,
                title: dto.title,
                description: dto.description,
                price: new library_1.Decimal(dto.price),
                category: dto.category,
                subcategory: dto.subcategory,
                condition: dto.condition,
                images: dto.images || [],
                location: dto.location,
                city: dto.city,
                phone: dto.phone,
                status: 'ACTIVE',
                expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
                ...(dto.isFeatured && { isFeatured: true }),
                ...(dto.isUrgent && { isUrgent: true }),
            },
        });
        for (const boost of boosts) {
            const endsAt = new Date(Date.now() + boost.duration * 24 * 60 * 60 * 1000);
            const boostLabel = boost.boostType === 'feature' ? 'Featured' : 'Urgent';
            const { transaction } = await this.walletService.debitCredits(userId, boost.price, 'LISTING_BOOST', listing.id, `${boostLabel} listing: ${listing.title}`);
            await this.prisma.listingBoost.create({
                data: {
                    listingId: listing.id,
                    transactionId: transaction.id,
                    boostType: boost.boostType,
                    boostLevel: boost.boostLevel,
                    creditsSpent: new library_1.Decimal(boost.price),
                    startsAt: new Date(),
                    endsAt,
                },
            });
        }
        return listing;
    }
    async updateListing(userId, listingId, dto) {
        const listing = await this.prisma.listing.findUnique({
            where: { id: listingId },
        });
        if (!listing) {
            throw new common_1.NotFoundException('Listing not found');
        }
        if (listing.userId !== userId) {
            throw new common_1.ForbiddenException('You can only edit your own listings');
        }
        return this.prisma.listing.update({
            where: { id: listingId },
            data: {
                ...(dto.title && { title: dto.title }),
                ...(dto.description && { description: dto.description }),
                ...(dto.price && { price: new library_1.Decimal(dto.price) }),
                ...(dto.category && { category: dto.category }),
                ...(dto.subcategory && { subcategory: dto.subcategory }),
                ...(dto.condition && { condition: dto.condition }),
                ...(dto.images && { images: dto.images }),
                ...(dto.location && { location: dto.location }),
                ...(dto.city && { city: dto.city }),
                ...(dto.status && { status: dto.status }),
            },
        });
    }
    async deleteListing(userId, listingId) {
        const listing = await this.prisma.listing.findUnique({
            where: { id: listingId },
        });
        if (!listing) {
            throw new common_1.NotFoundException('Listing not found');
        }
        if (listing.userId !== userId) {
            throw new common_1.ForbiddenException('You can only delete your own listings');
        }
        await this.prisma.listing.delete({ where: { id: listingId } });
        return { message: 'Listing deleted successfully' };
    }
    async getMyListings(userId, page = 1, limit = 20) {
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
    async featureListing(userId, listingId) {
        const listing = await this.prisma.listing.findUnique({ where: { id: listingId } });
        if (!listing)
            throw new common_1.NotFoundException('Listing not found');
        if (listing.userId !== userId)
            throw new common_1.ForbiddenException('Not your listing');
        if (listing.isFeatured && listing.featuredUntil && listing.featuredUntil > new Date()) {
            throw new common_1.BadRequestException('Listing is already featured');
        }
        const { price, duration } = BOOST_PRICES.feature;
        const { transaction } = await this.walletService.debitCredits(userId, price, 'listing_feature', listingId, `Featured listing: ${listing.title}`);
        const featuredUntil = new Date();
        featuredUntil.setDate(featuredUntil.getDate() + duration);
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
                    creditsSpent: new library_1.Decimal(price),
                    startsAt: new Date(),
                    endsAt: featuredUntil,
                },
            }),
        ]);
        return { message: 'Listing featured successfully', featuredUntil, creditsSpent: price };
    }
    async boostListing(userId, listingId, boostType) {
        const listing = await this.prisma.listing.findUnique({ where: { id: listingId } });
        if (!listing)
            throw new common_1.NotFoundException('Listing not found');
        if (listing.userId !== userId)
            throw new common_1.ForbiddenException('Not your listing');
        const boostInfo = BOOST_PRICES[boostType];
        if (!boostInfo)
            throw new common_1.BadRequestException('Invalid boost type');
        const { price, duration } = boostInfo;
        const { transaction } = await this.walletService.debitCredits(userId, price, `listing_${boostType}`, listingId, `${boostType.charAt(0).toUpperCase() + boostType.slice(1)} boost: ${listing.title}`);
        const endsAt = new Date();
        endsAt.setDate(endsAt.getDate() + duration);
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
                    creditsSpent: new library_1.Decimal(price),
                    startsAt: new Date(),
                    endsAt,
                },
            }),
        ]);
        return { message: `Listing ${boostType}ed successfully`, endsAt, creditsSpent: price };
    }
    getBoostPricing() {
        return BOOST_PRICES;
    }
};
exports.MarketplaceService = MarketplaceService;
exports.MarketplaceService = MarketplaceService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        wallet_service_1.WalletService])
], MarketplaceService);
//# sourceMappingURL=marketplace.service.js.map