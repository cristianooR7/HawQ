-- Repair existing simulated_positions tables created by older deployments.
-- CREATE TABLE IF NOT EXISTS is not enough when the table already exists with
-- an older column set, so add each current column independently.
CREATE TABLE IF NOT EXISTS simulated_positions (
  id            BIGSERIAL PRIMARY KEY,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  product       TEXT NOT NULL,
  venue         TEXT NOT NULL,
  symbol_or_market TEXT NOT NULL,
  side          TEXT NOT NULL,
  size_usd      DOUBLE PRECISION NOT NULL,
  entry_price   DOUBLE PRECISION,
  status        TEXT NOT NULL DEFAULT 'open',
  is_testnet    BOOLEAN NOT NULL DEFAULT true,
  wallet_address TEXT,
  meta          JSONB
);

ALTER TABLE simulated_positions
  ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  ADD COLUMN IF NOT EXISTS product TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS venue TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS symbol_or_market TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS side TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS size_usd DOUBLE PRECISION NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS entry_price DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'open',
  ADD COLUMN IF NOT EXISTS is_testnet BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS wallet_address TEXT,
  ADD COLUMN IF NOT EXISTS meta JSONB;

CREATE INDEX IF NOT EXISTS idx_sim_positions_wallet
  ON simulated_positions (wallet_address, created_at DESC);
