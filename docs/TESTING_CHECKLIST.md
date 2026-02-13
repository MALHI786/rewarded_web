# RewardsMarket Testing Checklist

## Overview
This document provides a comprehensive manual testing checklist for the RewardsMarket platform before beta launch.

---

## 1. Authentication Flow

### 1.1 Registration
- [ ] Navigate to `/register`
- [ ] Verify form validation (required fields, password minimum length)
- [ ] Verify password confirmation matching
- [ ] Verify email format validation
- [ ] Submit registration with valid data
- [ ] Verify success message and email verification prompt
- [ ] Verify user is created in database with wallet
- [ ] Verify email verification token is generated
- [ ] Test duplicate email registration (should fail)

### 1.2 Email Verification
- [ ] Check email is sent (or logged in dev mode)
- [ ] Navigate to verification link
- [ ] Verify email is marked as verified
- [ ] Test invalid/expired token handling

### 1.3 Login
- [ ] Navigate to `/login`
- [ ] Test valid credentials → redirect to dashboard
- [ ] Test invalid email → error message
- [ ] Test invalid password → error message
- [ ] Test unverified email warning (if feature enabled)
- [ ] Test banned/suspended account → error message
- [ ] Verify JWT tokens are stored

### 1.4 Password Reset
- [ ] Navigate to `/forgot-password`
- [ ] Submit email address
- [ ] Verify email is sent (or logged)
- [ ] Navigate to reset link
- [ ] Submit new password
- [ ] Verify can login with new password
- [ ] Test expired token handling

### 1.5 Logout
- [ ] Click logout button
- [ ] Verify redirect to homepage
- [ ] Verify tokens are cleared
- [ ] Verify protected routes redirect to login

---

## 2. Dashboard

### 2.1 User Dashboard
- [ ] Verify dashboard loads for authenticated users
- [ ] Verify wallet balance display
- [ ] Verify pending credits display
- [ ] Verify lifetime earned display
- [ ] Verify offers completed count
- [ ] Verify quick action links work
- [ ] Verify recent listings display
- [ ] Verify account status section
- [ ] Verify admin link shows for admin users only

### 2.2 Authentication Protection
- [ ] Navigate to `/dashboard` without login → redirect to login
- [ ] Verify session persists on page refresh

---

## 3. Earn/Rewards System

### 3.1 Offers Page
- [ ] Navigate to `/earn`
- [ ] Verify demo offers display
- [ ] Verify category filter works
- [ ] Verify offer cards show correct info (title, payout, requirements)
- [ ] Verify beta/demo notice is visible

### 3.2 Offer Completion (Demo)
- [ ] Click "Start Offer" on demo offer
- [ ] Verify modal opens with offer details
- [ ] Click "Complete Demo"
- [ ] Verify processing state
- [ ] Verify offer marked as completed
- [ ] Verify wallet balance updates (in real system)
- [ ] Test completing same offer twice → should show completed

### 3.3 Fraud Prevention Checks
- [ ] Test IP limit tracking (check backend logs)
- [ ] Test device fingerprint tracking
- [ ] Verify fraud event logging

---

## 4. Wallet

### 4.1 Wallet Display
- [ ] Navigate to `/wallet`
- [ ] Verify balance cards display correctly
- [ ] Verify transaction history tab
- [ ] Verify withdraw tab

### 4.2 Transaction History
- [ ] Verify transactions list loads
- [ ] Verify transaction types display correctly (icons, colors)
- [ ] Verify empty state for new users

### 4.3 Withdrawal Request
- [ ] Switch to withdraw tab
- [ ] Verify minimum amount validation (100 credits)
- [ ] Verify insufficient balance handling
- [ ] Verify payment method selection
- [ ] Submit withdrawal request
- [ ] Verify success message
- [ ] Verify withdrawal appears in pending list
- [ ] Verify balance is deducted

---

## 5. Marketplace

### 5.1 Browse Listings
- [ ] Navigate to `/marketplace`
- [ ] Verify listings grid loads
- [ ] Verify empty state if no listings
- [ ] Verify search works
- [ ] Verify category filter works
- [ ] Verify price filter works
- [ ] Verify city filter works
- [ ] Verify pagination works

### 5.2 Listing Details
- [ ] Click on listing → navigate to detail page
- [ ] Verify listing information displays
- [ ] Verify contact info (if logged in)
- [ ] Verify featured/urgent badges

