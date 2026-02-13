/**
 * Ad Event Service
 * 
 * WHY: This service manages the complete lifecycle of ad interactions:
 *      AD_VIEW → AD_CLICK → AD_COMPLETION → REWARD_PENDING
 * 
 * No reward can be issued without proper server-side validation of each step.
 * This is critical for:
 * 1. Anti-fraud (detecting bot clicks, click farms)
 * 2. Ad network compliance (they verify our traffic quality)
 * 3. Revenue protection (no rewards for invalid traffic)
 */

import {
    Injectable,
    BadRequestException,
    NotFoundException,
    Logger,
} from '@nestjs/common';
import { PrismaService } from '../../../common/prisma.service';
import { v4 as uuidv4 } from 'uuid';
import {
    AdEventInput,
    AdEventType,
    AdEventValidationResult,
    AdDisplayData,
    AdUnitType,
    ValidationCheck,
} from '../types';
import { RateLimitingService } from './rate-limiting.service';
import { AdFraudService } from './ad-fraud.service';
import { Decimal } from '@prisma/client/runtime/library';

@Injectable()
export class AdEventService {
    private readonly logger = new Logger(AdEventService.name);

    // Minimum time between events (anti-bot)
    private readonly MIN_VIEW_DURATION_SECONDS = 3;
    private readonly MIN_CLICK_DELAY_SECONDS = 1;
    private readonly MIN_COMPLETION_DELAY_SECONDS = 5;

    constructor(
        private prisma: PrismaService,
        private rateLimiting: RateLimitingService,
        private fraudService: AdFraudService,
    ) {}

    /**
     * Step 1: Record AD_VIEW event
     * 
     * WHY: This creates a session and tracks that a user actually saw the ad.
     * Prevents rewards for ads that were never displayed.
     */
    async recordView(input: AdEventInput): Promise<{ sessionId: string; success: boolean }> {
        const { userId, adUnitId, ipAddress, deviceFingerprint, userAgent } = input;

        // Get ad unit with network
        const adUnit = await this.prisma.adUnit.findUnique({
            where: { id: adUnitId },
            include: { network: true },
        });

        if (!adUnit || !adUnit.isActive) {
            throw new NotFoundException('Ad unit not found or inactive');
        }

        // Check rate limits
        const rateLimitCheck = await this.rateLimiting.checkLimit({
            userId,
            ipAddress,
            deviceFingerprint,
            action: 'ad_view',
        });

        if (!rateLimitCheck.allowed) {
            throw new BadRequestException(`Rate limit exceeded. Try again ${rateLimitCheck.resetAt}`);
        }

        // Generate session ID for this ad interaction flow
        const sessionId = uuidv4();

        // Create the view event
        await this.prisma.adEvent.create({
            data: {
                userId,
                adUnitId,
                networkId: adUnit.networkId,
                eventType: 'AD_VIEW',
                sessionId,
                ipAddress,
                deviceFingerprint,
                userAgent,
                isValid: true, // Views are valid by default
                serverVerified: true,
                validatedAt: new Date(),
            },
        });

        this.logger.log(`AD_VIEW recorded: user=${userId}, adUnit=${adUnitId}, session=${sessionId}`);

        return { sessionId, success: true };
    }

