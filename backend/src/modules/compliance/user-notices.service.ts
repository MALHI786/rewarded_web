/**
 * User Notices Service
 * 
 * WHY: Provides legally required and compliance-friendly user notices:
 * - Earnings are NOT guaranteed
 * - Rewards are subject to verification
 * - Platform may delay or deny rewards
 * 
 * These notices are REQUIRED for:
 * 1. FTC compliance (truth in advertising)
 * 2. Ad network approval (no misleading claims)
 * 3. Legal protection (clear terms)
 */

import { Injectable } from '@nestjs/common';

export interface UserNotice {
    id: string;
    type: 'warning' | 'info' | 'legal' | 'disclaimer';
    title: string;
    message: string;
    showOn: string[];
    priority: number;
    acknowledged?: boolean;
}

export interface LegalDisclaimer {
    id: string;
    title: string;
    content: string;
    version: string;
    lastUpdated: Date;
    requiresAcknowledgment: boolean;
}

@Injectable()
export class UserNoticesService {
    
    // ==================== EARNING NOTICES ====================

    getEarningNotices(): UserNotice[] {
        return [
            {
                id: 'no-guaranteed-earnings',
                type: 'disclaimer',
                title: 'Earnings Not Guaranteed',
                message: 'Credits earned through offers and tasks are not guaranteed. Actual earnings depend on offer availability, successful completion verification, and advertiser confirmation. Many factors outside our control may affect whether you receive credit for completed offers.',
                showOn: ['earn', 'offers', 'dashboard'],
                priority: 1,
            },
            {
                id: 'verification-required',
                type: 'warning',
                title: 'Verification Required',
                message: 'All completed offers are subject to verification by our ad partners. This verification process typically takes 24-72 hours but may take longer. Unverified or fraudulent completions will not be credited.',
                showOn: ['earn', 'offers'],
                priority: 2,
            },
            {
                id: 'reward-delays',
                type: 'info',
                title: 'Reward Processing Time',
                message: 'Rewards are processed in stages: Pending → Validating → Confirmed → Credited. This process takes 1-72 hours to protect against fraud and ensure accurate crediting. Please be patient while your rewards are verified.',
                showOn: ['earn', 'wallet', 'dashboard'],
                priority: 3,
            },
            {
                id: 'may-deny-rewards',
                type: 'warning',
                title: 'Reward Denial Policy',
                message: 'We reserve the right to delay, reduce, or deny rewards in cases of suspected fraud, policy violations, or advertiser chargebacks. If an advertiser reverses payment for a completed offer, the associated credits may be deducted from your balance.',
                showOn: ['earn', 'terms'],
                priority: 4,
            },
            {
                id: 'no-income-claims',
                type: 'legal',
                title: 'No Income Claims',
                message: 'This platform does not guarantee any specific income. Past earnings of other users do not indicate future results. This is a rewards program, not employment. Credits have no cash value until successfully withdrawn.',
                showOn: ['earn', 'register', 'wallet'],
                priority: 5,
            },
        ];
    }

    // ==================== WITHDRAWAL NOTICES ====================

    getWithdrawalNotices(): UserNotice[] {
        return [
            {
                id: 'withdrawal-review',
                type: 'info',
                title: 'Manual Review Required',
                message: 'All withdrawal requests are manually reviewed by our team to prevent fraud. This typically takes 1-3 business days. Larger amounts or first-time withdrawals may require additional verification.',
                showOn: ['wallet', 'withdraw'],
                priority: 1,
            },
            {
                id: 'withdrawal-fees',
                type: 'info',
                title: 'Withdrawal Fees',
                message: 'A processing fee is deducted from all withdrawals to cover payment processing costs. The exact fee is shown before you confirm your withdrawal request. All fees are transparently displayed.',
                showOn: ['wallet', 'withdraw'],
                priority: 2,
            },
            {
                id: 'minimum-threshold',
                type: 'info',
                title: 'Minimum Withdrawal',
                message: 'A minimum balance of 500 credits is required to request a withdrawal. This helps reduce processing costs and ensures efficient payment handling.',
                showOn: ['wallet', 'withdraw'],
                priority: 3,
            },
            {
                id: 'withdrawal-denial',
                type: 'warning',
                title: 'Withdrawal Denial',
                message: 'Withdrawal requests may be denied if suspicious activity is detected, if credits were earned through fraudulent means, or if your account violates our terms of service. Denied balances may be forfeited.',
                showOn: ['wallet', 'withdraw'],
                priority: 4,
            },
        ];
    }

    // ==================== AD-SPECIFIC NOTICES ====================

    getAdNotices(): UserNotice[] {
        return [
            {
                id: 'sponsored-offers',
                type: 'info',
                title: 'Sponsored Content',
                message: 'Offers and tasks displayed on this platform are sponsored by third-party advertisers. We are not responsible for the content, products, or services offered by these advertisers.',
                showOn: ['earn', 'offers'],
                priority: 1,
            },
            {
                id: 'adsense-non-rewarded',
                type: 'disclaimer',
                title: 'Display Advertisements',
                message: 'Display advertisements on this site are for informational purposes only. You do NOT earn credits by viewing or clicking on display ads. Only completing verified offers earns credits.',
                showOn: ['earn', 'home', 'marketplace'],
                priority: 2,
            },
            {
                id: 'offer-instructions',
                type: 'warning',
                title: 'Follow Instructions Carefully',
                message: 'To receive credit for an offer, you must complete all required steps exactly as described. Incomplete or incorrect completions will not be credited. Some offers require specific devices, locations, or user profiles.',
                showOn: ['offers', 'offer-detail'],
                priority: 3,
            },
        ];
    }

