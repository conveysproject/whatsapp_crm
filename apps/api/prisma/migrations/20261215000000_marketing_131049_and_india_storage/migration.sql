-- Additive schema support for Meta 131049 cooldown/smart retry and Marketing Messages TTL.
ALTER TABLE "contacts"
  ADD COLUMN IF NOT EXISTS "marketing_cooldown_until" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "last_marketing_blocked_at" TIMESTAMP(3);

ALTER TABLE "campaigns"
  ADD COLUMN IF NOT EXISTS "auto_retry_131049" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "respect_cooldown" BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS "ttl_seconds" INTEGER;

ALTER TABLE "campaign_recipients"
  ADD COLUMN IF NOT EXISTS "error_code" TEXT,
  ADD COLUMN IF NOT EXISTS "failed_at" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "next_retry_at" TIMESTAMP(3);

CREATE INDEX IF NOT EXISTS "campaign_recipients_campaign_id_status_error_code_idx"
  ON "campaign_recipients"("campaign_id", "status", "error_code");

CREATE INDEX IF NOT EXISTS "campaign_recipients_status_error_code_next_retry_at_idx"
  ON "campaign_recipients"("status", "error_code", "next_retry_at");
