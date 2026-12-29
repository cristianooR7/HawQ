/**
 * Stellar's built-in exchange (the SDEX), read through the public Horizon API.
 * No key needed. Override the endpoint with STELLAR_HORIZON_URL.
 * Reference: https://developers.stellar.org/docs/data/apis/horizon/api-reference/list-trade-aggregations
 *
 * Spot data only: the SDEX has no perpetuals.
 */
const HORIZON = (process.env.STELLAR_HORIZON_URL ?? "https://horizon.stellar.org").replace(/\/$/, "");

/** Circle's USDC on Stellar mainnet. Check against Circle's documentation before relying on it. */
const USDC_ISSUER = "GA5ZSEJYB37JRC5AVCIA5MOP4RHTM335X2KGX3IHOJAPP5RE34K4KZVN";
const AQUA_ISSUER = "GBNZILSTVQZ4R7IKQDGHYGY2QXL5QOFJYQMXPKWRRM5PAV7Y4M67AQUA";

export type StellarAsset = { code: string; issuer: string | null }; // issuer null = native XLM
export type StellarPair = { symbol: string; base: StellarAsset; counter: StellarAsset };

/** USD-quoted pairs only, so the website can label prices in dollars. A pair with no recent trades is skipped. */
export const STELLAR_PAIRS: StellarPair[] = [
  {
    symbol: "XLM/USDC",
    base: { code: "XLM", issuer: null },
    counter: { code: "USDC", issuer: USDC_ISSUER },
  },
  {
    symbol: "AQUA/USDC",
    base: { code: "AQUA", issuer: AQUA_ISSUER },
    counter: { code: "USDC", issuer: USDC_ISSUER },
  },
];

export type Candle = {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number; // in the base asset
  quoteVolume: number; // in the counter asset (USDC, so roughly US dollars)
  trades: number;
};

/** Horizon only accepts these bucket sizes. Four-hour candles are built from hourly ones. */
const HORIZON_RESOLUTIONS = new Set([60_000, 300_000, 900_000, 3_600_000, 86_400_000, 604_800_000]);
const HOUR = 3_600_000;
const PAGE_LIMIT = 200;
const MAX_PAGES = 25;

export type HorizonAggregation = {
  timestamp: string | number;
  trade_count?: string | number;
  base_volume?: string;
  counter_volume?: string;
  open?: string;
  high?: string;
  low?: string;
  close?: string;
};

function num(value: unknown): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : NaN;
}

/** Turn Horizon records into candles, dropping any record without usable prices. Pure, so it can be tested offline. */
export function parseAggregations(records: HorizonAggregation[]): Candle[] {
  return records
    .map((r) => ({
      time: num(r.timestamp),
      open: num(r.open),
      high: num(r.high),
      low: num(r.low),
      close: num(r.close),
      volume: num(r.base_volume ?? 0),
      quoteVolume: num(r.counter_volume ?? 0),
      trades: num(r.trade_count ?? 0),
    }))
    .filter(
      (c) =>
        [c.time, c.open, c.high, c.low, c.close].every((v) => Number.isFinite(v)) &&
        c.open > 0 &&
        c.high > 0 &&
        c.low > 0 &&
        c.close > 0,
    )
    .map((c) => ({
      ...c,
      volume: Number.isFinite(c.volume) ? c.volume : 0,
      quoteVolume: Number.isFinite(c.quoteVolume) ? c.quoteVolume : 0,
      trades: Number.isFinite(c.trades) ? c.trades : 0,
    }))
    .sort((a, b) => a.time - b.time);
}

/** Merge candles into larger buckets, for example four one-hour candles into one four-hour candle. */
export function rebucket(candles: Candle[], bucketMs: number): Candle[] {
  const buckets = new Map<number, Candle>();
  for (const c of candles) {
    const key = Math.floor(c.time / bucketMs) * bucketMs;
    const existing = buckets.get(key);
    if (!existing) {
      buckets.set(key, { ...c, time: key });
    } else {
      existing.high = Math.max(existing.high, c.high);
      existing.low = Math.min(existing.low, c.low);
      existing.close = c.close;
      existing.volume += c.volume;
      existing.quoteVolume += c.quoteVolume;
      existing.trades += c.trades;
    }
  }
  return [...buckets.values()].sort((a, b) => a.time - b.time);
}

export type StellarSpotMarket = {
  symbol: string;
  candleSymbol: string;
  baseSymbol: string;
  quoteSymbol: string;
  markPrice: number;
  previousPrice: number;
  dayVolume: number;
};

