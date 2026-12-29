import { describe, expect, test } from "bun:test";
import { STELLAR_PAIRS, parseAggregations, rebucket, summarizeMarket, type Candle } from "./stellarDex";

const HOUR = 3_600_000;

// Shaped like Horizon's /trade_aggregations records: every number arrives as a string.
const records = [
  { timestamp: "1000000000", trade_count: "12", base_volume: "500.0", counter_volume: "60.0", open: "0.12", high: "0.13", low: "0.11", close: "0.125" },
  { timestamp: 1000000000 + HOUR, trade_count: 8, base_volume: "300.0", counter_volume: "36.9", open: "0.125", high: "0.126", low: "0.12", close: "0.123" },
];

describe("parseAggregations", () => {
  test("reads Horizon's string numbers and sorts by time", () => {
    const candles = parseAggregations([records[1]!, records[0]!]);
    expect(candles.map((c) => c.time)).toEqual([1000000000, 1000000000 + HOUR]);
    expect(candles[0]!.close).toBe(0.125);
    expect(candles[0]!.quoteVolume).toBe(60);
    expect(candles[0]!.trades).toBe(12);
  });

  test("drops records without usable prices", () => {
    const bad = [{ timestamp: "1", open: "0", high: "0", low: "0", close: "0" }, { timestamp: "2", open: "x", high: "1", low: "1", close: "1" }];
    expect(parseAggregations(bad)).toEqual([]);
  });
});

describe("rebucket", () => {
  test("merges four hourly candles into one four-hour candle", () => {
    const start = 4 * HOUR * 1000; // aligned to a four-hour boundary
    const hourly: Candle[] = [0, 1, 2, 3].map((i) => ({
      time: start + i * HOUR,
      open: 10 + i,
      high: 20 + i,
      low: 5 - i,
      close: 11 + i,
      volume: 1,
      quoteVolume: 2,
      trades: 3,
    }));
    const [merged, ...rest] = rebucket(hourly, 4 * HOUR);
    expect(rest).toHaveLength(0);
    expect(merged).toMatchObject({ time: start, open: 10, high: 23, low: 2, close: 14, volume: 4, quoteVolume: 8, trades: 12 });
  });
});

describe("summarizeMarket", () => {
  const pair = STELLAR_PAIRS[0]!;
  const now = 100 * HOUR;
  const hourly: Candle[] = Array.from({ length: 49 }, (_, i) => ({
    time: now - (49 - i) * HOUR,
    open: 0.1,
    high: 0.2,
    low: 0.05,
    close: 0.1 + i / 1000,
    volume: 10,
    quoteVolume: 2,
    trades: 1,
  }));

  test("uses the latest close as the price and the close from 24 hours earlier as the previous price", () => {
    const m = summarizeMarket(pair, hourly, now)!;
    expect(m.symbol).toBe("XLM/USDC");
    expect(m.baseSymbol).toBe("XLM");
    expect(m.quoteSymbol).toBe("USDC");
    expect(m.markPrice).toBeCloseTo(0.148, 6);
    expect(m.previousPrice).toBeCloseTo(0.124, 6);
    expect(m.dayVolume).toBe(48); // 24 candles x 2 USDC
  });

  test("returns null when there are no trades", () => {
    expect(summarizeMarket(pair, [], now)).toBeNull();
  });
});
