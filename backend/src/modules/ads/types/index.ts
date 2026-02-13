/**
 * Ad Platform Abstraction Layer - Type Definitions
 * 
 * WHY: These interfaces allow multiple ad networks (AdSense, CPA networks, direct sponsors)
 * to be plugged in without changing core business logic. Each network implements
 * the IAdNetworkAdapter interface.
 */

// ==================== AD NETWORK ADAPTER INTERFACE ====================

/**
 * Interface that all ad network adapters must implement.
 * This abstraction allows swapping or adding new networks without code changes.
 */
export interface IAdNetworkAdapter {
    readonly networkType: AdNetworkType;
    readonly networkName: string;

    // Initialize the adapter with configuration
    initialize(config: AdNetworkConfig): Promise<void>;

    // Validate incoming postback/callback from the network
    validatePostback(data: PostbackData, signature?: string): Promise<PostbackValidationResult>;

    // Generate tracking URL for user to complete offer
    generateTrackingUrl(adUnit: AdUnitInfo, userId: string, sessionId: string): string;

    // Fetch available ad units from the network (if supported)
    fetchAdUnits?(): Promise<ExternalAdUnit[]>;

    // Report fraud/invalid activity back to network
    reportInvalidActivity?(data: InvalidActivityReport): Promise<void>;
}

// ==================== ENUMS ====================

export enum AdNetworkType {
    ADSENSE = 'ADSENSE',
    CPA_NETWORK = 'CPA_NETWORK',
    DIRECT_SPONSOR = 'DIRECT_SPONSOR',
    AFFILIATE = 'AFFILIATE',
}

export enum AdEventType {
    AD_VIEW = 'AD_VIEW',
    AD_CLICK = 'AD_CLICK',
    AD_COMPLETION = 'AD_COMPLETION',
    AD_CONVERSION = 'AD_CONVERSION',
}

export enum RewardStatus {
    PENDING = 'PENDING',
    VALIDATING = 'VALIDATING',
    CONFIRMED = 'CONFIRMED',
    CREDITED = 'CREDITED',
    REJECTED = 'REJECTED',
    CLAWED_BACK = 'CLAWED_BACK',
}

export enum AdUnitType {
    DISPLAY_BANNER = 'DISPLAY_BANNER',
    VIDEO_REWARD = 'VIDEO_REWARD',
    INTERSTITIAL = 'INTERSTITIAL',
    NATIVE = 'NATIVE',
    OFFER_WALL = 'OFFER_WALL',
    SURVEY = 'SURVEY',
    APP_INSTALL = 'APP_INSTALL',
}

// ==================== CONFIGURATION ====================

export interface AdNetworkConfig {
    networkId: string;
    name: string;
    type: AdNetworkType;
    apiEndpoint?: string;
    apiKey?: string;
    secretKey?: string;
    publisherId?: string;
    postbackSecret?: string;
    isTestMode: boolean;
}

// ==================== AD EVENT LIFECYCLE ====================

/**
 * Represents the complete lifecycle of an ad interaction:
 * AD_VIEW → AD_CLICK → AD_COMPLETION → REWARD_PENDING → REWARD_CONFIRMED
 * 
 * WHY: This ensures no reward without proper validation at each step.
 */
export interface AdEventSession {
    sessionId: string;
    userId: string;
    adUnitId: string;
    networkId: string;
    
    // Event timestamps
    viewedAt?: Date;
    clickedAt?: Date;
    completedAt?: Date;
    
    // Validation results
    viewValidated: boolean;
    clickValidated: boolean;
    completionValidated: boolean;
    
    // Tracking data
    ipAddress: string;
    deviceFingerprint?: string;
    userAgent?: string;
}

export interface AdEventInput {
    userId: string;
    adUnitId: string;
    sessionId: string;
    eventType: AdEventType;
    
    // Timing data
    viewDuration?: number; // seconds
    
    // Device/IP info
    ipAddress: string;
    deviceFingerprint?: string;
    userAgent?: string;
    referrer?: string;
}

export interface AdEventValidationResult {
    isValid: boolean;
    reason?: string;
    fraudScore: number; // 0-100, higher = more suspicious
    requiresManualReview: boolean;
    checks: ValidationCheck[];
}

export interface ValidationCheck {
    name: string;
    passed: boolean;
    details?: string;
}

// ==================== POSTBACK HANDLING ====================

export interface PostbackData {
    // Required fields
    subId: string; // User ID
    transactionId: string;
    payout: number;
    
    // Optional fields
    offerId?: string;
    adUnitExternalId?: string;
    status?: string;
    signature?: string;
    
    // Request metadata
    ipAddress?: string;
    userAgent?: string;
    timestamp?: Date;
    
    // Network-specific data
    rawData?: Record<string, any>;
}

