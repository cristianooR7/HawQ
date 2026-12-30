#!/usr/bin/env python3
"""Run from the HawQ repo root: python3 hawq_patch.py"""
import pathlib, sys

W = pathlib.Path("apps/web/src")
if not W.is_dir(): sys.exit("Run this from the HawQ repo root.")
files = {}

def load(f):
    if f not in files: files[f] = (W / f).read_text(encoding="utf-8").replace("\r\n", "\n")
    return files[f]

def sub(f, old, new):
    s = load(f)
    if s.count(old) != 1: sys.exit(f"{f}: expected 1 match, found {s.count(old)}: {old[:60]!r}. Nothing was changed.")
    files[f] = s.replace(old, new)

def cut(f, start, end, new):
    """Replace from start (inclusive) to end (exclusive)."""
    s = load(f)
    a = s.find(start); b = s.find(end, a + 1)
    if a < 0 or b < 0: sys.exit(f"{f}: block not found: {start[:60]!r}. Nothing was changed.")
    files[f] = s[:a] + new + s[b:]

# ---------------- Sidebar ----------------
S = "components/Sidebar.tsx"
cut(S, '  {\n    label: "Predict",', '] satisfies', '')
sub(S, '          return (\n            <div key={group.label}>\n', '''          const flat = (to: string, label: string, Icon: typeof LayoutDashboard) => (
            <Link
              to={to}
              title={collapsed ? label : undefined}
              aria-label={label}
              className={cn(
                "flex h-10 items-center gap-3 rounded-md px-3 text-sm font-medium",
                path === to
                  ? "bg-primary/20 text-foreground"
                  : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground",
              )}
            >
              <Icon className="h-[18px] w-[18px] shrink-0" />
              {!collapsed && label}
            </Link>
          );
          return (
            <div key={group.label}>
              {group.label === "Trade" && flat("/markets", "Markets", Vote)}
''')
sub(S, '                </div>\n              )}\n            </div>\n          );\n', '''                </div>
              )}
              {group.label === "Trade" && flat("/my-positions", "My Positions", BriefcaseBusiness)}
            </div>
          );
''')
sub(S, "Multi-chain analytics", "Built for Stellar")

# ---------------- Markets ----------------
M = "routes/markets.tsx"
sub(M, '  const [region, setRegion] = useState("nigeria");\n', '  const [shown, setShown] = useState({ nigeria: 6, all: 6 });\n')
cut(M, '  const markets = useQuery({', '  const { log } = usePositions();', '''  const nigeria = useQuery({
    queryKey: ["hawq-predictions-markets", category, "nigeria"],
    queryFn: () => getPredictionMarkets(category, "nigeria"),
    refetchInterval: 15_000,
    retry: 1,
  });
  const global = useQuery({
    queryKey: ["hawq-predictions-markets", category, "all"],
    queryFn: () => getPredictionMarkets(category, "all"),
    refetchInterval: 15_000,
    retry: 1,
  });
''')
cut(M, '  const allMarkets = markets.data ?? [];', '  const buy = async', '''  const matches = (market: PredictionMarket) =>
    market.question.toLowerCase().includes(search.toLowerCase());
  const nigeriaIds = new Set((nigeria.data ?? []).map((market) => market.id));
  const sections = [
    { key: "nigeria" as const, title: "Nigeria markets", query: nigeria, list: (nigeria.data ?? []).filter(matches) },
    { key: "all" as const, title: "All regions", query: global, list: (global.data ?? []).filter((m) => !nigeriaIds.has(m.id) && matches(m)) },
  ];

''')
# drop the sports carousel so Nigeria comes first
cut(M, '      {sportsMarkets.length > 0 && (', '      <section className="space-y-3">\n        <SectionTitle>Categories', '')
sub(M, '''              onClick={() => {
                setCategory(value);
              }}''', '''              onClick={() => {
                setCategory(category === value ? "all" : value);
                setShown({ nigeria: 6, all: 6 });
              }}''')
