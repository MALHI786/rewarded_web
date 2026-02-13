# RewardsMarket Beta - Quick Start Guide

## What Was Implemented

### Frontend Pages (Next.js 14 + Tailwind CSS)

| Route | Description |
|-------|-------------|
| `/` | Homepage with hero, how it works, trust section |
| `/login` | User login with email/password |
| `/register` | User registration with validation |
| `/forgot-password` | Password reset request |
| `/reset-password` | Set new password (with token) |
| `/verify-email` | Email verification handler |
| `/dashboard` | User dashboard with stats, quick actions |
| `/wallet` | Credits balance, transactions, withdrawals |
| `/earn` | Earn credits through demo/mock offers |
| `/marketplace` | Browse listings with filters |
| `/create-listing` | Create new listing with boost options |
| `/admin` | Admin dashboard (stats overview) |
| `/admin/users` | User management with status control |
| `/admin/withdrawals` | Withdrawal request review |
| `/admin/fraud` | Fraud events monitoring |
| `/terms` | Terms of Service page |
| `/privacy` | Privacy Policy page |
| `/disclaimer` | Rewards Disclaimer page |

### Backend Additions

| File | Description |
|------|-------------|
| `src/common/email.service.ts` | SMTP email service for verification and reset |
| `.env.example` | Environment variables template (updated) |

---

## Quick Start

### 1. Backend Setup

```bash
cd backend

# Install dependencies (including new nodemailer)
npm install

# Create .env from example
cp .env.example .env
# Edit .env with your values

# Run migrations
npx prisma migrate dev

# Start server
npm run start:dev
```

### 2. Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Create .env.local
cp .env.example .env.local
# Edit with your API URL

# Start dev server
npm run dev
```

### 3. Create Admin User

```sql
-- Run in PostgreSQL to promote a user to admin
UPDATE users SET role = 'ADMIN' WHERE email = 'your-admin@email.com';
```

---

## Environment Variables

### Backend (.env)

```env
# Required
DATABASE_URL="postgresql://user:pass@localhost:5432/rewardsmarket"
JWT_SECRET="your-secure-random-secret"

# Optional - Email (will log if not set)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password
SMTP_FROM="RewardsMarket <noreply@rewardsmarket.com>"

# Platform
PLATFORM_COMMISSION=0.30
MIN_WITHDRAWAL=100
APP_URL=http://localhost:3000
```

### Frontend (.env.local)

```env
NEXT_PUBLIC_API_URL=http://localhost:3001/api
```

---

## Mock Reward System (Beta Mode)

The `/earn` page includes demo offers that:
- Simulate CPA offer completion
- Show realistic offer types (surveys, app installs, videos)
- Are clearly labeled as "Demo"
- Store completion state in localStorage

In production, replace with real CPA network integration.

---

## Testing

See [TESTING_CHECKLIST.md](./TESTING_CHECKLIST.md) for comprehensive manual testing guide.

---

## Key Design Decisions

### Ethical & Compliant
- ✅ No "get rich quick" claims
- ✅ No AdSense or incentivized clicks
- ✅ Clear 70/30 reward split explanation
- ✅ Demo offers clearly labeled
- ✅ Legal pages with plain language

### Security
- ✅ JWT authentication with refresh tokens
- ✅ Password hashing with bcrypt (12 rounds)
- ✅ Email verification required
- ✅ Fraud detection and logging
- ✅ Admin-only routes protected

### User Experience
- ✅ Clean, dark-themed UI
- ✅ Mobile-responsive
- ✅ Clear wallet balance everywhere
- ✅ Transparent reward rules
- ✅ Helpful error messages

---

## Next Steps for Production

1. **CPA Integration**: Connect to real networks (AdGate, OfferToro, CPALead)
2. **Payment Gateway**: Integrate JazzCash/Easypaisa/PayPal
3. **Image Upload**: Add image storage for listings
4. **Rate Limiting**: Configure Redis-based throttling
5. **Analytics**: Add user behavior tracking
6. **Monitoring**: Set up error tracking (Sentry)
7. **CDN**: Configure image/asset CDN
8. **SSL**: Enable HTTPS in production

---

## Support

For issues or questions, please open a GitHub issue or contact the development team.
