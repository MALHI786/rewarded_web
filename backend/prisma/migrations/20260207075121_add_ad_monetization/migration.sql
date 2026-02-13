-- CreateEnum
CREATE TYPE "AdNetworkType" AS ENUM ('ADSENSE', 'CPA_NETWORK', 'DIRECT_SPONSOR', 'AFFILIATE');

-- CreateEnum
CREATE TYPE "AdEventType" AS ENUM ('AD_VIEW', 'AD_CLICK', 'AD_COMPLETION', 'AD_CONVERSION');

-- CreateEnum
CREATE TYPE "RewardStatus" AS ENUM ('PENDING', 'VALIDATING', 'CONFIRMED', 'CREDITED', 'REJECTED', 'CLAWED_BACK');

-- CreateEnum
CREATE TYPE "AdUnitType" AS ENUM ('DISPLAY_BANNER', 'VIDEO_REWARD', 'INTERSTITIAL', 'NATIVE', 'OFFER_WALL', 'SURVEY', 'APP_INSTALL');

-- CreateTable
CREATE TABLE "ad_networks" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "type" "AdNetworkType" NOT NULL,
    "display_name" TEXT NOT NULL,
    "api_endpoint" TEXT,
    "api_key" TEXT,
    "secret_key" TEXT,
    "publisher_id" TEXT,
    "postback_url" TEXT,
    "postback_secret" TEXT,
    "postback_method" TEXT NOT NULL DEFAULT 'GET',
    "default_user_split" DECIMAL(4,2) NOT NULL DEFAULT 0.70,
    "default_platform_split" DECIMAL(4,2) NOT NULL DEFAULT 0.30,
    "max_daily_impressions" INTEGER,
    "max_daily_clicks" INTEGER,
    "min_view_duration" INTEGER,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_test_mode" BOOLEAN NOT NULL DEFAULT false,
    "metadata" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ad_networks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ad_units" (
    "id" TEXT NOT NULL,
    "network_id" TEXT NOT NULL,
    "external_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "type" "AdUnitType" NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "icon_url" TEXT,
    "instructions" TEXT,
    "payout_amount" DECIMAL(12,2) NOT NULL,
    "payout_currency" TEXT NOT NULL DEFAULT 'USD',
    "user_payout" DECIMAL(12,2) NOT NULL,
    "platform_payout" DECIMAL(12,2) NOT NULL,
    "category" TEXT,
    "countries" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "min_age" INTEGER,
    "daily_limit" INTEGER,
    "user_lifetime_limit" INTEGER,
    "target_url" TEXT,
    "tracking_params" JSONB,
    "requires_view" BOOLEAN NOT NULL DEFAULT true,
    "requires_click" BOOLEAN NOT NULL DEFAULT false,
    "requires_completion" BOOLEAN NOT NULL DEFAULT true,
    "min_view_duration" INTEGER NOT NULL DEFAULT 5,
    "disclaimer" TEXT DEFAULT 'This is a sponsored offer. Complete the required action to earn credits.',
    "is_sponsored" BOOLEAN NOT NULL DEFAULT true,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ad_units_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ad_events" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "ad_unit_id" TEXT NOT NULL,
    "network_id" TEXT NOT NULL,
    "event_type" "AdEventType" NOT NULL,
    "session_id" TEXT NOT NULL,
    "event_time" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "view_duration" INTEGER,
    "click_to_complete" INTEGER,
    "ip_address" TEXT,
    "device_fingerprint" TEXT,
    "user_agent" TEXT,
    "referrer" TEXT,
    "is_valid" BOOLEAN NOT NULL DEFAULT false,
    "validated_at" TIMESTAMP(3),
    "validation_reason" TEXT,
    "server_verified" BOOLEAN NOT NULL DEFAULT false,
    "network_confirmed" BOOLEAN NOT NULL DEFAULT false,
    "metadata" JSONB,

    CONSTRAINT "ad_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "reward_claims" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "ad_unit_id" TEXT NOT NULL,
    "network_id" TEXT NOT NULL,
    "ad_event_id" TEXT,
    "external_transaction_id" TEXT,
    "session_id" TEXT NOT NULL,
    "gross_amount" DECIMAL(12,2) NOT NULL,
    "platform_cut" DECIMAL(12,2) NOT NULL,
    "user_amount" DECIMAL(12,2) NOT NULL,
    "status" "RewardStatus" NOT NULL DEFAULT 'PENDING',
    "pending_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "validating_at" TIMESTAMP(3),
    "confirmed_at" TIMESTAMP(3),
    "credited_at" TIMESTAMP(3),
    "rejected_at" TIMESTAMP(3),
    "clawed_back_at" TIMESTAMP(3),
    "rejection_reason" TEXT,
    "network_postback_data" JSONB,
    "fraud_check_results" JSONB,
    "wallet_transaction_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "reward_claims_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "network_payouts" (
    "id" TEXT NOT NULL,
    "network_id" TEXT NOT NULL,
    "period_start" TIMESTAMP(3) NOT NULL,
    "period_end" TIMESTAMP(3) NOT NULL,
    "gross_revenue" DECIMAL(12,2) NOT NULL,
    "platform_revenue" DECIMAL(12,2) NOT NULL,
    "user_payouts" DECIMAL(12,2) NOT NULL,
    "total_impressions" INTEGER NOT NULL,
    "total_clicks" INTEGER NOT NULL,
    "total_completions" INTEGER NOT NULL,
    "valid_completions" INTEGER NOT NULL,
    "rejected_completions" INTEGER NOT NULL,
    "network_reported_amount" DECIMAL(12,2),
    "discrepancy" DECIMAL(12,2),
    "is_reconciled" BOOLEAN NOT NULL DEFAULT false,
    "reconciled_at" TIMESTAMP(3),
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "network_payouts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "rate_limit_entries" (
    "id" TEXT NOT NULL,
    "identifier" TEXT NOT NULL,
    "identifier_type" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "count" INTEGER NOT NULL DEFAULT 1,
    "window_start" TIMESTAMP(3) NOT NULL,
    "window_end" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "rate_limit_entries_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ad_networks_name_key" ON "ad_networks"("name");

-- CreateIndex
CREATE INDEX "ad_units_type_is_active_idx" ON "ad_units"("type", "is_active");

-- CreateIndex
CREATE UNIQUE INDEX "ad_units_network_id_external_id_key" ON "ad_units"("network_id", "external_id");

-- CreateIndex
CREATE INDEX "ad_events_user_id_event_type_event_time_idx" ON "ad_events"("user_id", "event_type", "event_time");

-- CreateIndex
CREATE INDEX "ad_events_session_id_idx" ON "ad_events"("session_id");

-- CreateIndex
CREATE INDEX "ad_events_ad_unit_id_event_type_idx" ON "ad_events"("ad_unit_id", "event_type");

-- CreateIndex
CREATE UNIQUE INDEX "reward_claims_ad_event_id_key" ON "reward_claims"("ad_event_id");

-- CreateIndex
CREATE UNIQUE INDEX "reward_claims_external_transaction_id_key" ON "reward_claims"("external_transaction_id");

-- CreateIndex
CREATE INDEX "reward_claims_user_id_status_idx" ON "reward_claims"("user_id", "status");

-- CreateIndex
CREATE INDEX "reward_claims_status_created_at_idx" ON "reward_claims"("status", "created_at");

-- CreateIndex
CREATE INDEX "reward_claims_network_id_status_idx" ON "reward_claims"("network_id", "status");

-- CreateIndex
CREATE INDEX "network_payouts_network_id_period_start_idx" ON "network_payouts"("network_id", "period_start");

-- CreateIndex
CREATE UNIQUE INDEX "network_payouts_network_id_period_start_period_end_key" ON "network_payouts"("network_id", "period_start", "period_end");

-- CreateIndex
CREATE INDEX "rate_limit_entries_identifier_action_window_start_idx" ON "rate_limit_entries"("identifier", "action", "window_start");

-- CreateIndex
CREATE UNIQUE INDEX "rate_limit_entries_identifier_identifier_type_action_window_key" ON "rate_limit_entries"("identifier", "identifier_type", "action", "window_start");

-- AddForeignKey
ALTER TABLE "ad_units" ADD CONSTRAINT "ad_units_network_id_fkey" FOREIGN KEY ("network_id") REFERENCES "ad_networks"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ad_events" ADD CONSTRAINT "ad_events_ad_unit_id_fkey" FOREIGN KEY ("ad_unit_id") REFERENCES "ad_units"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ad_events" ADD CONSTRAINT "ad_events_network_id_fkey" FOREIGN KEY ("network_id") REFERENCES "ad_networks"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reward_claims" ADD CONSTRAINT "reward_claims_ad_unit_id_fkey" FOREIGN KEY ("ad_unit_id") REFERENCES "ad_units"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reward_claims" ADD CONSTRAINT "reward_claims_network_id_fkey" FOREIGN KEY ("network_id") REFERENCES "ad_networks"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reward_claims" ADD CONSTRAINT "reward_claims_ad_event_id_fkey" FOREIGN KEY ("ad_event_id") REFERENCES "ad_events"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "network_payouts" ADD CONSTRAINT "network_payouts_network_id_fkey" FOREIGN KEY ("network_id") REFERENCES "ad_networks"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