cut(M, '      <section className="space-y-3">\n        <div className="flex flex-wrap items-center justify-between gap-3">', '          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">\n            {visibleMarkets', '''      {sections.map(({ key, title, query, list }) => (
      <section key={key} className="space-y-3">
        <SectionTitle>{title}</SectionTitle>
        {query.isLoading ? (
          <p className="py-10 text-center text-muted-foreground">Loading markets…</p>
        ) : query.isError ? (
          <p className="py-10 text-center text-destructive">Markets unavailable. Please try again later.</p>
        ) : !list.length ? (
          <div className="rounded-2xl border border-dashed border-border bg-card/50 px-5 py-8 text-center">
            <p className="font-medium">No open markets here for this filter.</p>
            {key === "nigeria" && category === "all" && !search && (
              <Button className="mt-4" onClick={() => setCreateOpen(true)}>
                <Plus className="h-4 w-4" /> Publish Nigeria markets
              </Button>
            )}
          </div>
        ) : (
''')
sub(M, '            {visibleMarkets.map((market) => (', '            {list.slice(0, shown[key]).map((market) => (')
sub(M, '''              </article>
            ))}
          </div>
        )}
      </section>
      <Link''', '''              </article>
            ))}
          </div>
        )}
        {list.length > shown[key] && (
          <div className="text-center">
            <Button variant="outline" size="sm" onClick={() => setShown((s) => ({ ...s, [key]: s[key] + 6 }))}>
              Show more ({list.length - shown[key]})
            </Button>
          </div>
        )}
      </section>
      ))}
      <Link''')
# expired starter-pack entries made the whole batch fail validation
sub(M, '      const created = await createHawqMarketsBatch(adminKey, pack);', '''      const open = pack.filter((m: { endDate: string }) => new Date(m.endDate).getTime() > Date.now());
      const created = await createHawqMarketsBatch(adminKey, open);''')
sub(M, "Nigeria starter pack · 20 markets", "Nigeria starter pack · open markets only")
sub(M, '"Publishing 20 markets…"', '"Publishing markets…"')

# ---------------- Spot: Stellar first, no toggle ----------------
P = "routes/spot.tsx"
sub(P, '  const [venue, setVenue] = useState<"hyperliquid" | "stellar">("hyperliquid");\n', '')
cut(P, '  const markets = useQuery({', '  const {\n    positions,', '''  const stellar = useQuery({ queryKey: ["stellar-spot-markets"], queryFn: getStellarSpotMarkets, refetchInterval: 10_000, retry: 1 });
  const hyper = useQuery({ queryKey: ["hyperliquid-spot-markets"], queryFn: getSpotMarkets, refetchInterval: 10_000, retry: 1 });
  const markets = {
    data: [
      ...(stellar.data ?? []).map((m) => ({ ...m, venue: "stellar" as const })),
      ...(hyper.data ?? []).map((m) => ({ ...m, venue: "hyperliquid" as const })),
    ],
    isLoading: stellar.isLoading && hyper.isLoading,
    isError: stellar.isError && hyper.isError,
  };
''')
sub(P, '  const market = markets.data?.find((item) => item.symbol === selected) ?? null;', '  const market = markets.data.find((item) => `${item.venue}:${item.symbol}` === selected) ?? null;')
sub(P, '[...(markets.data ?? [])].filter', 'markets.data.filter')
sub(P, '    [markets.data, search],', '    [stellar.data, hyper.data, search],')
cut(P, '  const switchVenue', '  const openMarket', '')
sub(P, '    const price = Number(entryPrice);', '    const price = Number(entryPrice || market?.markPrice);')
sub(P, '        venue: "demo",', '        venue: market.venue,')
sub(P, 'placeholder="Enter your price"', 'placeholder={`Live: ${market.markPrice}`}')
sub(P, 'kind={venue === "stellar" ? "stellar" : "spot"}', 'kind={market.venue === "stellar" ? "stellar" : "spot"}')
sub(P, '{venue === "stellar" ? "Stellar exchange spot" : "Hyperliquid spot"}', '{market.venue === "stellar" ? "Stellar exchange spot" : "Hyperliquid spot"}')
sub(P, 'Explore live spot markets and price charts', 'Built for Stellar: Stellar exchange pairs first, then Hyperliquid')
sub(P, '{markets.data?.length ?? 0} pairs', '{markets.data.length} pairs')
cut(P, '          <div className="mt-3 grid grid-cols-2 gap-2 rounded-md bg-muted/40 p-1">\n            {(\n', '          <div className="relative mt-3">', '')
sub(P, '            {filteredMarkets.map((item) => {', '            {filteredMarkets.map((item, index) => {')
sub(P, '''                <button
                  key={item.symbol}
                  type="button"
                  onClick={() => openMarket(item.symbol)}''', '''                <div key={`${item.venue}:${item.symbol}`}>
                {filteredMarkets[index - 1]?.venue !== item.venue && (
                  <p className="bg-secondary/40 px-4 py-1.5 text-[10px] font-semibold uppercase text-muted-foreground sm:px-5">
                    {item.venue === "stellar" ? "Stellar" : "Hyperliquid"}
                  </p>
                )}
                <button
                  type="button"
                  onClick={() => openMarket(`${item.venue}:${item.symbol}`)}''')
