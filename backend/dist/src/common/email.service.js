"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var EmailService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.EmailService = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const nodemailer = __importStar(require("nodemailer"));
let EmailService = EmailService_1 = class EmailService {
    configService;
    logger = new common_1.Logger(EmailService_1.name);
    transporter = null;
    constructor(configService) {
        this.configService = configService;
        this.initializeTransporter();
    }
    initializeTransporter() {
        const smtpHost = this.configService.get('SMTP_HOST');
        const smtpPort = this.configService.get('SMTP_PORT');
        const smtpUser = this.configService.get('SMTP_USER');
        const smtpPass = this.configService.get('SMTP_PASS');
        if (!smtpHost || !smtpUser || !smtpPass) {
            this.logger.warn('SMTP not configured. Emails will be logged instead of sent.');
            return;
        }
        this.transporter = nodemailer.createTransport({
            host: smtpHost,
            port: smtpPort || 587,
            secure: smtpPort === 465,
            auth: {
                user: smtpUser,
                pass: smtpPass,
            },
        });
        this.logger.log('SMTP transporter initialized');
    }
    async sendEmail(options) {
        const fromAddress = this.configService.get('SMTP_FROM') || 'noreply@rewardsmarket.com';
        if (!this.transporter) {
            this.logger.log(`[EMAIL LOG] To: ${options.to}`);
            this.logger.log(`[EMAIL LOG] Subject: ${options.subject}`);
            this.logger.log(`[EMAIL LOG] Content: ${options.text || options.html}`);
            return true;
        }
        try {
            await this.transporter.sendMail({
                from: fromAddress,
                to: options.to,
                subject: options.subject,
                text: options.text,
                html: options.html,
            });
            this.logger.log(`Email sent to ${options.to}`);
            return true;
        }
        catch (error) {
            this.logger.error(`Failed to send email to ${options.to}:`, error);
            return false;
        }
    }
    async sendVerificationEmail(email, token) {
        const appUrl = this.configService.get('APP_URL') || 'http://localhost:3000';
        const verifyUrl = `${appUrl}/verify-email?token=${token}`;
        return this.sendEmail({
            to: email,
            subject: 'Verify Your Email - RewardsMarket',
            html: `
                <!DOCTYPE html>
                <html>
                <head>
                    <meta charset="utf-8">
                    <title>Verify Your Email</title>
                </head>
                <body style="font-family: Arial, sans-serif; background-color: #f4f4f4; margin: 0; padding: 20px;">
                    <div style="max-width: 600px; margin: 0 auto; background: white; border-radius: 8px; overflow: hidden;">
                        <div style="background: linear-gradient(135deg, #a855f7, #ec4899); padding: 30px; text-align: center;">
                            <h1 style="color: white; margin: 0;">RewardsMarket</h1>
                        </div>
                        <div style="padding: 30px;">
                            <h2 style="color: #333;">Verify Your Email Address</h2>
                            <p style="color: #666; line-height: 1.6;">
                                Thanks for signing up! Please click the button below to verify your email address and start earning credits.
                            </p>
                            <div style="text-align: center; margin: 30px 0;">
                                <a href="${verifyUrl}" style="display: inline-block; background: linear-gradient(135deg, #a855f7, #ec4899); color: white; text-decoration: none; padding: 15px 30px; border-radius: 8px; font-weight: bold;">
                                    Verify Email
                                </a>
                            </div>
                            <p style="color: #999; font-size: 14px;">
                                Or copy and paste this link: <br>
                                <a href="${verifyUrl}" style="color: #a855f7;">${verifyUrl}</a>
                            </p>
                            <hr style="border: none; border-top: 1px solid #eee; margin: 30px 0;">
                            <p style="color: #999; font-size: 12px;">
                                If you didn't create an account, you can safely ignore this email.
                            </p>
                        </div>
                    </div>
                </body>
                </html>
            `,
            text: `
                Verify Your Email - RewardsMarket

                Thanks for signing up! Please click the link below to verify your email address:

                ${verifyUrl}

                If you didn't create an account, you can safely ignore this email.
            `,
        });
    }
    async sendPasswordResetEmail(email, token) {
        const appUrl = this.configService.get('APP_URL') || 'http://localhost:3000';
        const resetUrl = `${appUrl}/reset-password?token=${token}`;
        return this.sendEmail({
            to: email,
            subject: 'Reset Your Password - RewardsMarket',
            html: `
                <!DOCTYPE html>
                <html>
                <head>
                    <meta charset="utf-8">
                    <title>Reset Your Password</title>
                </head>
                <body style="font-family: Arial, sans-serif; background-color: #f4f4f4; margin: 0; padding: 20px;">
                    <div style="max-width: 600px; margin: 0 auto; background: white; border-radius: 8px; overflow: hidden;">
                        <div style="background: linear-gradient(135deg, #a855f7, #ec4899); padding: 30px; text-align: center;">
                            <h1 style="color: white; margin: 0;">RewardsMarket</h1>
                        </div>
                        <div style="padding: 30px;">
                            <h2 style="color: #333;">Reset Your Password</h2>
                            <p style="color: #666; line-height: 1.6;">
                                We received a request to reset your password. Click the button below to create a new password.
                            </p>
                            <div style="text-align: center; margin: 30px 0;">
                                <a href="${resetUrl}" style="display: inline-block; background: linear-gradient(135deg, #a855f7, #ec4899); color: white; text-decoration: none; padding: 15px 30px; border-radius: 8px; font-weight: bold;">
                                    Reset Password
                                </a>
                            </div>
                            <p style="color: #999; font-size: 14px;">
                                Or copy and paste this link: <br>
                                <a href="${resetUrl}" style="color: #a855f7;">${resetUrl}</a>
                            </p>
                            <p style="color: #ff6b6b; font-size: 14px;">
                                ⚠️ This link will expire in 1 hour.
                            </p>
                            <hr style="border: none; border-top: 1px solid #eee; margin: 30px 0;">
                            <p style="color: #999; font-size: 12px;">
                                If you didn't request a password reset, please ignore this email or contact support if you have concerns.
                            </p>
                        </div>
                    </div>
                </body>
                </html>
            `,
            text: `
                Reset Your Password - RewardsMarket

                We received a request to reset your password. Click the link below to create a new password:

                ${resetUrl}

                This link will expire in 1 hour.

                If you didn't request a password reset, please ignore this email.
            `,
        });
    }
    async sendWithdrawalConfirmation(email, amount, paymentMethod, status, reason) {
        const statusColor = status === 'approved' ? '#22c55e' : '#ef4444';
        const statusText = status === 'approved' ? 'Approved' : 'Rejected';
        return this.sendEmail({
            to: email,
            subject: `Withdrawal ${statusText} - RewardsMarket`,
            html: `
                <!DOCTYPE html>
                <html>
                <head>
                    <meta charset="utf-8">
                    <title>Withdrawal ${statusText}</title>
                </head>
                <body style="font-family: Arial, sans-serif; background-color: #f4f4f4; margin: 0; padding: 20px;">
                    <div style="max-width: 600px; margin: 0 auto; background: white; border-radius: 8px; overflow: hidden;">
                        <div style="background: linear-gradient(135deg, #a855f7, #ec4899); padding: 30px; text-align: center;">
                            <h1 style="color: white; margin: 0;">RewardsMarket</h1>
                        </div>
                        <div style="padding: 30px;">
                            <h2 style="color: #333;">Withdrawal ${statusText}</h2>
                            <div style="background: ${statusColor}20; border-left: 4px solid ${statusColor}; padding: 15px; margin: 20px 0;">
                                <p style="color: ${statusColor}; margin: 0; font-weight: bold;">
                                    Your withdrawal of ${amount} credits has been ${status}.
                                </p>
                            </div>
                            <p style="color: #666;"><strong>Amount:</strong> ${amount} credits</p>
                            <p style="color: #666;"><strong>Payment Method:</strong> ${paymentMethod}</p>
                            ${reason ? `<p style="color: #666;"><strong>Reason:</strong> ${reason}</p>` : ''}
                            ${status === 'approved' ? `
                                <p style="color: #666; line-height: 1.6;">
                                    The payment will be processed within 24-48 hours.
                                </p>
                            ` : ''}
                            <hr style="border: none; border-top: 1px solid #eee; margin: 30px 0;">
                            <p style="color: #999; font-size: 12px;">
                                If you have any questions, please contact our support team.
                            </p>
                        </div>
                    </div>
                </body>
                </html>
            `,
            text: `
                Withdrawal ${statusText} - RewardsMarket

                Your withdrawal of ${amount} credits has been ${status}.

                Amount: ${amount} credits
                Payment Method: ${paymentMethod}
                ${reason ? `Reason: ${reason}` : ''}

                ${status === 'approved' ? 'The payment will be processed within 24-48 hours.' : ''}

                If you have any questions, please contact our support team.
            `,
        });
    }
};
exports.EmailService = EmailService;
exports.EmailService = EmailService = EmailService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [config_1.ConfigService])
], EmailService);
//# sourceMappingURL=email.service.js.map