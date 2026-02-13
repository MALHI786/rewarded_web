# QA Test Checklist - RewardsMarket Beta

## Overview
This document provides a comprehensive testing checklist for the RewardsMarket beta platform.
All tests should be performed in BETA_MODE=true configuration.

---

## A. AUTHENTICATION TESTS

### A1. Registration
- [ ] Navigate to /register
- [ ] Submit empty form → Should show validation errors
- [ ] Submit with invalid email → Should reject
- [ ] Submit with password < 8 chars → Should reject
- [ ] Submit with mismatched passwords → Should reject
- [ ] Submit valid data → Should show "verification email sent"
- [ ] Check console/email for verification link (SMTP configured)

### A2. Login
- [ ] Navigate to /login
- [ ] Submit empty form → Should show validation errors
- [ ] Submit wrong credentials → Should show error message
- [ ] Submit correct credentials → Should redirect to dashboard
- [ ] Verify JWT token stored in localStorage
- [ ] Verify user data stored in localStorage

### A3. Session Management
- [ ] Close browser, reopen → Should remain logged in
- [ ] Click Logout → Should clear session and redirect to home
- [ ] After logout, accessing /dashboard → Should redirect to /login

### A4. Password Reset (if SMTP configured)
- [ ] Navigate to /forgot-password
- [ ] Enter registered email → Should show success message
- [ ] Enter unregistered email → Should still show success (security)
- [ ] Check console/email for reset link

---

## B. DEMO REWARDS TESTS

### B1. Earn Page
- [ ] Navigate to /earn
- [ ] Beta warning banner visible
- [ ] All 5 demo offers displayed
- [ ] Category filters work (All, Surveys, App Installs, Videos, Signups, Reviews)

### B2. Demo Offer Completion
- [ ] Click "Complete Demo" on any offer
- [ ] Modal appears with instructions
- [ ] Click "Complete" in modal
- [ ] Loading state shown (2 seconds)
- [ ] Offer marked as "Completed"
- [ ] **CRITICAL**: Credit balance increases immediately
- [ ] Credit balance persists after page refresh
- [ ] Credit balance persists after browser restart (localStorage)

### B3. Multiple Demo Completions
- [ ] Complete all 5 demo offers
- [ ] Total credits = 50+100+25+30+75 = 280 credits
- [ ] All offers show "Completed" state
- [ ] Cannot complete same offer twice

---

## C. WALLET TESTS

### C1. Wallet Display
- [ ] Navigate to /wallet
- [ ] Beta warning banner visible
- [ ] Available Balance shows demo credits
- [ ] "demo credits" label shown (not "credits")

### C2. Withdrawals Disabled in Beta
- [ ] Click "Withdraw" tab
- [ ] Fill withdrawal form
- [ ] Submit → Should show "Withdrawals are disabled in beta mode" error
- [ ] No actual withdrawal request created

### C3. Transaction History
- [ ] Any transactions from demo activities shown
- [ ] Correct colors for transaction types

---

## D. MARKETPLACE TESTS

### D1. Browse Listings
- [ ] Navigate to /marketplace
- [ ] Page loads without errors
- [ ] Category filter works
- [ ] City filter works
- [ ] Price range filter works
- [ ] Search works

### D2. Create Listing (Beta Mode)
- [ ] Navigate to /create-listing (must be logged in)
- [ ] Beta warning banner visible
- [ ] Fill in all fields
- [ ] Add image URLs (comma-separated)
- [ ] Select category and city
- [ ] **Without premium features**: Submit → Should succeed
- [ ] **With premium features (Featured/Urgent)**: Need sufficient credits

### D3. Create Listing - Error Handling
- [ ] Submit without title → Validation error
- [ ] Submit without price → Validation error
- [ ] Submit with 0 credits but premium features → "Not enough credits" error

### D4. Demo Listing Creation
- [ ] If backend returns "Unauthorized" in beta mode
- [ ] Listing saved to localStorage
- [ ] Success message shown
- [ ] Redirect to dashboard after 2 seconds

---

## E. ADMIN PANEL TESTS

### E1. Admin Access
- [ ] Login as regular user → /admin should redirect to /dashboard
- [ ] Use Prisma Studio to set user.role = 'ADMIN'
- [ ] Login as admin → /admin accessible

### E2. Admin Dashboard
- [ ] Stats cards display (Users, Credits, Withdrawals, Fraud)
- [ ] Quick action links work

