import { useQuery } from "@tanstack/react-query";
import { getPerpMarkets, getPredictionMarkets, getSpotMarkets, getStellarSpotMarkets, type Position } from "../lib/api/hawq";

async function getMids(): Promise<Record<string, string>> {
  const res = await fetch("https://api.hyperliquid.xyz/info", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ type: "allMids" }),
  });
  if (!res.ok) throw new Error("Hyperliquid unavailable");
  return res.json();
}

/** Returns the current price for a logged position, or undefined if unknown. */
export function readClosed(): Record<string, number> {
  try {
    return JSON.parse(window.localStorage.getItem("hawq:closed") ?? "{}");
  } catch {
    return {};
  }
}

export function useLivePrice() {
  const mids = useQuery({ queryKey: ["hl-mids"], queryFn: getMids, refetchInterval: 1_500 }).data;
  const perps = useQuery({ queryKey: ["hawq-perps-markets"], queryFn: getPerpMarkets, refetchInterval: 10_000 }).data;
  const hyper = useQuery({ queryKey: ["hyperliquid-spot-markets"], queryFn: getSpotMarkets, refetchInterval: 10_000 }).data;
  const stellar = useQuery({ queryKey: ["stellar-spot-markets"], queryFn: getStellarSpotMarkets, refetchInterval: 5_000 }).data;
  const predictions = useQuery({ queryKey: ["hawq-predictions-markets", "all", "all"], queryFn: () => getPredictionMarkets("all", "all"), refetchInterval: 15_000 }).data;

  return (p: Pick<Position, "product" | "symbolOrMarket" | "side"> & { id?: Position["id"] }): number | undefined => {
    const exit = p.id === undefined ? undefined : readClosed()[String(p.id)];
    if (exit) return exit;
    if (p.product === "prediction") {
      const m = predictions?.find((x) => x.id === p.symbolOrMarket);
      return m && (p.side === "yes" ? m.yesPrice : m.noPrice);
    }
    if (p.product === "perp") {
      const coin = p.symbolOrMarket.replace(/-PERP$/i, "");
      return Number(mids?.[coin]) || perps?.find((x) => x.symbol === p.symbolOrMarket)?.markPrice;
    }
    const s = stellar?.find((x) => x.symbol === p.symbolOrMarket);
    if (s) return s.markPrice;
    const h = hyper?.find((x) => x.symbol === p.symbolOrMarket);
    return h && (Number(mids?.[h.candleSymbol]) || h.markPrice);
  };
}
