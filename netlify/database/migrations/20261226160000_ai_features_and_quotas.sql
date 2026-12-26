-- Migration 2: Daily AI Quota Tracking & Transfer Brute-Force Audit Index
ALTER TABLE tstd_players
  ADD COLUMN IF NOT EXISTS ai_calls_date DATE NULL,
  ADD COLUMN IF NOT EXISTS ai_calls_today INTEGER NOT NULL DEFAULT 0 CHECK (ai_calls_today >= 0 AND ai_calls_today <= 1000),
  ADD COLUMN IF NOT EXISTS last_divination_date DATE NULL;

CREATE INDEX IF NOT EXISTS idx_tstd_audit_ip_event_time
  ON tstd_security_audit (ip_hash, event_type, created_at DESC)
  WHERE ip_hash IS NOT NULL;