export interface PostbackValidationResult {
    isValid: boolean;
    isSignatureValid: boolean;
    isDuplicate: boolean;
    reason?: string;
}

// ==================== AD UNITS ====================

export interface AdUnitInfo {
    id: string;
    externalId: string;
    networkId: string;
    name: string;
    type: AdUnitType;
    targetUrl?: string;
    
    // Payouts
    payoutAmount: number;
    userPayout: number;
    platformPayout: number;
    
    // Requirements
    minViewDuration: number;
    requiresClick: boolean;
    requiresCompletion: boolean;
    
    // Compliance
    disclaimer: string;
    isSponsored: boolean;
}

export interface ExternalAdUnit {
    externalId: string;
    name: string;
    payout: number;
    category?: string;
    targetUrl?: string;
    type?: string;
}

// ==================== REWARD LIFECYCLE ====================

/**
 * Reward claim with full transparency
 * 
 * WHY: Users can see exactly how much they earned, platform cut, and status.
 * This builds trust and meets compliance requirements.
 */
export interface RewardClaimInfo {
    id: string;
    userId: string;
    
    // Amounts with transparency
    grossAmount: number; // What advertiser pays
    platformCut: number; // 30% platform revenue
    userAmount: number; // 70% to user
    
    // Status lifecycle
    status: RewardStatus;
    pendingAt?: Date;
    confirmedAt?: Date;
    creditedAt?: Date;
    rejectedAt?: Date;
    
    // Rejection info
    rejectionReason?: string;
    
    // Related data
    adUnitName?: string;
    networkName?: string;
}

export interface RewardSummary {
    // Balances
    available: number; // CREDITED balance
    pending: number; // PENDING + VALIDATING
    lifetime: number; // All CREDITED ever
    
    // Breakdown
    todayEarned: number;
    thisWeekEarned: number;
    thisMonthEarned: number;
    
    // Activity
    pendingClaims: number;
    totalClaims: number;
    rejectedClaims: number;
}

// ==================== ANTI-FRAUD ====================

export interface FraudCheckInput {
    userId: string;
    ipAddress: string;
    deviceFingerprint?: string;
    userAgent?: string;
    eventType: AdEventType;
    adUnitId: string;
    sessionId: string;
}

export interface FraudCheckResult {
    allowed: boolean;
    fraudScore: number; // 0-100
    blockedReason?: string;
    reason?: string; // Alias for blockedReason for convenience
    requiresReview: boolean;
    checks: FraudCheck[];
}

export interface FraudCheck {
    name: string;
    passed: boolean;
    score: number; // Contribution to fraud score
    details?: string;
}

export interface InvalidActivityReport {
    userId: string;
    reason: string;
    adUnitId?: string;
    transactionId?: string;
    severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
}

// ==================== RATE LIMITING ====================

export interface RateLimitConfig {
    // Per user limits
    maxViewsPerHour: number;
    maxClicksPerHour: number;
    maxRewardsPerDay: number;
    
    // Per IP limits
    maxViewsPerIPPerHour: number;
    maxClicksPerIPPerHour: number;
    
    // Per device limits
    maxViewsPerDevicePerHour: number;
    maxRewardsPerDevicePerDay: number;
}

export interface RateLimitResult {
    allowed: boolean;
    remaining: number;
    resetAt: Date;
    limitType?: string;
}

// ==================== COMPLIANCE ====================

/**
 * Ad display data for frontend - includes required disclaimers
 * 
 * WHY: Google AdSense and other networks require clear disclosure
 * that content is sponsored. No misleading text or forced clicks allowed.
 */
export interface AdDisplayData {
    adUnit: {
        id: string;
        title: string;
        description?: string | null;
        iconUrl?: string | null;
        instructions?: string | null;
        type: AdUnitType;
        
        // Payout info (transparent to user)
        youWillEarn: number;
        
        // Timing requirements
        minViewDuration: number;
    };
    
    // Compliance elements (MUST be shown to user)
    disclaimer: string;
    sponsorLabel: string; // e.g., "Sponsored" or "Ad"
    
    // Session tracking
    sessionId: string;
    
    // Tracking URL (user goes here to complete)
    trackingUrl: string;
    
    // Policy reminder
    policyReminder: string; // e.g., "Only complete if genuinely interested"
}

// ==================== PAYOUT RECONCILIATION ====================

export interface PayoutReconciliation {
    networkId: string;
    periodStart: Date;
    periodEnd: Date;
    
    // Our records
    ourGrossRevenue: number;
    ourPlatformRevenue: number;
    ourUserPayouts: number;
    
    // Network reported
    networkReportedAmount?: number;
    
    // Discrepancy
    discrepancy?: number;
    discrepancyPercent?: number;
    
    // Stats
    totalImpressions: number;
    totalClicks: number;
    totalCompletions: number;
    validCompletions: number;
    rejectedCompletions: number;
}
