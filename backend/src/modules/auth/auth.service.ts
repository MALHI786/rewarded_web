import {
    Injectable,
    UnauthorizedException,
    ConflictException,
    BadRequestException,
    Logger,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import { v4 as uuidv4 } from 'uuid';
import { PrismaService } from '../../common/prisma.service';
import { EmailService } from '../../common/email.service';
import { RegisterDto, LoginDto } from './dto';

@Injectable()
export class AuthService {
    private readonly logger = new Logger(AuthService.name);

    constructor(
        private prisma: PrismaService,
        private jwtService: JwtService,
        private configService: ConfigService,
        private emailService: EmailService,
    ) { }

    async register(dto: RegisterDto) {
        // Check if user exists
        const existingUser = await this.prisma.user.findUnique({
            where: { email: dto.email.toLowerCase() },
        });

        if (existingUser) {
            throw new ConflictException('Email already registered');
        }

        // Hash password
        const passwordHash = await bcrypt.hash(dto.password, 12);
        const emailVerifyToken = uuidv4();

        // Create user with wallet
        const user = await this.prisma.user.create({
            data: {
                email: dto.email.toLowerCase(),
                passwordHash,
                firstName: dto.firstName,
                lastName: dto.lastName,
                emailVerifyToken,
                wallet: {
                    create: {}, // Creates associated wallet with default values
                },
            },
            include: { wallet: true },
        });

        // Send verification email
        this.emailService.sendVerificationEmail(user.email, emailVerifyToken)
            .then(() => this.logger.log(`Verification email sent to ${user.email}`))
            .catch(err => this.logger.error(`Failed to send verification email: ${err.message}`));

        return {
            message: 'Registration successful. Please verify your email.',
            userId: user.id,
        };
    }

    async login(dto: LoginDto) {
        const user = await this.prisma.user.findUnique({
            where: { email: dto.email.toLowerCase() },
        });

        if (!user || !user.passwordHash) {
            throw new UnauthorizedException('Invalid credentials');
        }

        const passwordValid = await bcrypt.compare(dto.password, user.passwordHash);
        if (!passwordValid) {
            throw new UnauthorizedException('Invalid credentials');
        }

        if (user.status === 'BANNED') {
            throw new UnauthorizedException('Account has been banned');
        }

        if (user.status === 'SUSPENDED') {
            throw new UnauthorizedException('Account is suspended');
        }

        // Generate tokens
        const tokens = await this.generateTokens(user.id, user.email, user.role);

        // Update last login
        await this.prisma.user.update({
            where: { id: user.id },
            data: { lastLoginAt: new Date() },
        });

        return {
            user: {
                id: user.id,
                email: user.email,
                firstName: user.firstName,
                lastName: user.lastName,
                emailVerified: user.emailVerified,
                role: user.role,
            },
            ...tokens,
        };
    }

    async verifyEmail(token: string) {
        const user = await this.prisma.user.findFirst({
            where: { emailVerifyToken: token },
        });

        if (!user) {
            throw new BadRequestException('Invalid verification token');
        }

        await this.prisma.user.update({
            where: { id: user.id },
            data: {
                emailVerified: true,
                emailVerifyToken: null,
            },
        });

        return { message: 'Email verified successfully' };
    }

    async resendVerificationEmail(userId: string) {
        const user = await this.prisma.user.findUnique({
            where: { id: userId },
        });

        if (!user) {
            throw new BadRequestException('User not found');
        }

        if (user.emailVerified) {
            throw new BadRequestException('Email already verified');
        }

        // Generate new token if not exists
        const emailVerifyToken = user.emailVerifyToken || uuidv4();

        await this.prisma.user.update({
            where: { id: userId },
            data: { emailVerifyToken },
        });

        // Send verification email
        await this.emailService.sendVerificationEmail(user.email, emailVerifyToken)
            .then(() => this.logger.log(`Verification email resent to ${user.email}`))
            .catch(err => this.logger.error(`Failed to resend verification email: ${err.message}`));

        return { message: 'Verification email sent. Please check your inbox.' };
    }

    async forgotPassword(email: string) {
        const user = await this.prisma.user.findUnique({
            where: { email: email.toLowerCase() },
        });

        // Always return success to prevent email enumeration
        if (!user) {
            return { message: 'If the email exists, a reset link has been sent' };
        }

        const resetToken = uuidv4();
        const resetTokenExpiry = new Date(Date.now() + 3600000); // 1 hour

        await this.prisma.user.update({
            where: { id: user.id },
            data: { resetToken, resetTokenExpiry },
        });

        // Send reset email
        this.emailService.sendPasswordResetEmail(user.email, resetToken)
            .then(() => this.logger.log(`Password reset email sent to ${user.email}`))
            .catch(err => this.logger.error(`Failed to send password reset email: ${err.message}`));

        return { message: 'If the email exists, a reset link has been sent' };
    }

    async resetPassword(token: string, newPassword: string) {
        const user = await this.prisma.user.findFirst({
            where: {
                resetToken: token,
                resetTokenExpiry: { gt: new Date() },
            },
        });

        if (!user) {
            throw new BadRequestException('Invalid or expired reset token');
        }

        const passwordHash = await bcrypt.hash(newPassword, 12);

        await this.prisma.user.update({
            where: { id: user.id },
            data: {
                passwordHash,
                resetToken: null,
                resetTokenExpiry: null,
            },
        });

        return { message: 'Password reset successful' };
    }

    async refreshTokens(refreshToken: string) {
        const storedToken = await this.prisma.refreshToken.findUnique({
            where: { token: refreshToken },
            include: { user: true },
        });

        if (!storedToken || storedToken.expiresAt < new Date()) {
            throw new UnauthorizedException('Invalid refresh token');
        }

        // Delete old refresh token
        await this.prisma.refreshToken.delete({
            where: { id: storedToken.id },
        });

        // Generate new tokens
        return this.generateTokens(
            storedToken.user.id,
            storedToken.user.email,
            storedToken.user.role,
        );
    }

    async logout(refreshToken: string) {
        await this.prisma.refreshToken.deleteMany({
            where: { token: refreshToken },
        });

        return { message: 'Logged out successfully' };
    }

    async validateGoogleUser(profile: any) {
        const { id: googleId, emails, name, photos } = profile;
        const email = emails[0].value;

        let user = await this.prisma.user.findFirst({
            where: { OR: [{ googleId }, { email }] },
        });

        if (!user) {
            // Create new user from Google
            user = await this.prisma.user.create({
                data: {
                    email,
                    googleId,
                    firstName: name?.givenName,
                    lastName: name?.familyName,
                    avatar: photos?.[0]?.value,
                    emailVerified: true,
                    wallet: { create: {} },
                },
            });
        } else if (!user.googleId) {
            // Link Google account to existing user
            user = await this.prisma.user.update({
                where: { id: user.id },
                data: { googleId, emailVerified: true },
            });
        }

        return user;
    }

    private async generateTokens(userId: string, email: string, role: string) {
        const payload = { sub: userId, email, role };

        const accessToken = this.jwtService.sign(payload, {
            secret: this.configService.get('JWT_SECRET'),
            expiresIn: this.configService.get('JWT_EXPIRES_IN'),
        });

        const refreshToken = uuidv4();
        const refreshExpiresIn = this.configService.get('JWT_REFRESH_EXPIRES_IN') || '7d';
        const expiresAt = new Date();
        expiresAt.setDate(expiresAt.getDate() + parseInt(refreshExpiresIn));

        // Store refresh token
        await this.prisma.refreshToken.create({
            data: {
                token: refreshToken,
                userId,
                expiresAt,
            },
        });

        return { accessToken, refreshToken };
    }

    async validateUser(userId: string) {
        return this.prisma.user.findUnique({
            where: { id: userId },
            include: { wallet: true },
        });
    }
}
