/**
 * Compliance Module
 * 
 * WHY: Central module for all production compliance features:
 * - Production safety (kill switches, suspicious activity detection)
 * - Compliance guards (reward delays, self-referral blocking, multi-account)
 * - Withdrawal compliance (thresholds, approval, fees)
 * - Network compliance (CPA postback validation, AdSense display-only)
 * - User notices (legal disclaimers, earning notices)
 */

import { Module } from '@nestjs/common';
import { ComplianceController } from './compliance.controller';
import { ProductionSafetyService } from './production-safety.service';
import { ComplianceGuardsService } from './compliance-guards.service';
import { WithdrawalComplianceService } from './withdrawal-compliance.service';
import { CPAPostbackValidator, AdSenseComplianceService } from './network-compliance.service';
import { UserNoticesService } from './user-notices.service';
import { CommonModule } from '../../common/common.module';

@Module({
    imports: [CommonModule],
    controllers: [ComplianceController],
    providers: [
        // Production safety
        ProductionSafetyService,
        
        // Compliance guards
        ComplianceGuardsService,
        
        // Withdrawal compliance
        WithdrawalComplianceService,
        
        // Network compliance
        CPAPostbackValidator,
        AdSenseComplianceService,
        
        // User notices
        UserNoticesService,
    ],
    exports: [
        ProductionSafetyService,
        ComplianceGuardsService,
        WithdrawalComplianceService,
        CPAPostbackValidator,
        AdSenseComplianceService,
        UserNoticesService,
    ],
})
export class ComplianceModule {}