    /**
     * Step 2: Record AD_CLICK event
     * 
     * WHY: Tracks user click AFTER viewing. Validates timing to prevent
     * bot clicks (clicks that happen too fast are suspicious).
     */
    async recordClick(input: AdEventInput): Promise<AdEventValidationResult> {
        const { userId, adUnitId, sessionId, ipAddress, deviceFingerprint, userAgent, viewDuration } = input;

        // Find the view event for this session
        const viewEvent = await this.prisma.adEvent.findFirst({
            where: {
                sessionId,
                userId,
                adUnitId,
                eventType: 'AD_VIEW',
            },
        });

        if (!viewEvent) {
            // No view = potential click fraud (click injection)
            await this.fraudService.logSuspiciousActivity({
                userId,
                eventType: 'CLICK_WITHOUT_VIEW',
                severity: 'HIGH',
                details: { sessionId, adUnitId, ipAddress },
            });

            return {
                isValid: false,
                reason: 'No view event found for this session',
                fraudScore: 80,
                requiresManualReview: true,
                checks: [{ name: 'view_exists', passed: false, details: 'Click without prior view' }],
            };
        }

        // Calculate time since view
        const timeSinceView = viewDuration || 
            Math.floor((Date.now() - viewEvent.eventTime.getTime()) / 1000);

        // Validate timing (too fast = bot)
        const checks: ValidationCheck[] = [];
        let fraudScore = 0;

        if (timeSinceView < this.MIN_VIEW_DURATION_SECONDS) {
            fraudScore += 30;
            checks.push({
                name: 'view_duration',
                passed: false,
                details: `View duration ${timeSinceView}s < minimum ${this.MIN_VIEW_DURATION_SECONDS}s`,
            });
        } else {
            checks.push({ name: 'view_duration', passed: true });
        }

        // Check rate limits
        const rateLimitCheck = await this.rateLimiting.checkLimit({
            userId,
            ipAddress,
            deviceFingerprint,
            action: 'ad_click',
        });

        if (!rateLimitCheck.allowed) {
            fraudScore += 40;
            checks.push({
                name: 'rate_limit',
                passed: false,
                details: 'Click rate limit exceeded',
            });
        } else {
            checks.push({ name: 'rate_limit', passed: true });
        }

        const isValid = fraudScore < 50;

        // Record the click event
        await this.prisma.adEvent.create({
            data: {
                userId,
                adUnitId,
                networkId: viewEvent.networkId,
                eventType: 'AD_CLICK',
                sessionId,
                viewDuration: timeSinceView,
                ipAddress,
                deviceFingerprint,
                userAgent,
                isValid,
                serverVerified: true,
                validatedAt: new Date(),
                validationReason: isValid ? null : checks.filter(c => !c.passed).map(c => c.details).join('; '),
            },
        });

        this.logger.log(`AD_CLICK recorded: session=${sessionId}, valid=${isValid}, fraudScore=${fraudScore}`);

        return {
            isValid,
            reason: isValid ? undefined : 'Failed validation checks',
            fraudScore,
            requiresManualReview: fraudScore >= 30 && fraudScore < 50,
            checks,
        };
    }

