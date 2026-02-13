# Production Launch Checklist

## Overview

This document provides a comprehensive checklist for launching the rewarded web + marketplace platform with compliance requirements for ad network approval (AdSense, CPA networks).

---

## 1. Production Safety Controls ✅

### Kill Switches
- [x] **Ads Kill Switch** - Instantly disable all ad serving
  - Endpoint: `POST /compliance/admin/disable-ads`
  - Use when: Fraud attack detected, policy violation
  
- [x] **Rewards Kill Switch** - Stop all reward crediting
  - Endpoint: `POST /compliance/admin/disable-rewards`
  - Use when: Suspicious activity spike, network investigation
  
- [x] **Withdrawals Kill Switch** - Halt all withdrawals
  - Endpoint: `POST /compliance/admin/disable-withdrawals`
  - Use when: Fraud detected, compliance investigation

### Suspicious Activity Detection
- [x] Auto-detection of activity spikes
- [x] Thresholds configured for:
  - Completions per hour (alert: 100, critical: 500)
  - Reward claims per hour (alert: 50, critical: 200)
  - New registrations per hour (alert: 50, critical: 200)
  - Fraud events per hour (alert: 20, critical: 100)
- [x] Optional auto-disable on critical alerts (`AUTO_DISABLE_ON_CRITICAL=true`)

---

## 2. Compliance Guards ✅

### Reward Delays (NEVER Instant Rewards)
All rewards are delayed for verification:

| Reward Type | Min Delay | Max Delay | Reason |
|-------------|-----------|-----------|--------|
| AD_VIEW | 15 min | 60 min | Fraud prevention |
| OFFER_COMPLETION | 1 hour | 24 hours | Network verification |
| REFERRAL | 24 hours | 72 hours | Self-referral prevention |
| SURVEY | 30 min | 2 hours | Response validation |

### Self-Referral Blocking
- [x] Same user ID detection
- [x] Shared IP address detection
- [x] Shared device fingerprint detection
- [x] Same email base detection (Gmail +alias trick)
- [x] Fraud event logging for all blocked attempts

### Multi-Account Prevention
- [x] Max 1 account per device fingerprint
- [x] Max 2 accounts per IP per day
- [x] Automatic flagging and blocking
- [x] Device blocking capability

---

## 3. Withdrawal Readiness ✅

### Minimum Threshold
- [x] **500 credits minimum** to withdraw
- [x] Configurable via `MIN_WITHDRAWAL` env var

### Admin Approval Workflow
- [x] All withdrawals require admin review
- [x] Risk analysis performed automatically
- [x] Risk levels: LOW, MEDIUM, HIGH
- [x] HIGH risk = mandatory manual review

### Risk Flags Checked
- New account (<14 days old)
- First withdrawal
- Large amount (>50% lifetime earnings)
- Rapid earnings (70% earned in last week)
- Fraud history
- Multiple recent rejections

### Fee Breakdown (Transparent)
- [x] Platform fee (configurable %)
- [x] Processing fee (fixed, default 25 credits)
- [x] Tax withholding (if applicable)
- [x] Net amount clearly displayed

---

## 4. Network Compliance Adapters ✅

### CPA Network Postback Validation
- [x] Signature verification (MD5, HMAC-SHA256)
- [x] Network-specific formats (AdGate, OfferToro, CPALead, Adscend)
- [x] Duplicate transaction detection
- [x] User and payout validation
- [x] Fraud event logging for invalid postbacks

### Google AdSense (DISPLAY-ONLY Mode)
- [x] **CRITICAL: No rewards for AdSense views/clicks**
- [x] AdSense is passive monetization only
- [x] Clear disclaimer: "You do NOT earn credits from display ads"
- [x] Separate tracking from reward system
- [x] Page compliance verification

---

## 5. User-Facing Notices ✅

### Earning Disclaimers (Required)
- [x] "Earnings are NOT guaranteed"
- [x] "Rewards subject to verification"
- [x] "Platform may delay or deny rewards"
- [x] "This is not employment"
- [x] "Credits subject to clawback"

### Withdrawal Notices
- [x] Manual review required (1-3 business days)
- [x] Fee breakdown displayed
- [x] Minimum threshold explained
- [x] Denial possibility acknowledged

### Ad Notices
- [x] Sponsored content disclosure
- [x] AdSense non-rewarded disclaimer
- [x] Offer instruction warnings

---

## 6. API Endpoints Reference

### Public Endpoints
```
GET  /compliance/notices/:pageType     - Get notices for a page
GET  /compliance/disclaimers           - Get legal disclaimers
GET  /compliance/notices/critical      - Get critical notices
GET  /compliance/disclaimer/short      - Get footer disclaimer
GET  /compliance/adsense/config        - Get AdSense config
GET  /compliance/adsense/placements/:pageType - Get ad placements
```

