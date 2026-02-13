export interface IAdNetworkAdapter {
    readonly networkType: AdNetworkType;
    readonly networkName: string;
    initialize(config: AdNetworkConfig): Promise<void>;
    validatePostback(data: PostbackData, signature?: string): Promise<PostbackValidationResult>;
    generateTrackingUrl(adUnit: AdUnitInfo, userId: string, sessionId: string): string;
    fetchAdUnits?(): Promise<ExternalAdUnit[]>;
    reportInvalidActivity?(data: InvalidActivityReport): Promise<void>;
}
export declare enum AdNetworkType {
    ADSENSE = "ADSENSE",
    CPA_NETWORK = "CPA_NETWORK",
    DIRECT_SPONSOR = "DIRECT_SPONSOR",
    AFFILIATE = "AFFILIATE"
}
export declare enum AdEventType {
    AD_VIEW = "AD_VIEW",
    AD_CLICK = "AD_CLICK",
    AD_COMPLETION = "AD_COMPLETION",
    AD_CONVERSION = "AD_CONVERSION"
}
export declare enum RewardStatus {
    PENDING = "PENDING",
    VALIDATING = "VALIDATING",
    CONFIRMED = "CONFIRMED",
    CREDITED = "CREDITED",
    REJECTED = "REJECTED",
    CLAWED_BACK = "CLAWED_BACK"
}
export declare enum AdUnitType {
    DISPLAY_BANNER = "DISPLAY_BANNER",
    VIDEO_REWARD = "VIDEO_REWARD",
    INTERSTITIAL = "INTERSTITIAL",
    NATIVE = "NATIVE",
    OFFER_WALL = "OFFER_WALL",
    SURVEY = "SURVEY",
    APP_INSTALL = "APP_INSTALL"
}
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
export interface AdEventSession {
    sessionId: string;
    userId: string;
    adUnitId: string;
    networkId: string;
    viewedAt?: Date;
    clickedAt?: Date;
    completedAt?: Date;
    viewValidated: boolean;
    clickValidated: boolean;
    completionValidated: boolean;
    ipAddress: string;
    deviceFingerprint?: string;
    userAgent?: string;
}
export interface AdEventInput {
    userId: string;
    adUnitId: string;
    sessionId: string;
    eventType: AdEventType;
    viewDuration?: number;
    ipAddress: string;
    deviceFingerprint?: string;
    userAgent?: string;
    referrer?: string;
}
export interface AdEventValidationResult {
    isValid: boolean;
    reason?: string;
    fraudScore: number;
    requiresManualReview: boolean;
    checks: ValidationCheck[];
}
export interface ValidationCheck {
    name: string;
    passed: boolean;
    details?: string;
}
export interface PostbackData {
    subId: string;
    transactionId: string;
    payout: number;
    offerId?: string;
    adUnitExternalId?: string;
    status?: string;
    signature?: string;
    ipAddress?: string;
    userAgent?: string;
    timestamp?: Date;
    rawData?: Record<string, any>;
}
export interface PostbackValidationResult {
    isValid: boolean;
    isSignatureValid: boolean;
    isDuplicate: boolean;
    reason?: string;
}
export interface AdUnitInfo {
    id: string;
    externalId: string;
    networkId: string;
    name: string;
    type: AdUnitType;
    targetUrl?: string;
    payoutAmount: number;
    userPayout: number;
    platformPayout: number;
    minViewDuration: number;
    requiresClick: boolean;
    requiresCompletion: boolean;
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
export interface RewardClaimInfo {
    id: string;
    userId: string;
    grossAmount: number;
    platformCut: number;
    userAmount: number;
    status: RewardStatus;
    pendingAt?: Date;
    confirmedAt?: Date;
    creditedAt?: Date;
    rejectedAt?: Date;
    rejectionReason?: string;
    adUnitName?: string;
    networkName?: string;
}
export interface RewardSummary {
    available: number;
    pending: number;
    lifetime: number;
    todayEarned: number;
    thisWeekEarned: number;
    thisMonthEarned: number;
    pendingClaims: number;
    totalClaims: number;
    rejectedClaims: number;
}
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
    fraudScore: number;
    blockedReason?: string;
    reason?: string;
    requiresReview: boolean;
    checks: FraudCheck[];
}
export interface FraudCheck {
    name: string;
    passed: boolean;
    score: number;
    details?: string;
}
export interface InvalidActivityReport {
    userId: string;
    reason: string;
    adUnitId?: string;
    transactionId?: string;
    severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
}
export interface RateLimitConfig {
    maxViewsPerHour: number;
    maxClicksPerHour: number;
    maxRewardsPerDay: number;
    maxViewsPerIPPerHour: number;
    maxClicksPerIPPerHour: number;
    maxViewsPerDevicePerHour: number;
    maxRewardsPerDevicePerDay: number;
}
export interface RateLimitResult {
    allowed: boolean;
    remaining: number;
    resetAt: Date;
    limitType?: string;
}
export interface AdDisplayData {
    adUnit: {
        id: string;
        title: string;
        description?: string | null;
        iconUrl?: string | null;
        instructions?: string | null;
        type: AdUnitType;
        youWillEarn: number;
        minViewDuration: number;
    };
    disclaimer: string;
    sponsorLabel: string;
    sessionId: string;
    trackingUrl: string;
    policyReminder: string;
}
export interface PayoutReconciliation {
    networkId: string;
    periodStart: Date;
    periodEnd: Date;
    ourGrossRevenue: number;
    ourPlatformRevenue: number;
    ourUserPayouts: number;
    networkReportedAmount?: number;
    discrepancy?: number;
    discrepancyPercent?: number;
    totalImpressions: number;
    totalClicks: number;
    totalCompletions: number;
    validCompletions: number;
    rejectedCompletions: number;
}
