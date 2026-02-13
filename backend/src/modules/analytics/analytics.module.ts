/**
 * Analytics Module
 * 
 * Provides traffic analytics, conversion tracking, quality scoring,
 * and trust/transparency features for ad network compliance.
 */

import { Module } from '@nestjs/common';
import { CommonModule } from '../../common';
import { TrafficAnalyticsService } from './traffic-analytics.service';
import { TrafficQualityService } from './traffic-quality.service';
import { AdminAnalyticsService } from './admin-analytics.service';
import { TrustService } from './trust.service';
import { AnalyticsController } from './analytics.controller';

@Module({
    imports: [CommonModule],
    controllers: [AnalyticsController],
    providers: [
        TrafficAnalyticsService,
        TrafficQualityService,
        AdminAnalyticsService,
        TrustService,
    ],
    exports: [
        TrafficAnalyticsService,
        TrafficQualityService,
        AdminAnalyticsService,
        TrustService,
    ],
})
export class AnalyticsModule {}