### E3. User Management
- [ ] Navigate to /admin/users
- [ ] User list displays with pagination
- [ ] Search by email works
- [ ] Credit balance shows correctly (Number, not object)
- [ ] Status dropdown works (Active/Suspended/Banned)

### E4. Withdrawal Management
- [ ] Navigate to /admin/withdrawals
- [ ] Pending withdrawals listed
- [ ] Approve/Reject buttons visible
- [ ] (In beta: no real withdrawals to test)

### E5. Fraud Monitoring
- [ ] Navigate to /admin/fraud
- [ ] Fraud events listed (if any)
- [ ] Severity filter works
- [ ] Event details visible

---

## F. SECURITY TESTS

### F1. Rate Limiting
- [ ] Make 15+ rapid requests to same endpoint
- [ ] Should receive 429 Too Many Requests after limit

### F2. JWT Validation
- [ ] Modify JWT token in localStorage
- [ ] Make authenticated request → Should fail with 401

### F3. Authorization
- [ ] Regular user accessing /admin → Redirected
- [ ] Regular user calling admin API endpoints → 403 Forbidden

### F4. Input Validation
- [ ] Listing title with script tags → Sanitized
- [ ] SQL injection in search → No effect
- [ ] XSS in description → Escaped

---

## G. ERROR HANDLING TESTS

### G1. Network Errors
- [ ] Disable backend, load page → Graceful error
- [ ] Demo wallet still works in offline mode

### G2. Invalid Data
- [ ] Create listing with invalid price (negative) → Rejected
- [ ] Create listing with super long title → Truncated/Rejected

### G3. Session Expiry
- [ ] Wait 15+ minutes (JWT_EXPIRES_IN=15m)
- [ ] Make authenticated request → Should fail gracefully
- [ ] Error message suggests re-login

---

## H. UI/UX TESTS

### H1. Responsive Design
- [ ] Test on mobile viewport (375px)
- [ ] Test on tablet viewport (768px)
- [ ] Test on desktop viewport (1440px)

### H2. Navigation
- [ ] All nav links work
- [ ] Logo links to home
- [ ] Credit balance visible in header (when logged in)

### H3. Loading States
- [ ] Loading spinners appear during API calls
- [ ] No blank screens during transitions

### H4. Beta Indicators
- [ ] Yellow warning banners on all main pages
- [ ] "Demo" labels on credits
- [ ] Clear messaging about beta status

---

## I. FRAUD SIMULATION TESTS

### I1. Rapid Offer Completion
- [ ] Complete offers in quick succession
- [ ] Rate limiting should kick in

### I2. Multiple Accounts (if testable)
- [ ] Same IP creating multiple accounts
- [ ] Should trigger fraud detection

### I3. Device Fingerprinting
- [ ] Complete offer → Device fingerprint stored
- [ ] Same device, different account → Detection possible

---

## J. DATA PERSISTENCE TESTS

### J1. LocalStorage Items
- [ ] accessToken stored after login
- [ ] refreshToken stored after login
- [ ] user JSON stored after login
- [ ] completedDemoOffers stored after completing offers
- [ ] demo_wallet_credits stored after earning

### J2. Clear Storage
- [ ] Clear localStorage
- [ ] Logout should clear all auth data
- [ ] Demo credits persist separately

---

## Test Environment Requirements

### Backend
- PostgreSQL running
- Backend server on :3001
- `.env` properly configured

### Frontend
- Frontend dev server on :3000
- `NEXT_PUBLIC_API_URL=http://localhost:3001/api`

### Database
- Run migrations: `npx prisma migrate dev`
- Admin user created via Prisma Studio

---

## Known Beta Limitations

1. **No real email delivery** - Check console logs for verification links
2. **No real withdrawals** - Blocked in beta mode
3. **Demo credits only** - LocalStorage-based, not real database
4. **Limited fraud detection** - Basic rate limiting only
5. **No real CPA integrations** - Mock offers only

---

## Bug Report Template

```
**Title**: [Brief description]
**Severity**: Critical / High / Medium / Low
**Page**: [URL where bug occurs]
**Steps to Reproduce**:
1. 
2. 
3. 

**Expected Result**: 
**Actual Result**: 
**Screenshots**: [if applicable]
**Console Errors**: [if any]
**Browser**: [Chrome/Firefox/Safari version]
```

---

## Sign-Off

| Tester | Date | Pass/Fail | Notes |
|--------|------|-----------|-------|
|        |      |           |       |