### 5.3 Create Listing
- [ ] Navigate to `/create-listing`
- [ ] Verify form validation
- [ ] Submit listing without boost options
- [ ] Submit listing with featured option
- [ ] Verify credits deducted for boosts
- [ ] Verify listing appears in marketplace
- [ ] Verify listing appears in user dashboard

---

## 6. Admin Panel

### 6.1 Access Control
- [ ] Test admin routes with regular user → redirect away
- [ ] Test admin routes with admin user → access granted
- [ ] Verify admin nav shows correctly

### 6.2 Dashboard Overview
- [ ] Navigate to `/admin`
- [ ] Verify stats cards display
- [ ] Verify quick action cards work

### 6.3 User Management
- [ ] Navigate to `/admin/users`
- [ ] Verify user list loads
- [ ] Verify search works
- [ ] Verify status filter works
- [ ] Change user status → verify update
- [ ] Verify pagination works

### 6.4 Withdrawals
- [ ] Navigate to `/admin/withdrawals`
- [ ] Verify pending withdrawals list
- [ ] Approve withdrawal → verify status change
- [ ] Reject withdrawal → verify reason prompt
- [ ] Verify user notified (email)

### 6.5 Fraud Events
- [ ] Navigate to `/admin/fraud`
- [ ] Verify fraud events list
- [ ] Verify severity filter works
- [ ] Verify user link works
- [ ] Test suspend user action

---

## 7. Edge Cases & Security

### 7.1 Rate Limiting
- [ ] Test rapid API requests → should be throttled
- [ ] Test rapid login attempts → should be limited

### 7.2 Input Validation
- [ ] Test XSS in form inputs (should be sanitized)
- [ ] Test SQL injection attempts (should fail)
- [ ] Test extremely long inputs
- [ ] Test special characters in fields

### 7.3 Authorization
- [ ] Test accessing other user's data via API
- [ ] Test modifying other user's resources
- [ ] Test admin-only endpoints as regular user

### 7.4 Session Management
- [ ] Test expired JWT handling
- [ ] Test refresh token rotation
- [ ] Test multiple device sessions

---

## 8. Fraud Prevention

### 8.1 Multiple Account Detection
- [ ] Create multiple accounts from same IP
- [ ] Verify fraud event is logged after limit
- [ ] Verify user action is blocked

### 8.2 Device Fingerprinting
- [ ] Verify device is tracked on offer start
- [ ] Test device limit per account

### 8.3 Rapid Completion Detection
- [ ] Complete offers in quick succession
- [ ] Verify detection and logging

### 8.4 Withdrawal Abuse
- [ ] Test large withdrawal request
- [ ] Verify manual review trigger
- [ ] Test multiple small withdrawals

---

## 9. UI/UX Compliance

### 9.1 Ethical Copy
- [ ] Verify NO "get rich quick" language
- [ ] Verify NO income guarantees
- [ ] Verify clear "Beta/Demo" labels
- [ ] Verify reward rules are explained
- [ ] Verify 70/30 split is transparent

### 9.2 Legal Pages
- [ ] Terms of Service is accessible
- [ ] Privacy Policy is accessible
- [ ] Rewards Disclaimer is accessible
- [ ] Footer links work

---

## 10. Performance

### 10.1 Page Load
- [ ] Homepage loads in < 3 seconds
- [ ] Dashboard loads in < 2 seconds
- [ ] Marketplace with many listings is responsive

### 10.2 API Response
- [ ] Login/register < 1 second
- [ ] Wallet data fetch < 500ms
- [ ] Listings search < 1 second

---

## 11. Mobile Responsiveness

- [ ] Test all pages on mobile viewport
- [ ] Verify navigation works on mobile
- [ ] Verify forms are usable on mobile
- [ ] Verify tables scroll horizontally

---

## 12. Environment Setup

### 12.1 Backend
- [ ] DATABASE_URL configured
- [ ] JWT_SECRET set (not default)
- [ ] SMTP configured (or dev mode confirmed)
- [ ] PLATFORM_COMMISSION = 0.30

### 12.2 Frontend
- [ ] NEXT_PUBLIC_API_URL set correctly
- [ ] Build succeeds without errors

### 12.3 Database
- [ ] Migrations applied
- [ ] Admin user created
- [ ] Test offers created (if any)

---

## Sign-off

| Tester | Date | Result |
|--------|------|--------|
|        |      | PASS / FAIL |

## Notes
- Document any bugs found with screenshots
- Note browser/device used for testing
- Record any performance concerns
