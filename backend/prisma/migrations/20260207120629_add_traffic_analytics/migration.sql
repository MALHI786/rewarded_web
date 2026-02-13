-- CreateTable
CREATE TABLE "page_views" (
    "id" TEXT NOT NULL,
    "page_path" TEXT NOT NULL,
    "page_type" TEXT NOT NULL,
    "user_id" TEXT,
    "session_id" TEXT NOT NULL,
    "ip_address" TEXT,
    "device_fingerprint" TEXT,
    "user_agent" TEXT,
    "referrer" TEXT,
    "viewed_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "time_on_page" INTEGER,
    "scroll_depth" INTEGER,
    "click_count" INTEGER NOT NULL DEFAULT 0,
    "is_bot" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "page_views_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "traffic_quality_scores" (
    "id" TEXT NOT NULL,
    "identifier" TEXT NOT NULL,
    "identifier_type" TEXT NOT NULL,
    "overall_score" INTEGER NOT NULL DEFAULT 50,
    "engagement_score" INTEGER NOT NULL DEFAULT 50,
    "behavior_score" INTEGER NOT NULL DEFAULT 50,
    "conversion_score" INTEGER NOT NULL DEFAULT 50,
    "high_risk_patterns" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "total_page_views" INTEGER NOT NULL DEFAULT 0,
    "total_ad_views" INTEGER NOT NULL DEFAULT 0,
    "total_ad_clicks" INTEGER NOT NULL DEFAULT 0,
    "total_completions" INTEGER NOT NULL DEFAULT 0,
    "total_rewards" INTEGER NOT NULL DEFAULT 0,
    "first_seen" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "last_seen" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "traffic_quality_scores_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "daily_analytics" (
    "id" TEXT NOT NULL,
    "date" DATE NOT NULL,
    "network_id" TEXT,
    "page_views" INTEGER NOT NULL DEFAULT 0,
    "unique_visitors" INTEGER NOT NULL DEFAULT 0,
    "new_users" INTEGER NOT NULL DEFAULT 0,
    "ad_impressions" INTEGER NOT NULL DEFAULT 0,
    "ad_clicks" INTEGER NOT NULL DEFAULT 0,
    "ad_completions" INTEGER NOT NULL DEFAULT 0,
    "click_through_rate" DECIMAL(5,4) NOT NULL DEFAULT 0,
    "completion_rate" DECIMAL(5,4) NOT NULL DEFAULT 0,
    "reward_rate" DECIMAL(5,4) NOT NULL DEFAULT 0,
    "gross_revenue" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "platform_revenue" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "user_payouts" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "avg_traffic_score" DECIMAL(5,2) NOT NULL DEFAULT 50,
    "bot_traffic_percent" DECIMAL(5,2) NOT NULL DEFAULT 0,
    "fraud_events_count" INTEGER NOT NULL DEFAULT 0,
    "rejected_rewards" INTEGER NOT NULL DEFAULT 0,
    "clawed_back_amount" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "daily_analytics_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "page_views_page_type_viewed_at_idx" ON "page_views"("page_type", "viewed_at");

-- CreateIndex
CREATE INDEX "page_views_user_id_viewed_at_idx" ON "page_views"("user_id", "viewed_at");

-- CreateIndex
CREATE INDEX "page_views_session_id_idx" ON "page_views"("session_id");

-- CreateIndex
CREATE INDEX "page_views_ip_address_viewed_at_idx" ON "page_views"("ip_address", "viewed_at");

-- CreateIndex
CREATE INDEX "traffic_quality_scores_overall_score_idx" ON "traffic_quality_scores"("overall_score");

-- CreateIndex
CREATE UNIQUE INDEX "traffic_quality_scores_identifier_identifier_type_key" ON "traffic_quality_scores"("identifier", "identifier_type");

-- CreateIndex
CREATE INDEX "daily_analytics_date_idx" ON "daily_analytics"("date");

-- CreateIndex
CREATE INDEX "daily_analytics_network_id_date_idx" ON "daily_analytics"("network_id", "date");

-- CreateIndex
CREATE UNIQUE INDEX "daily_analytics_date_network_id_key" ON "daily_analytics"("date", "network_id");
