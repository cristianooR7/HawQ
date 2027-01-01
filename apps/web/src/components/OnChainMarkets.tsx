import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { useAlbedoAddress } from "../lib/stellarTestnet";
import * as chain from "../lib/predictionContract";

export function OnChainMarkets() {
  const address = useAlbedoAddress();
  const [question, setQuestion] = useState("");
  const [minutes, setMinutes] = useState("60");
  const [amount, setAmount] = useState("1");
  const [busy, setBusy] = useState(false);
  const markets = useQuery({
    queryKey: ["chain-markets", address],
    queryFn: () => chain.getChainMarkets(address),
    refetchInterval: 20_000,
  });

  const run = async (action: () => Promise<string>) => {
    setBusy(true);
    try {
      const hash = await action();
      toast.success("Confirmed on Stellar testnet", {
        action: { label: "View", onClick: () => window.open(`https://stellar.expert/explorer/testnet/tx/${hash}`, "_blank") },
      });
      await markets.refetch();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Transaction cancelled");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="space-y-3 rounded-2xl border border-primary/40 bg-card/60 p-4">
      <div>
        <h2 className="font-display text-lg font-semibold">On-chain markets · Stellar testnet</h2>
        <a className="text-xs text-primary hover:underline" target="_blank" rel="noreferrer"
          href={`https://stellar.expert/explorer/testnet/contract/${chain.CONTRACT_ID}`}>
          Real Soroban contract, test XLM only. View contract
        </a>
        {!address && <p className="text-xs text-muted-foreground">Connect Albedo (top right) to bet or create.</p>}
      </div>
      <div className="flex flex-wrap gap-2">
        <Input className="min-w-56 flex-1" maxLength={150} placeholder="Yes/no question" value={question} onChange={(e) => setQuestion(e.target.value)} />
        <Input className="w-28" type="number" min="5" aria-label="Minutes until betting closes" value={minutes} onChange={(e) => setMinutes(e.target.value)} />
        <Button disabled={busy || !address || !question.trim() || !(Number(minutes) >= 1)}
          onClick={() => run(() => chain.createChainMarket(question.trim(), Number(minutes)))}>
          Create (closes in {minutes || 0} min)
        </Button>
      </div>
      <label className="flex items-center gap-2 text-xs">
        Bet amount (XLM)
        <Input className="w-28" type="number" min="0.1" step="0.1" value={amount} onChange={(e) => setAmount(e.target.value)} />
      </label>
      {markets.isLoading && <p className="text-sm text-muted-foreground">Reading the contract…</p>}
      {markets.isError && <p className="text-sm text-destructive">Could not read the contract.</p>}
      {markets.data?.length === 0 && <p className="text-sm text-muted-foreground">No on-chain markets yet. Create the first one.</p>}
      <div className="grid gap-3 md:grid-cols-2">
        {markets.data?.map((m) => {
          const open = m.status === "Open";
          const ended = Date.now() / 1000 >= m.endTime;
          const claimable = m.status === "Voided" ? m.myYes + m.myNo : m.status === "Resolved" ? (m.yesWon ? m.myYes : m.myNo) : 0;
          return (
            <article key={m.id} className="space-y-2 rounded-xl border border-border p-3 text-sm">
              <p className="font-medium">{m.question}</p>
              <p className="text-xs text-muted-foreground">
                YES pool {m.yesPool} XLM · NO pool {m.noPool} XLM · your stake {m.myYes} / {m.myNo}
              </p>
              <p className="text-xs">
                {open ? (ended ? "Closed, awaiting result" : `Closes ${new Date(m.endTime * 1000).toLocaleString()}`) : m.status === "Voided" ? "Voided, stakes refundable" : `Result: ${m.yesWon ? "YES" : "NO"}`}
              </p>
              <div className="flex flex-wrap gap-2">
                {[true, false].map((yes) =>
                  open && !ended ? (
                    <Button key={String(yes)} size="sm" disabled={busy || !address || !(Number(amount) > 0)}
                      onClick={() => run(() => chain.betOnChain(m.id, yes, Number(amount)))}>
                      Bet {yes ? "YES" : "NO"}
                    </Button>
                  ) : open && address === m.resolver ? (
                    <Button key={String(yes)} size="sm" variant="outline" disabled={busy}
                      onClick={() => run(() => chain.resolveOnChain(m.id, yes))}>
                      Resolve {yes ? "YES" : "NO"}
                    </Button>
                  ) : null,
                )}
                {claimable > 0 && (
                  <Button size="sm" disabled={busy} onClick={() => run(() => chain.claimOnChain(m.id))}>Claim</Button>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
