// ===========================================
// BETA MODE CONFIGURATION
// ===========================================
// Set to true in development/testing
// Set to false for production

export const BETA_MODE = true;

// BETA: Disable real withdrawals
export const ALLOW_REAL_WITHDRAWALS = !BETA_MODE;

// BETA: Minimum withdrawal amount (in credits)
export const MIN_WITHDRAWAL_AMOUNT = BETA_MODE ? 100 : 500;

// BETA: Rate limiting
export const RATE_LIMITS = {
    offersPerHour: BETA_MODE ? 50 : 10,
    listingsPerDay: BETA_MODE ? 20 : 5,
    withdrawalsPerDay: BETA_MODE ? 0 : 1, // No withdrawals in beta
};

// BETA: Demo labels
export const DEMO_LABELS = {
    credits: BETA_MODE ? 'Demo Credits' : 'Credits',
    wallet: BETA_MODE ? 'Demo Wallet' : 'Wallet',
    reward: BETA_MODE ? 'Demo Reward' : 'Reward',
};

// BETA: Warning messages
export const BETA_WARNINGS = {
    general: 'This is a BETA version. Credits earned here are for demonstration purposes only and have no real monetary value.',
    withdrawal: 'Withdrawals are disabled in beta mode. In production, you can withdraw real earnings.',
    earnings: 'Demo credits cannot be withdrawn. This is for testing only.',
    marketplace: 'Listings created in beta mode are for testing. In production, listings will be visible to real users.',
};

// API Configuration
export const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';

// Chatbot / n8n Configuration
// For local development: n8n runs on localhost:5678
// For production: Use your n8n cloud or self-hosted URL with ngrok/tunnel
export const N8N_WEBHOOK_URL = process.env.NEXT_PUBLIC_N8N_WEBHOOK_URL || 'http://localhost:5678/webhook/chat';
