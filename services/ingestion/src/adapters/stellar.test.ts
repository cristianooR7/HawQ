import { describe, expect, test } from "bun:test";
import { ChainNetworkStatsSchema } from "@hawq/types";
import { buildStellarStats, type HorizonFeeStats, type HorizonLedger } from "./stellar";

// Shaped like Horizon's /ledgers and /fee_stats responses (numbers in fee_stats are strings).
const ledger: HorizonLedger = {
  sequence: 58_123_456,
  closed_at: "2026-12-29T10:15:30Z",
  successful_transaction_count: 180,
  failed_transaction_count: 20,
  operation_count: 450,
  base_fee_in_stroops: 100,
  protocol_version: 23,
};
const fees: HorizonFeeStats = {
  ledger_capacity_usage: "0.37",
  fee_charged: { p50: "100", p99: "5000" },
};

describe("buildStellarStats", () => {
  test("maps ledger and fee data into network stats", () => {
    const stats = buildStellarStats(ledger, fees, 1_700_000_000_000);
    expect(stats.chain).toBe("stellar");
    expect(stats.blockHeight).toBe(58_123_456);
    expect(stats.metrics.transactionsInLatestLedger).toBe(200);
    expect(stats.metrics.failedTransactionsInLatestLedger).toBe(20);
    expect(stats.metrics.medianFeeChargedStroops).toBe(100);
    expect(stats.metrics.medianFeeChargedXlm).toBeCloseTo(0.00001, 10);
    expect(stats.metrics.ledgerCapacityUsage).toBeCloseTo(0.37, 5);
    expect(stats.metrics.latestLedgerClosedAt).toBe(Date.parse("2026-12-29T10:15:30Z"));
    expect(stats.fetchedAt).toBe(1_700_000_000_000);
  });

  test("passes the shared schema, so the API and database accept it", () => {
    expect(() => ChainNetworkStatsSchema.parse(buildStellarStats(ledger, fees))).not.toThrow();
  });

  test("reports missing fee data as null instead of NaN", () => {
    const stats = buildStellarStats(ledger, { ledger_capacity_usage: "oops", fee_charged: { p50: "", p99: "x" } });
    expect(stats.metrics.medianFeeChargedStroops).toBeNull();
    expect(stats.metrics.medianFeeChargedXlm).toBeNull();
    expect(stats.metrics.ledgerCapacityUsage).toBeNull();
  });
});
