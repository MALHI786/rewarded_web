import { Module, Global } from '@nestjs/common';
import { PrismaService } from './prisma.service';
import { EmailService } from './email.service';

@Global()
@Module({
    providers: [PrismaService, EmailService],
    exports: [PrismaService, EmailService],
})
export class CommonModule { }
