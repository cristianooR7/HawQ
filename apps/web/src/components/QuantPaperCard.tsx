import { useEffect, useState } from "react";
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