sub(P, '''                </button>
              );''', '''                </button>
                </div>
              );''')
cut(P, '        Market prices and candle data refresh from', '      </p>\n    </main>', '        Prices from Stellar&apos;s Horizon API and Hyperliquid. Swaps in HawQ are demo-only.\n')

# ---------------- Perps: XLM first ----------------
R = "routes/perps.tsx"
sub(R, 'useState("BTC")', 'useState("XLM")')
sub(R, '        .sort((a, b) => b.dayVolume - a.dayVolume)\n', '        .sort((a, b) => Number(b.symbol.startsWith("XLM")) - Number(a.symbol.startsWith("XLM")) || b.dayVolume - a.dayVolume)\n')
sub(R, 'Explore live perpetual markets', 'Built for Stellar: XLM first. Perp data from Hyperliquid')
sub(R, '    const price = Number(entryPrice);', '    const price = Number(entryPrice || market?.markPrice);')
sub(R, 'placeholder="Enter your price"', 'placeholder={`Live: ${market.markPrice}`}')
sub(R, 'No wallet required \ufffd no order is sent' if '\ufffd' in load(R) else 'No wallet required', 'No wallet required: no order is sent' if '\ufffd' in load(R) else 'No wallet required')

# ---------------- Live tracking in every positions table ----------------
files["hooks/useLivePrice.ts"] = '''import { useQuery } from "@tanstack/react-query";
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
export function useLivePrice() {
  const mids = useQuery({ queryKey: ["hl-mids"], queryFn: getMids, refetchInterval: 3_000 }).data;
  const perps = useQuery({ queryKey: ["hawq-perps-markets"], queryFn: getPerpMarkets, refetchInterval: 10_000 }).data;
  const hyper = useQuery({ queryKey: ["hyperliquid-spot-markets"], queryFn: getSpotMarkets, refetchInterval: 10_000 }).data;
  const stellar = useQuery({ queryKey: ["stellar-spot-markets"], queryFn: getStellarSpotMarkets, refetchInterval: 5_000 }).data;
  const predictions = useQuery({ queryKey: ["hawq-predictions-markets", "all", "all"], queryFn: () => getPredictionMarkets("all", "all"), refetchInterval: 15_000 }).data;

  return (p: Pick<Position, "product" | "symbolOrMarket" | "side">): number | undefined => {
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
'''
T = "components/PositionsTable.tsx"
sub(T, 'import { Badge } from "./ui/badge";\n', 'import { Badge } from "./ui/badge";\nimport { useLivePrice } from "../hooks/useLivePrice";\n')
sub(T, '}) {\n  return (\n', '}) {\n  const livePrice = useLivePrice();\n  return (\n')
sub(T, 'min-w-[860px]', 'min-w-[1040px]')
sub(T, '<th className="py-2 pr-4">Status</th>', '<th className="py-2 pr-4 text-right">Now</th>\n                <th className="py-2 pr-4 text-right">Live P&amp;L</th>\n                <th className="py-2 pr-4">Status</th>')
sub(T, '                  <td className="py-3 pr-4">\n                    <Badge', '''                  {(() => {
                    const now = livePrice(p);
                    const dir = p.side === "short" || p.side === "sell" ? -1 : 1;
                    const pnl = now && p.entryPrice ? dir * p.sizeUsd * (now / p.entryPrice - 1) : undefined;
                    return (
                      <>
                        <td className="py-3 pr-4 text-right tabular-nums">
                          {!now ? "—" : p.product === "prediction" ? `${(now * 100).toFixed(1)}%` : `$${now.toLocaleString(undefined, { maximumFractionDigits: 6 })}`}
                        </td>
                        <td className={`py-3 pr-4 text-right font-semibold tabular-nums ${(pnl ?? 0) >= 0 ? "text-success" : "text-destructive"}`}>
                          {pnl === undefined ? "—" : `${pnl >= 0 ? "+" : "-"}$${Math.abs(pnl).toFixed(2)} (${((pnl / p.sizeUsd) * 100).toFixed(2)}%)`}
                        </td>
                      </>
                    );
                  })()}
                  <td className="py-3 pr-4">
                    <Badge''')
