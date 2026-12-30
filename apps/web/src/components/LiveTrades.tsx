import { useEffect, useRef, useState } from "react";
import { GlassCard } from "./GlassCard";
import { usePositions } from "../hooks/usePositions";
import { readClosed, useLivePrice } from "../hooks/useLivePrice";
import type { Position } from "../lib/api/hawq";

const usd = (n: number) => `$${n.toLocaleString(undefined, { maximumFractionDigits: 6 })}`;
const signed = (n: number) => `${n >= 0 ? "+" : "-"}$${Math.abs(n).toFixed(4)}`;

function TradeCard({ p, now, onClose }: { p: Position; now?: number; onClose: (exit: number) => void }) {
  const dir = p.side === "short" || p.side === "sell" ? -1 : 1;
  const pnl = now && p.entryPrice ? dir * p.sizeUsd * (now / p.entryPrice - 1) : undefined;
  const latest = useRef(pnl);
  latest.current = pnl;
  const [history, setHistory] = useState<number[]>([]);
  useEffect(() => {
    const timer = setInterval(() => {
      const value = latest.current;
      if (value !== undefined) setHistory((h) => [...h.slice(-119), value]);
    }, 1_000);
    return () => clearInterval(timer);
  }, []);
  const up = (pnl ?? 0) >= 0;
  const tone = up ? "text-success" : "text-destructive";
  const min = Math.min(0, ...history);
  const range = Math.max(0, ...history) - min || 1;
  const y = (v: number) => 38 - ((v - min) / range) * 36;
  const stats = [
    ["Size", usd(p.sizeUsd)],
    ["Value now", pnl === undefined ? "—" : `$${(p.sizeUsd + pnl).toFixed(2)}`],
    ["Entry", p.entryPrice ? usd(p.entryPrice) : "—"],
    ["Price now", now ? usd(now) : "—"],
  ];
  return (
    <GlassCard hover={false} className="space-y-3 p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-semibold">
          {p.symbolOrMarket} <span className="uppercase text-muted-foreground">{p.side} · {p.product}</span>
        </p>
        <span className="animate-pulse text-[10px] font-semibold text-success">● LIVE</span>
      </div>
      <div>
        <p className="text-[10px] text-muted-foreground">Unrealized P&amp;L</p>
        <p className={`text-2xl font-bold tabular-nums ${tone}`}>
          {pnl === undefined ? "Waiting for price…" : `${up ? "▲" : "▼"} ${signed(pnl)} (${((pnl / p.sizeUsd) * 100).toFixed(3)}%)`}
        </p>
      </div>
      <svg viewBox="0 0 100 40" preserveAspectRatio="none" className={`h-14 w-full ${tone}`} aria-hidden="true">
        <line x1="0" x2="100" y1={y(0)} y2={y(0)} stroke="currentColor" strokeOpacity="0.25" strokeDasharray="2" vectorEffect="non-scaling-stroke" />
        <polyline fill="none" stroke="currentColor" strokeWidth="2" vectorEffect="non-scaling-stroke"
          points={history.map((v, i) => `${(i / Math.max(history.length - 1, 1)) * 100},${y(v)}`).join(" ")} />
      </svg>
      <div className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
        {stats.map(([label, value]) => (
          <div key={label}>
            <p className="text-muted-foreground">{label}</p>
            <p className="font-semibold tabular-nums">{value}</p>
          </div>
        ))}
      </div>
      <button type="button" disabled={!now} onClick={() => now && onClose(now)}
        className="w-full rounded-lg bg-secondary py-2 text-sm font-semibold disabled:opacity-50">
        Close trade
      </button>
    </GlassCard>
  );
}

export function LiveTrades({ product, symbol }: { product?: "spot" | "perp"; symbol?: string }) {
  const { positions } = usePositions(product);
  const livePrice = useLivePrice();
  const [closed, setClosed] = useState<Record<string, number>>({});
  useEffect(() => setClosed(readClosed()), []);
  const open = positions.filter(
    (p) => p.product !== "prediction" && p.status === "open" && !closed[String(p.id)] && (!symbol || p.symbolOrMarket === symbol),
  );
  const close = (id: Position["id"], exit: number) => {
    const next = { ...readClosed(), [String(id)]: exit };
    try {
      window.localStorage.setItem("hawq:closed", JSON.stringify(next));
    } catch {
      // storage blocked: the close lasts until reload
    }
    setClosed(next);
  };
  if (!open.length) return null;
  return (
    <section className="space-y-3">
      <h2 className="font-display text-lg font-semibold">Live trades ({open.length})</h2>
      <div className="grid gap-3 lg:grid-cols-2">
        {open.map((p) => (
          <TradeCard key={p.id} p={p} now={livePrice(p)} onClose={(exit) => close(p.id, exit)} />
        ))}
      </div>
    </section>
  );
}
