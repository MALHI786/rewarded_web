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
export declare class MarketplaceService {
    private prisma;
    private walletService;
    constructor(prisma: PrismaService, walletService: WalletService);
    getListings(filters: {
        category?: string;
        city?: string;
        minPrice?: number;
        maxPrice?: number;
        search?: string;
        page?: number;
        limit?: number;
    }): Promise<{
        listings: ({
            user: {
                id: string;
                firstName: string | null;
                lastName: string | null;
                avatar: string | null;
            };
        } & {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            title: string;
            description: string | null;
            category: string;
            phone: string | null;
            status: import(".prisma/client").$Enums.ListingStatus;
            userId: string;
            expiresAt: Date | null;
            price: Decimal;
            subcategory: string | null;
            condition: string | null;
            images: string[];
            location: string | null;
            city: string | null;
            isFeatured: boolean;
            isUrgent: boolean;
            currency: string;
            viewCount: number;
            featuredUntil: Date | null;
            boostLevel: number;
        })[];
        pagination: {
            page: number;
            limit: number;
            total: number;
            pages: number;
        };
    }>;
    getListing(id: string): Promise<{
        user: {
            id: string;
            createdAt: Date;
            firstName: string | null;
            lastName: string | null;
            avatar: string | null;
        };
    } & {
        id: string;
        createdAt: Date;
        updatedAt: Date;
        title: string;
        description: string | null;
        category: string;
        phone: string | null;
        status: import(".prisma/client").$Enums.ListingStatus;
        userId: string;
        expiresAt: Date | null;
        price: Decimal;
        subcategory: string | null;
        condition: string | null;
        images: string[];
        location: string | null;
        city: string | null;
        isFeatured: boolean;
        isUrgent: boolean;
        currency: string;
        viewCount: number;
        featuredUntil: Date | null;
        boostLevel: number;
    }>;
    createListing(userId: string, dto: CreateListingDto): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        title: string;
        description: string | null;
        category: string;
        phone: string | null;
        status: import(".prisma/client").$Enums.ListingStatus;
        userId: string;
        expiresAt: Date | null;
        price: Decimal;
        subcategory: string | null;
        condition: string | null;
        images: string[];
        location: string | null;
        city: string | null;
        isFeatured: boolean;
        isUrgent: boolean;
        currency: string;
        viewCount: number;
        featuredUntil: Date | null;
        boostLevel: number;
    }>;
    updateListing(userId: string, listingId: string, dto: UpdateListingDto): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        title: string;
        description: string | null;
        category: string;
        phone: string | null;
        status: import(".prisma/client").$Enums.ListingStatus;
        userId: string;
        expiresAt: Date | null;
        price: Decimal;
        subcategory: string | null;
        condition: string | null;
        images: string[];
        location: string | null;
        city: string | null;
        isFeatured: boolean;
        isUrgent: boolean;
        currency: string;
        viewCount: number;
        featuredUntil: Date | null;
        boostLevel: number;
    }>;
    deleteListing(userId: string, listingId: string): Promise<{
        message: string;
    }>;
    getMyListings(userId: string, page?: number, limit?: number): Promise<{
        listings: {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            title: string;
            description: string | null;
            category: string;
            phone: string | null;
            status: import(".prisma/client").$Enums.ListingStatus;
            userId: string;
            expiresAt: Date | null;
            price: Decimal;
            subcategory: string | null;
            condition: string | null;
            images: string[];
            location: string | null;
            city: string | null;
            isFeatured: boolean;
            isUrgent: boolean;
            currency: string;
            viewCount: number;
            featuredUntil: Date | null;
            boostLevel: number;
        }[];
        pagination: {
            page: number;
            limit: number;
            total: number;
            pages: number;
        };
    }>;
    featureListing(userId: string, listingId: string): Promise<{
        message: string;
        featuredUntil: Date;
        creditsSpent: number;
    }>;
    boostListing(userId: string, listingId: string, boostType: 'boost' | 'urgent'): Promise<{
        message: string;
        endsAt: Date;
        creditsSpent: number;
    }>;
    getBoostPricing(): {
        feature: {
            price: number;
            duration: number;
        };
        boost: {
            price: number;
            duration: number;
        };
        urgent: {
            price: number;
            duration: number;
        };
    };
}
export {};