    /**
     * Step 3: Record AD_COMPLETION event
     * 
     * WHY: This is the most important step - user completed the required action.
     * This triggers reward creation in PENDING status.
     * 
     * Server-side validation ensures:
     * 1. User actually viewed and clicked the ad
     * 2. Enough time passed (not a bot)
     * 3. Rate limits not exceeded
     * 4. No duplicate completions
     */
    async recordCompletion(input: AdEventInput): Promise<{
        isValid: boolean;
        rewardClaimId?: string;
        pendingAmount?: number;
        fraudScore: number;
        reason?: string;
    }> {
        const { userId, adUnitId, sessionId, ipAddress, deviceFingerprint, userAgent } = input;

        // Get ad unit with network
        const adUnit = await this.prisma.adUnit.findUnique({
            where: { id: adUnitId },
            include: { network: true },
        });

        if (!adUnit) {
            throw new NotFoundException('Ad unit not found');
        }

        // Find previous events in this session
        const sessionEvents = await this.prisma.adEvent.findMany({
            where: { sessionId, userId, adUnitId },
            orderBy: { eventTime: 'asc' },
        });

        const viewEvent = sessionEvents.find(e => e.eventType === 'AD_VIEW');
        const clickEvent = sessionEvents.find(e => e.eventType === 'AD_CLICK');

        // Validation checks
        const checks: ValidationCheck[] = [];
        let fraudScore = 0;

        // Check 1: View exists
        if (adUnit.requiresView && !viewEvent) {
            fraudScore += 40;
            checks.push({ name: 'view_required', passed: false, details: 'No view recorded' });
        } else {
            checks.push({ name: 'view_required', passed: true });
        }

        // Check 2: Click exists (if required)
        if (adUnit.requiresClick && !clickEvent) {
            fraudScore += 30;
            checks.push({ name: 'click_required', passed: false, details: 'No click recorded' });
        } else {
            checks.push({ name: 'click_required', passed: true });
        }

        // Check 3: Timing validation
        if (viewEvent) {
            const totalDuration = Math.floor((Date.now() - viewEvent.eventTime.getTime()) / 1000);
            if (totalDuration < adUnit.minViewDuration) {
                fraudScore += 25;
                checks.push({
                    name: 'min_duration',
                    passed: false,
                    details: `Duration ${totalDuration}s < required ${adUnit.minViewDuration}s`,
                });
            } else {
                checks.push({ name: 'min_duration', passed: true });
            }
        }

        // Check 4: Rate limits
        const rateLimitCheck = await this.rateLimiting.checkLimit({
            userId,
            ipAddress,
            deviceFingerprint,
            action: 'ad_completion',
        });

        if (!rateLimitCheck.allowed) {
            fraudScore += 50;
            checks.push({ name: 'rate_limit', passed: false, details: 'Completion rate limit exceeded' });
        } else {
            checks.push({ name: 'rate_limit', passed: true });
        }

        // Check 5: Duplicate completion
        const existingCompletion = await this.prisma.adEvent.findFirst({
            where: {
                sessionId,
                eventType: 'AD_COMPLETION',
            },
        });

        if (existingCompletion) {
            fraudScore += 100;
            checks.push({ name: 'duplicate', passed: false, details: 'Session already completed' });
        } else {
            checks.push({ name: 'duplicate', passed: true });
        }

        // Check 6: User daily limit for this ad unit
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const todayCompletions = await this.prisma.adEvent.count({
            where: {
                userId,
                adUnitId,
                eventType: 'AD_COMPLETION',
                isValid: true,
                eventTime: { gte: today },
            },
        });

        if (adUnit.dailyLimit && todayCompletions >= adUnit.dailyLimit) {
            fraudScore += 30;
            checks.push({ name: 'daily_limit', passed: false, details: `Daily limit ${adUnit.dailyLimit} reached` });
        } else {
            checks.push({ name: 'daily_limit', passed: true });
        }

        // Determine validity
        const isValid = fraudScore < 50;
        const requiresReview = fraudScore >= 30 && fraudScore < 50;

        // Create completion event
        const completionEvent = await this.prisma.adEvent.create({
            data: {
                userId,
                adUnitId,
                networkId: adUnit.networkId,
                eventType: 'AD_COMPLETION',
                sessionId,
                clickToComplete: clickEvent
                    ? Math.floor((Date.now() - clickEvent.eventTime.getTime()) / 1000)
                    : null,
                ipAddress,
                deviceFingerprint,
                userAgent,
                isValid,
                serverVerified: true,
                validatedAt: new Date(),
                validationReason: isValid ? null : checks.filter(c => !c.passed).map(c => c.details).join('; '),
            },
        });

        // If valid or needs review, create pending reward claim
        let rewardClaimId: string | undefined;
        let pendingAmount: number | undefined;

        if (isValid || requiresReview) {
            const rewardClaim = await this.prisma.rewardClaim.create({
                data: {
                    userId,
                    adUnitId,
                    networkId: adUnit.networkId,
                    adEventId: completionEvent.id,
                    sessionId,
                    grossAmount: adUnit.payoutAmount,
                    platformCut: adUnit.platformPayout,
                    userAmount: adUnit.userPayout,
                    status: requiresReview ? 'PENDING' : 'VALIDATING',
                    pendingAt: new Date(),
                    validatingAt: requiresReview ? null : new Date(),
                    fraudCheckResults: { fraudScore, checks: checks.map(c => ({ ...c })) } as any,
                },
            });

            rewardClaimId = rewardClaim.id;
            pendingAmount = parseFloat(adUnit.userPayout.toString());
        }

        this.logger.log(
            `AD_COMPLETION recorded: session=${sessionId}, valid=${isValid}, ` +
            `fraudScore=${fraudScore}, rewardClaimId=${rewardClaimId}`
        );

        return {
            isValid,
            rewardClaimId,
            pendingAmount,
            fraudScore,
            reason: isValid ? undefined : checks.filter(c => !c.passed).map(c => c.details).join('; '),
        };
    }