# the symbol column shows readable text, not the raw id, for predictions
# ---------------- Quant paper trade in My Positions ----------------
files["components/QuantPaperCard.tsx"] = '''import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { GlassCard } from "./GlassCard";
import { useLivePrice } from "../hooks/useLivePrice";

type Open = { coin: string; entryPrice: number; quantity: number; capital: number; feeBps: number };

export function QuantPaperCard() {
  const [open, setOpen] = useState<Open | null>(null);
  const livePrice = useLivePrice();
  useEffect(() => {
    try {
      setOpen(JSON.parse(window.localStorage.getItem("hawq:quant-paper:v2") ?? "null")?.position ?? null);
    } catch {
      setOpen(null);
    }
  }, []);
  const now = open ? livePrice({ product: "perp", symbolOrMarket: open.coin, side: "long" }) : undefined;
  const pnl = open && now ? open.quantity * (now - open.entryPrice) - (open.capital * open.feeBps) / 10_000 : undefined;
  return (
    <GlassCard className="p-5" hover={false}>
      <h2 className="font-display text-lg font-semibold">Quant paper position</h2>
      {open ? (
        <p className="mt-2 text-sm tabular-nums">
          {open.quantity > 0 ? "LONG" : "SHORT"} {open.coin} · entry ${open.entryPrice} · now {now ? `$${now}` : "—"} ·{" "}
          <span className={(pnl ?? 0) >= 0 ? "text-success" : "text-destructive"}>P&amp;L {pnl === undefined ? "—" : pnl.toFixed(2)}</span>
        </p>
      ) : (
        <p className="mt-2 text-sm text-muted-foreground">No open quant trade in this browser.</p>
      )}
      <Link to="/quant" className="mt-2 inline-block text-xs text-primary hover:underline">Open Quant</Link>
    </GlassCard>
  );
}
'''
Y = "routes/my-positions.tsx"
sub(Y, 'import { usePositions } from "../hooks/usePositions";\n', 'import { usePositions } from "../hooks/usePositions";\nimport { QuantPaperCard } from "../components/QuantPaperCard";\n')
sub(Y, '      <PositionsTable\n', '      <QuantPaperCard />\n      <PositionsTable\n')

# write only after every replacement matched
for f, s in files.items():
    (W / f).write_text(s, encoding="utf-8", newline="\n")
    print("updated", f)