### Authenticated Endpoints
```
GET  /compliance/withdrawal/eligibility - Check withdrawal eligibility
GET  /compliance/withdrawal/fees?amount=X - Get fee breakdown
GET  /compliance/reward-delays          - Get reward delay info
```

### Admin Endpoints
```
GET  /compliance/admin/safety-status    - Get kill switch status
GET  /compliance/admin/suspicious-activity - Check for spikes
POST /compliance/admin/disable-ads      - Kill switch: ads
POST /compliance/admin/enable-ads       - Re-enable ads
POST /compliance/admin/disable-rewards  - Kill switch: rewards
POST /compliance/admin/enable-rewards   - Re-enable rewards
POST /compliance/admin/disable-withdrawals - Kill switch: withdrawals
POST /compliance/admin/enable-withdrawals - Re-enable withdrawals
```

### Network Endpoints
```
GET  /compliance/postback/:network      - CPA network postback
```

---

## 7. How This Passes Ad Network Review

### Google AdSense Compliance
1. **Display-Only Mode**: AdSense ads are never rewarded
2. **No Incentivized Clicks**: Clear messaging that display ads don't earn credits
3. **Separate Systems**: Reward system (CPA offers) is completely separate from AdSense
4. **Clear Disclaimers**: "You do NOT earn credits by viewing or clicking these ads"
5. **Quality Content**: Legitimate marketplace with real user value

### CPA Network Compliance
1. **Signature Verification**: All postbacks are cryptographically validated
2. **Fraud Prevention**: Multi-layer fraud detection before crediting
3. **Delayed Rewards**: Never instant - always pending verification
4. **No Auto-Credit**: All rewards go through lifecycle (PENDING → VALIDATING → CONFIRMED → CREDITED)
5. **Clawback Capability**: Can reverse credits if advertiser chargebacks

### FTC Compliance
1. **Truth in Advertising**: No "guaranteed income" claims
2. **Clear Disclosures**: All sponsored content marked
3. **Transparent Terms**: Full disclosure of delays, fees, denial possibility
4. **Not Employment**: Clear messaging that this is a rewards program

---

## 8. Environment Variables

```env
# Withdrawal Settings
MIN_WITHDRAWAL=500
MAX_WITHDRAWAL_PER_DAY=10000
WITHDRAWAL_FEE_PERCENT=0
PROCESSING_FEE=25
MIN_ACCOUNT_AGE_DAYS=7
REQUIRE_PHONE_FOR_WITHDRAWAL=false
TAX_WITHHOLDING_RATE=0

# Safety Settings
AUTO_DISABLE_ON_CRITICAL=false

# Platform Commission
PLATFORM_COMMISSION=0.30
```

---

## 9. Pre-Launch Checklist

### Technical
- [ ] All TypeScript compiles without errors
- [ ] Database migrations applied
- [ ] Environment variables configured
- [ ] HTTPS enabled
- [ ] Rate limiting configured
- [ ] Error logging enabled

### Legal
- [ ] Terms of Service published
- [ ] Privacy Policy published
- [ ] Rewards Disclaimer published
- [ ] Cookie consent implemented

### Ad Networks
- [ ] AdSense application submitted (display-only)
- [ ] CPA network integrations tested
- [ ] Postback URLs configured
- [ ] Signature secrets stored securely

### Monitoring
- [ ] Suspicious activity alerts configured
- [ ] Admin dashboard accessible
- [ ] Kill switches tested
- [ ] Fraud event logging verified

---

## 10. Emergency Procedures

### Fraud Attack Detected
1. Check alerts: `GET /compliance/admin/suspicious-activity`
2. Disable rewards: `POST /compliance/admin/disable-rewards`
3. Review fraud events in database
4. Block offending devices/IPs
5. Re-enable after investigation

### Network Investigation
1. Disable withdrawals: `POST /compliance/admin/disable-withdrawals`
2. Export affected transactions
3. Communicate with network
4. Process legitimate claims manually
5. Re-enable after resolution

### Policy Violation
1. Disable ads: `POST /compliance/admin/disable-ads`
2. Review content for violations
3. Remove offending content
4. Re-apply to network if needed
5. Re-enable after approval

---

## Summary

This platform is designed for legitimate ad network approval by:

1. **Never rewarding display ad engagement** (AdSense compliance)
2. **Delaying all rewards** for verification (fraud prevention)
3. **Requiring admin approval** for withdrawals (compliance)
4. **Providing clear disclaimers** (FTC compliance)
5. **Implementing kill switches** (emergency response)
6. **Validating all postbacks** (CPA network security)
7. **Preventing multi-accounting** (fraud prevention)
8. **Blocking self-referrals** (integrity)

The system does NOT:
- ❌ Auto-credit rewards
- ❌ Reward display ad views/clicks
- ❌ Guarantee earnings
- ❌ Allow instant withdrawals
- ❌ Permit multiple accounts
- ❌ Enable fake traffic