    /**
     * Get available ad units for user
     * 
     * WHY: Returns ad units with required compliance elements:
     * - Clear "Sponsored" label
     * - Disclaimer about earning credits
     * - Instructions for completion
     */
    async getAvailableAdUnits(
        userId: string,
        category?: string,
        type?: AdUnitType,
    ): Promise<AdDisplayData[]> {
        const where: any = { isActive: true };
        if (category) where.category = category;
        if (type) where.type = type;

        const adUnits = await this.prisma.adUnit.findMany({
            where,
            include: { network: true },
            orderBy: { userPayout: 'desc' },
            take: 50,
        });

        // Generate display data with compliance elements
        return adUnits.map(adUnit => {
            const sessionId = uuidv4();
            
            return {
                adUnit: {
                    id: adUnit.id,
                    title: adUnit.title,
                    description: adUnit.description,
                    iconUrl: adUnit.iconUrl,
                    instructions: adUnit.instructions,
                    type: adUnit.type as AdUnitType,
                    youWillEarn: parseFloat(adUnit.userPayout.toString()),
                    minViewDuration: adUnit.minViewDuration,
                },
                // COMPLIANCE: These MUST be displayed to user
                disclaimer: adUnit.disclaimer || 
                    'This is a sponsored offer. Complete the required action to earn credits. ' +
                    'Only participate if you are genuinely interested.',
                sponsorLabel: 'Sponsored',
                sessionId,
                trackingUrl: `${adUnit.targetUrl}?subId=${userId}&sessionId=${sessionId}&adUnitId=${adUnit.externalId}`,
                policyReminder: 'Do not click if you are not interested. Fraudulent activity will result in account suspension.',
            };
        });
    }

    /**
     * Start an ad interaction session
     * 
     * WHY: This is called when user clicks "Start Offer" button.
     * Creates session, records view, and returns tracking URL.
     */
    async startAdSession(
        userId: string,
        adUnitId: string,
        ipAddress: string,
        deviceFingerprint?: string,
        userAgent?: string,
    ): Promise<AdDisplayData> {
        const adUnit = await this.prisma.adUnit.findUnique({
            where: { id: adUnitId },
            include: { network: true },
        });

        if (!adUnit || !adUnit.isActive) {
            throw new NotFoundException('Ad unit not found or inactive');
        }

        // Run fraud pre-check
        const fraudCheck = await this.fraudService.preSessionCheck({
            userId,
            ipAddress,
            deviceFingerprint,
            userAgent,
            adUnitId,
        });

        if (!fraudCheck.allowed) {
            throw new BadRequestException(fraudCheck.reason || 'Unable to start offer at this time');
        }

        // Record view and get session
        const { sessionId } = await this.recordView({
            userId,
            adUnitId,
            sessionId: uuidv4(), // Will be replaced
            eventType: AdEventType.AD_VIEW,
            ipAddress,
            deviceFingerprint,
            userAgent,
        });

        const trackingUrl = `${adUnit.targetUrl}?subId=${userId}&sessionId=${sessionId}&adUnitId=${adUnit.externalId}`;

        return {
            adUnit: {
                id: adUnit.id,
                title: adUnit.title,
                description: adUnit.description,
                iconUrl: adUnit.iconUrl,
                instructions: adUnit.instructions,
                type: adUnit.type as AdUnitType,
                youWillEarn: parseFloat(adUnit.userPayout.toString()),
                minViewDuration: adUnit.minViewDuration,
            },
            disclaimer: adUnit.disclaimer || 
                'This is a sponsored offer. Complete the required action to earn credits.',
            sponsorLabel: 'Sponsored',
            sessionId,
            trackingUrl,
            policyReminder: 'Only complete if genuinely interested. Fraudulent activity will result in account suspension.',
        };
    }
}
