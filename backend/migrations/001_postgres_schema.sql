-- Production PostgreSQL Schema for CarCheck (Supabase / Neon / RDS ready)
-- Local development runs automatically on embedded SQLite via sql.js.

CREATE TABLE IF NOT EXISTS vehicle_cache (
  cache_key TEXT PRIMARY KEY,
  lookup_id UUID NOT NULL,
  region VARCHAR(2) NOT NULL CHECK (region IN ('US', 'UK')),
  normalized_identifier VARCHAR(32) NOT NULL,
  report_json JSONB NOT NULL,
  fetched_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_vehicle_cache_lookup_id ON vehicle_cache (lookup_id);
CREATE INDEX IF NOT EXISTS idx_vehicle_cache_expires ON vehicle_cache (expires_at);

CREATE TABLE IF NOT EXISTS entitlements (
  device_id VARCHAR(128) PRIMARY KEY,
  usage_date DATE NOT NULL DEFAULT CURRENT_DATE,
  daily_free_used INTEGER NOT NULL DEFAULT 0,
  rewarded_credits INTEGER NOT NULL DEFAULT 0,
  pass_expires_at TIMESTAMPTZ,
  last_reward_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS inspections (
  id UUID PRIMARY KEY,
  device_id VARCHAR(128) NOT NULL,
  lookup_id UUID NOT NULL,
  region VARCHAR(2) NOT NULL CHECK (region IN ('US', 'UK')),
  identifier VARCHAR(32) NOT NULL,
  vehicle_label TEXT NOT NULL,
  risk_score INTEGER NOT NULL,
  risk_level VARCHAR(20) NOT NULL,
  asking_price NUMERIC(12, 2) NOT NULL,
  currency VARCHAR(3) NOT NULL CHECK (currency IN ('USD', 'GBP')),
  checklist_json JSONB NOT NULL,
  notes TEXT NOT NULL DEFAULT '',
  negotiation_json JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_inspections_device ON inspections (device_id, updated_at DESC);
