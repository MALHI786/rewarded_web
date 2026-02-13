# Rewarded Web Platform with Marketplace

A complete, safe, and legal rewarded platform integrated with OLX-style marketplace.

## Quick Start

### Prerequisites
- Node.js 18+
- PostgreSQL 15+
- Redis (optional, for caching)

### Setup

1. **Start Database** (using Docker):
   ```bash
   docker-compose up -d
   ```

2. **Backend Setup**:
   ```bash
   cd backend
   npm install
   cp .env.example .env
   # Edit .env with your settings
   npx prisma migrate dev
   npm run start:dev
   ```

3. **Frontend Setup**:
   ```bash
   cd frontend
   npm install
   npm run dev
   ```

4. **Access**:
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:3001/api

## Project Structure

```
olx-rewards-platform/
├── frontend/          # Next.js 14 App
├── backend/           # NestJS API
├── shared/            # Shared types
├── docs/
│   └── legal/         # Legal documents
└── docker-compose.yml
```

## Features

- ✅ User Authentication (Email + Google OAuth)
- ✅ 70/30 CPA Reward System
- ✅ Wallet with Transactions
- ✅ Anti-Fraud Detection
- ✅ OLX-style Marketplace
- ✅ Featured Ads & Boosts
- ✅ Admin Dashboard
- ✅ Legal Compliance

## License

Proprietary - All Rights Reserved
