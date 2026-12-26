-- Server-Authoritative Game State & Security Schema for "Trường Sinh Tu Đạo" v2
-- Enforces database-level invariants + PostgreSQL Row Level Security (RLS) + Append-only Audit Logs
-- + One-Time Expiring Transfer Codes (sync between Phone & PC without exposing editable saves)

CREATE TABLE IF NOT EXISTS tstd_players (
  player_id UUID PRIMARY KEY,
  state_json JSONB NOT NULL,
  state_version BIGINT NOT NULL DEFAULT 1 CHECK (state_version >= 1),
  realm_step INTEGER NOT NULL DEFAULT 0 CHECK (realm_step >= 0 AND realm_step <= 100000),
  highest_step INTEGER NOT NULL DEFAULT 0 CHECK (highest_step >= realm_step AND highest_step <= 100000),
  dao_fruits INTEGER NOT NULL DEFAULT 0 CHECK (dao_fruits >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_tick_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_breath_at TIMESTAMPTZ NULL,
  last_ai_at TIMESTAMPTZ NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_tstd_timestamps_monotonic CHECK (last_tick_at >= created_at AND last_seen_at >= created_at)
);

CREATE TABLE IF NOT EXISTS tstd_transfer_codes (
  code_hash TEXT PRIMARY KEY CHECK (char_length(code_hash) = 64),
  player_id UUID NOT NULL REFERENCES tstd_players(player_id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ NOT NULL,
  used_at TIMESTAMPTZ NULL
);

CREATE INDEX IF NOT EXISTS idx_tstd_transfer_expires
  ON tstd_transfer_codes (expires_at);

CREATE TABLE IF NOT EXISTS tstd_security_audit (
  id BIGSERIAL PRIMARY KEY,
  player_id UUID NULL,
  event_type TEXT NOT NULL CHECK (char_length(event_type) BETWEEN 1 AND 64),
  ip_hash TEXT NULL CHECK (ip_hash IS NULL OR char_length(ip_hash) = 64),
  details JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_tstd_audit_created_at
  ON tstd_security_audit (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_tstd_audit_player_created
  ON tstd_security_audit (player_id, created_at DESC)
  WHERE player_id IS NOT NULL;

-- Row Level Security: each transaction can ONLY access its own authenticated player_id
ALTER TABLE tstd_players ENABLE ROW LEVEL SECURITY;
ALTER TABLE tstd_players FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS tstd_players_self_only ON tstd_players;
CREATE POLICY tstd_players_self_only
  ON tstd_players
  FOR ALL
  USING (
    player_id = NULLIF(current_setting('app.current_player_id', true), '')::uuid
  )
  WITH CHECK (
    player_id = NULLIF(current_setting('app.current_player_id', true), '')::uuid
  );

-- Transfer codes: owner can create/read own; claim uses explicit lookup scoped by app.transfer_code_hash
ALTER TABLE tstd_transfer_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE tstd_transfer_codes FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS tstd_transfer_owner_or_claim ON tstd_transfer_codes;
CREATE POLICY tstd_transfer_owner_or_claim
  ON tstd_transfer_codes
  FOR ALL
  USING (
    player_id = NULLIF(current_setting('app.current_player_id', true), '')::uuid
    OR code_hash = NULLIF(current_setting('app.transfer_code_hash', true), '')
  )
  WITH CHECK (
    player_id = NULLIF(current_setting('app.current_player_id', true), '')::uuid
    OR code_hash = NULLIF(current_setting('app.transfer_code_hash', true), '')
  );

-- Audit log table is strictly append-only
ALTER TABLE tstd_security_audit ENABLE ROW LEVEL SECURITY;
ALTER TABLE tstd_security_audit FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS tstd_audit_insert_only ON tstd_security_audit;
CREATE POLICY tstd_audit_insert_only
  ON tstd_security_audit
  FOR INSERT
  WITH CHECK (true);