    // ==================== LEGAL DISCLAIMERS ====================

    getLegalDisclaimers(): LegalDisclaimer[] {
        return [
            {
                id: 'platform-disclaimer',
                title: 'Platform Disclaimer',
                content: `
This rewards platform ("Platform") is provided for entertainment and promotional purposes. By using this Platform, you acknowledge and agree to the following:

1. NO GUARANTEED EARNINGS: The Platform does not guarantee any specific earnings, income, or rewards. Actual earnings depend on many factors including offer availability, successful completion verification, and advertiser confirmation.

2. REWARD VERIFICATION: All completed offers are subject to verification. Rewards may be delayed, reduced, or denied based on verification results. The verification process may take 24-72 hours or longer.

3. PLATFORM DISCRETION: We reserve the right to modify, suspend, or terminate the rewards program at any time. We may also adjust reward values, add or remove offers, and modify terms without prior notice.

4. FRAUD PREVENTION: We actively monitor for fraudulent activity. Users engaging in fraud, multi-accounting, VPN usage, or other manipulative behaviors will have their accounts suspended and balances forfeited.

5. NOT EMPLOYMENT: Using this Platform does not constitute employment. Users are independent participants in a rewards program. No employer-employee relationship is created.

6. ADVERTISER RESPONSIBILITY: Offers are provided by third-party advertisers. We are not responsible for advertiser products, services, or the accuracy of offer descriptions.

7. PAYMENT PROCESSING: Approved withdrawals are processed through third-party payment providers. Processing times and fees may vary. We are not responsible for delays caused by payment providers.

8. DATA USAGE: We collect and process data as described in our Privacy Policy to prevent fraud and improve our services.

By continuing to use this Platform, you acknowledge that you have read, understood, and agree to this disclaimer.
                `.trim(),
                version: '1.0',
                lastUpdated: new Date('2026-02-01'),
                requiresAcknowledgment: true,
            },
            {
                id: 'rewards-terms',
                title: 'Rewards Terms & Conditions',
                content: `
REWARDS PROGRAM TERMS

Eligibility:
- Must be 18 years or older
- One account per person/device
- Must provide accurate information
- Must verify email and phone (for withdrawals)

Earning Credits:
- Complete offers as instructed
- Wait for verification (24-72 hours typical)
- Credits are subject to clawback if reversed by advertiser
- No credit for duplicate, fraudulent, or incomplete offers

Redeeming Credits:
- Minimum 500 credits to withdraw
- All withdrawals require admin approval
- Processing takes 1-3 business days
- A processing fee applies to all withdrawals
- Credits have no cash value until withdrawn
- Unused credits may expire after 12 months of inactivity

Prohibited Activities:
- Using VPNs or proxies
- Creating multiple accounts
- Automating offer completion
- Falsifying information
- Click fraud or incentivized clicking on display ads
- Referring yourself or fake accounts

Violations result in account suspension and balance forfeiture.
                `.trim(),
                version: '1.0',
                lastUpdated: new Date('2026-02-01'),
                requiresAcknowledgment: true,
            },
        ];
    }

    // ==================== CONTEXT-SPECIFIC NOTICES ====================

    /**
     * Get notices for a specific page/context
     */
    getNoticesForPage(pageType: string): UserNotice[] {
        const allNotices = [
            ...this.getEarningNotices(),
            ...this.getWithdrawalNotices(),
            ...this.getAdNotices(),
        ];

        return allNotices
            .filter(notice => notice.showOn.includes(pageType))
            .sort((a, b) => a.priority - b.priority);
    }

    /**
     * Get critical notices that must be shown prominently
     */
    getCriticalNotices(): UserNotice[] {
        return [
            {
                id: 'critical-no-guarantee',
                type: 'disclaimer',
                title: '⚠️ Important Notice',
                message: 'Earnings are NOT guaranteed. All rewards are subject to verification and may be delayed, reduced, or denied. This is a rewards program, not a job or guaranteed income source.',
                showOn: ['earn', 'register', 'dashboard'],
                priority: 0,
            },
        ];
    }

    /**
     * Get the one-line disclaimer for headers/footers
     */
    getShortDisclaimer(): string {
        return 'Earnings not guaranteed. Rewards subject to verification and approval.';
    }

    /**
     * Get notices that user must acknowledge before earning
     */
    getMandatoryAcknowledgments(): UserNotice[] {
        return [
            {
                id: 'ack-no-guarantee',
                type: 'legal',
                title: 'Acknowledge: No Guaranteed Earnings',
                message: 'I understand that credits earned are not guaranteed income and are subject to verification, delays, and potential denial.',
                showOn: ['first-earn'],
                priority: 1,
            },
            {
                id: 'ack-terms',
                type: 'legal',
                title: 'Acknowledge: Terms Acceptance',
                message: 'I have read and agree to the Rewards Terms & Conditions and Platform Disclaimer.',
                showOn: ['register'],
                priority: 2,
            },
        ];
    }
}
