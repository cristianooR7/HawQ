-- Keeps the database from filling its volume.
-- The ingestion worker writes a snapshot every few minutes and nothing ever deleted old rows.
-- TimescaleDB now drops chunks older than these windows automatically. Safe to re-run.
SELECT add_retention_policy('perps_market_snapshots',      INTERVAL '2 days', if_not_exists => TRUE);
SELECT add_retention_policy('price_snapshots',             INTERVAL '3 days', if_not_exists => TRUE);
SELECT add_retention_policy('protocol_tvl_snapshots',      INTERVAL '3 days', if_not_exists => TRUE);
SELECT add_retention_policy('chain_tvl_snapshots',         INTERVAL '7 days', if_not_exists => TRUE);
SELECT add_retention_policy('chain_wallet_snapshots',      INTERVAL '7 days', if_not_exists => TRUE);
SELECT add_retention_policy('chain_network_stats',         INTERVAL '7 days', if_not_exists => TRUE);
SELECT add_retention_policy('prediction_market_snapshots', INTERVAL '7 days', if_not_exists => TRUE);
