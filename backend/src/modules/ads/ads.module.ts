/**
 * Ads Module
 * 
 * WHY: Central module for the ad monetization system.
 * Wires together all services, adapters, and controllers.
 * 
 * Components:
 * - AdEventService: Handles view/click/completion lifecycle
 * - RewardLifecycleService: Manages pending→confirmed→credited flow
 * - RateLimitingService: Prevents abuse
 * - AdFraudService: Detects fraud patterns
 * - Network Adapters: Abstract different ad networks
 */

import { Module } from '@nestjs/common';
import { AdsController } from './ads.controller';
import { AdEventService } from './services/ad-event.service';
import { RewardLifecycleService } from './services/reward-lifecycle.service';
import { RateLimitingService } from './services/rate-limiting.service';
import { AdFraudService } from './services/ad-fraud.service';
import { CPANetworkAdapter } from './adapters/cpa-network.adapter';
import { DirectSponsorAdapter } from './adapters/direct-sponsor.adapter';
import { AdNetworkRegistry } from './adapters/network-registry';
import { CommonModule } from '../../common/common.module';
import { WalletModule } from '../wallet/wallet.module';

@Module({
    imports: [
        CommonModule,
        WalletModule,
    ],
    controllers: [AdsController],
    providers: [
        // Core Services
        AdEventService,
        RewardLifecycleService,
        RateLimitingService,
        AdFraudService,
        
        // Network Adapters
        CPANetworkAdapter,
        DirectSponsorAdapter,
        AdNetworkRegistry,
    ],
    exports: [
        AdEventService,
        RewardLifecycleService,
        RateLimitingService,
        AdFraudService,
        AdNetworkRegistry,
    ],
})
export class AdsModule {}
