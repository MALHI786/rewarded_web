import { ConfigService } from '@nestjs/config';
export declare class EmailService {
    private configService;
    private readonly logger;
    private transporter;
    constructor(configService: ConfigService);
    private initializeTransporter;
    private sendEmail;
    sendVerificationEmail(email: string, token: string): Promise<boolean>;
    sendPasswordResetEmail(email: string, token: string): Promise<boolean>;
    sendWithdrawalConfirmation(email: string, amount: number, paymentMethod: string, status: 'approved' | 'rejected', reason?: string): Promise<boolean>;
}
