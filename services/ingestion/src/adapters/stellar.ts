import { safeFetch } from "../http";
import type { ChainNetworkStats } from "@hawq/types";

/**
 * Stellar network stats, read from Stellar's public Horizon API (no key needed).
 * Horizon is the HTTP interface to the Stellar network, run by the Stellar
 * Development Foundation and others. Override with STELLAR_HORIZON_URL to use
 * your own node or a provider with higher rate limits.
 *
 * Reference: https://developers.stellar.org/docs/data/apis/horizon/api-reference
 *
 * Network-level data only. HawQ does not track Stellar wallets.
 */
const HORIZON = (process.env.STELLAR_HORIZON_URL ?? "https://horizon.stellar.org").replace(/\/$/, "");

/** The fields of a Horizon ledger record that HawQ reads. */
export type HorizonLedger = {
  sequence: number;
  closed_at: string;
  successful_transaction_count: number;
  failed_transaction_count: number;
  operation_count: number;
  base_fee_in_stroops: number;
  protocol_version: number;
};

type LedgersResponse = { _embedded: { records: HorizonLedger[] } };

/** The fields of Horizon's /fee_stats that HawQ reads. Values come back as strings. */
export type HorizonFeeStats = {
  ledger_capacity_usage: string;
  fee_charged: { p50: string; p99: string };
};

const STROOPS_PER_XLM = 10_000_000;

/** Horizon sends fee numbers as strings. Empty or malformed values mean "unknown", never 0. */
function toNumber(value: string | number | undefined | null): number | null {
  if (value === undefined || value === null || value === "") return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

/** Turn Horizon's two responses into one network-stats record. Pure, so it can be tested offline. */
export function buildStellarStats(
  ledger: HorizonLedger,
  fees: HorizonFeeStats,
  fetchedAt = Date.now(),
): ChainNetworkStats {
  const closedAtMs = Date.parse(ledger.closed_at);
  const transactions = ledger.successful_transaction_count + ledger.failed_transaction_count;
  const medianFeeStroops = toNumber(fees.fee_charged?.p50);

  return {
    chain: "stellar",
    blockHeight: ledger.sequence, // Stellar calls blocks "ledgers"
    metrics: {
      latestLedgerClosedAt: Number.isFinite(closedAtMs) ? closedAtMs : null,
      transactionsInLatestLedger: transactions,
      failedTransactionsInLatestLedger: ledger.failed_transaction_count,
      operationsInLatestLedger: ledger.operation_count,
      baseFeeStroops: ledger.base_fee_in_stroops,
      medianFeeChargedStroops: medianFeeStroops,
      medianFeeChargedXlm: medianFeeStroops === null ? null : medianFeeStroops / STROOPS_PER_XLM,
      p99FeeChargedStroops: toNumber(fees.fee_charged?.p99),
      ledgerCapacityUsage: toNumber(fees.ledger_capacity_usage),
      protocolVersion: ledger.protocol_version,
    },
    fetchedAt,
  };
}

export async function fetchStellarNetworkStats(): Promise<ChainNetworkStats> {
  const [ledgers, fees] = await Promise.all([
    safeFetch<LedgersResponse>(`${HORIZON}/ledgers?order=desc&limit=1`),
    safeFetch<HorizonFeeStats>(`${HORIZON}/fee_stats`),
  ]);
  const ledger = ledgers._embedded?.records?.[0];
  if (!ledger) throw new Error("Horizon returned no ledgers");
  return buildStellarStats(ledger, fees);
}