/** Summarise a pair from its recent hourly candles. Returns null if there is nothing to show. Pure. */
export function summarizeMarket(pair: StellarPair, hourly: Candle[], now: number): StellarSpotMarket | null {
  if (!hourly.length) return null;
  const last = hourly[hourly.length - 1]!;
  const dayAgo = now - 24 * HOUR;
  // The close of the last candle at least 24 hours old; the first open if the pair is newer than that.
  const older = [...hourly].reverse().find((c) => c.time + HOUR <= dayAgo);
  const previousPrice = older ? older.close : hourly[0]!.open;
  const dayVolume = hourly.filter((c) => c.time >= dayAgo).reduce((sum, c) => sum + c.quoteVolume, 0);
  return {
    symbol: pair.symbol,
    candleSymbol: pair.symbol,
    baseSymbol: pair.base.code,
    quoteSymbol: pair.counter.code,
    markPrice: last.close,
    previousPrice,
    dayVolume,
  };
}

function assetParams(prefix: "base" | "counter", asset: StellarAsset): Record<string, string> {
  if (asset.issuer === null) return { [`${prefix}_asset_type`]: "native" };
  return {
    [`${prefix}_asset_type`]: asset.code.length <= 4 ? "credit_alphanum4" : "credit_alphanum12",
    [`${prefix}_asset_code`]: asset.code,
    [`${prefix}_asset_issuer`]: asset.issuer,
  };
}

async function getJson<T>(url: string): Promise<T> {
  const response = await fetch(url, { signal: AbortSignal.timeout(15_000) });
  if (!response.ok) throw new Error(`Horizon request failed (${response.status})`);
  return (await response.json()) as T;
}

/** Fetch candles at a size Horizon supports, paging until the range is covered. */
async function fetchAggregations(
  pair: StellarPair,
  resolution: number,
  startTime: number,
  endTime: number,
): Promise<Candle[]> {
  if (!HORIZON_RESOLUTIONS.has(resolution)) throw new Error("Unsupported resolution");
  const all: Candle[] = [];
  let cursor = startTime;
  for (let page = 0; page < MAX_PAGES && cursor < endTime; page++) {
    const params = new URLSearchParams({
      ...assetParams("base", pair.base),
      ...assetParams("counter", pair.counter),
      start_time: String(cursor),
      end_time: String(endTime),
      resolution: String(resolution),
      order: "asc",
      limit: String(PAGE_LIMIT),
    });
    const body = await getJson<{ _embedded?: { records?: HorizonAggregation[] } }>(
      `${HORIZON}/trade_aggregations?${params}`,
    );
    const records = body._embedded?.records ?? [];
    const candles = parseAggregations(records);
    all.push(...candles);
    if (records.length < PAGE_LIMIT) break;
    const lastTime = Math.max(...records.map((r) => num(r.timestamp)).filter(Number.isFinite));
    if (!Number.isFinite(lastTime) || lastTime + resolution <= cursor) break;
    cursor = lastTime + resolution;
  }
  return [...new Map(all.map((c) => [c.time, c])).values()].sort((a, b) => a.time - b.time);
}

const CANDLE_INTERVALS: Record<string, { resolution: number; bucket?: number }> = {
  "1m": { resolution: 60_000 },
  "5m": { resolution: 300_000 },
  "15m": { resolution: 900_000 },
  "1h": { resolution: 3_600_000 },
  "4h": { resolution: 3_600_000, bucket: 4 * HOUR },
  "1d": { resolution: 86_400_000 },
};

export function findStellarPair(symbol: string): StellarPair | undefined {
  return STELLAR_PAIRS.find((p) => p.symbol === symbol.toUpperCase());
}

export function isStellarInterval(interval: string): boolean {
  return interval in CANDLE_INTERVALS;
}

export async function getStellarCandles(pair: StellarPair, interval: string, days: number): Promise<Candle[]> {
  const spec = CANDLE_INTERVALS[interval];
  if (!spec) throw new Error("Unsupported interval");
  const endTime = Date.now();
  const startTime = endTime - days * 24 * HOUR;
  const base = await fetchAggregations(pair, spec.resolution, startTime, endTime);
  return spec.bucket ? rebucket(base, spec.bucket) : base;
}

let marketCache: { expiresAt: number; markets: StellarSpotMarket[] } | null = null;

export async function getStellarSpotMarkets(): Promise<StellarSpotMarket[]> {
  if (marketCache && marketCache.expiresAt > Date.now()) return marketCache.markets;
  const now = Date.now();
  const results = await Promise.allSettled(
    STELLAR_PAIRS.map(async (pair) =>
      summarizeMarket(pair, await fetchAggregations(pair, HOUR, now - 49 * HOUR, now), now),
    ),
  );
  const markets = results.flatMap((r) => (r.status === "fulfilled" && r.value ? [r.value] : []));
  // If every pair failed, report it, rather than caching an empty list as if it were real.
  if (!markets.length) throw new Error("Stellar exchange data is unavailable");
  marketCache = { expiresAt: now + 15_000, markets };
  return markets;
}
