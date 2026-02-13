import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ConfigModule } from '@nestjs/config';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { CommonModule } from './common';
import { AuthModule, JwtAuthGuard } from './modules/auth';
import { RewardsModule } from './modules/rewards';
import { WalletModule } from './modules/wallet';
import { MarketplaceModule } from './modules/marketplace';
import { AdminModule } from './modules/admin';
import { FraudModule } from './modules/fraud';
import { AdsModule } from './modules/ads';
import { AnalyticsModule } from './modules/analytics';
import { ComplianceModule } from './modules/compliance';

@Module({
  imports: [
    // Configuration
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),

    // Rate limiting
    ThrottlerModule.forRoot([
      {
        name: 'short',
        ttl: 1000,
        limit: 10,
      },
      {
        name: 'medium',
        ttl: 10000,
        limit: 50,
      },
      {
        name: 'long',
        ttl: 60000,
        limit: 100,
      },
    ]),

    // Core modules
    CommonModule,
    AuthModule,
    RewardsModule,
    WalletModule,
    MarketplaceModule,
    AdminModule,
    FraudModule,
    AdsModule,
    AnalyticsModule,
    ComplianceModule,
  ],
  providers: [
    // Global JWT guard
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
    // Global throttler guard
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule { }
