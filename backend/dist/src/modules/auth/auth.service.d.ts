import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../common/prisma.service';
import { EmailService } from '../../common/email.service';
import { RegisterDto, LoginDto } from './dto';
export declare class AuthService {
    private prisma;
    private jwtService;
    private configService;
    private emailService;
    private readonly logger;
    constructor(prisma: PrismaService, jwtService: JwtService, configService: ConfigService, emailService: EmailService);
    register(dto: RegisterDto): Promise<{
        message: string;
        userId: string;
    }>;
    login(dto: LoginDto): Promise<{
        accessToken: string;
        refreshToken: string;
        user: {
            id: string;
            email: string;
            firstName: string | null;
            lastName: string | null;
            emailVerified: boolean;
            role: import(".prisma/client").$Enums.UserRole;
        };
    }>;
    verifyEmail(token: string): Promise<{
        message: string;
    }>;
    resendVerificationEmail(userId: string): Promise<{
        message: string;
    }>;
    forgotPassword(email: string): Promise<{
        message: string;
    }>;
    resetPassword(token: string, newPassword: string): Promise<{
        message: string;
    }>;
    refreshTokens(refreshToken: string): Promise<{
        accessToken: string;
        refreshToken: string;
    }>;
    logout(refreshToken: string): Promise<{
        message: string;
    }>;
    validateGoogleUser(profile: any): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        email: string;
        googleId: string | null;
        passwordHash: string | null;
        phone: string | null;
        firstName: string | null;
        lastName: string | null;
        avatar: string | null;
        emailVerified: boolean;
        emailVerifyToken: string | null;
        phoneVerified: boolean;
        resetToken: string | null;
        resetTokenExpiry: Date | null;
        role: import(".prisma/client").$Enums.UserRole;
        status: import(".prisma/client").$Enums.UserStatus;
        lastLoginAt: Date | null;
    }>;
    private generateTokens;
    validateUser(userId: string): Promise<({
        wallet: {
            id: string;
            updatedAt: Date;
            creditsBalance: import("@prisma/client/runtime/library").Decimal;
            pendingBalance: import("@prisma/client/runtime/library").Decimal;
            lifetimeEarned: import("@prisma/client/runtime/library").Decimal;
            lifetimeWithdrawn: import("@prisma/client/runtime/library").Decimal;
            lifetimeSpent: import("@prisma/client/runtime/library").Decimal;
            userId: string;
        } | null;
    } & {
        id: string;
        createdAt: Date;
        updatedAt: Date;
        email: string;
        googleId: string | null;
        passwordHash: string | null;
        phone: string | null;
        firstName: string | null;
        lastName: string | null;
        avatar: string | null;
        emailVerified: boolean;
        emailVerifyToken: string | null;
        phoneVerified: boolean;
        resetToken: string | null;
        resetTokenExpiry: Date | null;
        role: import(".prisma/client").$Enums.UserRole;
        status: import(".prisma/client").$Enums.UserStatus;
        lastLoginAt: Date | null;
    }) | null>;
}
