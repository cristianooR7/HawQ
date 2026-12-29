import { useState } from "react";
import { GlassCard } from "@/components/GlassCard";
import { useChainNetworkStats } from "@/hooks/useDefiData";

const HORIZON = "https://horizon.stellar.org";

type Balance = { asset_type: string; asset_code?: string; asset_issuer?: string; balance?: string };

export function StellarPanel() {
  const network = useChainNetworkStats();
  const row = network.data?.find((r) => r.chain === "stellar");
  const num = (key: string) => {
    const v = row?.metrics[key];
    return typeof v === "number" ? v : null;
  };
  const [address, setAddress] = useState("");
  const [balances, setBalances] = useState<Balance[] | null>(null);
  const [message, setMessage] = useState("");

  async function lookup() {
    const id = address.trim();
    setBalances(null);
    if (!/^G[A-Z2-7]{55}$/.test(id)) {
      setMessage("Enter a Stellar public address: 56 characters starting with G.");
      return;
    }
    setMessage("Looking up...");
    try {
      const res = await fetch(`${HORIZON}/accounts/${id}`);
      if (res.status === 404) return setMessage("No account with this address on Stellar mainnet.");
      if (!res.ok) throw new Error();
      setBalances(((await res.json()) as { balances: Balance[] }).balances);
      setMessage("");
    } catch {
      setMessage("Horizon could not be reached. Try again.");
    }
  }

  const capacity = num("ledgerCapacityUsage");
  const fee = num("medianFeeChargedXlm");
  const stats = [
    ["Latest ledger", row?.blockHeight?.toLocaleString()],
    ["Transactions in ledger", num("transactionsInLatestLedger")?.toLocaleString()],
    ["Median fee", fee === null ? undefined : `${fee.toFixed(7)} XLM`],
    ["Capacity used", capacity === null ? undefined : `${Math.round(capacity * 100)}%`],
  ];

  return (
    <GlassCard className="p-5" hover={false}>
      <h2 className="font-display text-lg font-semibold">Stellar network</h2>
      <p className="mb-4 text-xs text-muted-foreground">Mainnet data from Stellar&apos;s Horizon API.</p>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map(([label, value]) => (
          <div key={label} className="rounded-xl bg-secondary/30 p-4">
            <p className="text-xs text-muted-foreground">{label}</p>
            <p className="mt-1 text-lg font-semibold">{value ?? "n/a"}</p>
          </div>
        ))}
      </div>

      <h3 className="mb-2 mt-5 text-sm font-semibold">Check a Stellar account</h3>
      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && lookup()}
          placeholder="G..."
          aria-label="Stellar address"
          className="min-w-0 flex-1 rounded-lg border border-border bg-transparent px-3 py-2 text-sm"
        />
        <button onClick={lookup} className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">
          Look up
        </button>
      </div>
      {message && <p className="mt-2 text-sm text-muted-foreground">{message}</p>}
      {balances && (
        <ul className="mt-3 space-y-1 text-sm">
          {balances.map((b, i) => (
            <li key={i} className="flex justify-between gap-3 rounded-lg bg-secondary/30 px-3 py-2">
              <span className="min-w-0 truncate">
                {b.asset_type === "native" ? "XLM" : (b.asset_code ?? "Liquidity pool share")}
                {b.asset_issuer && <span className="text-xs text-muted-foreground"> {b.asset_issuer.slice(0, 6)}...{b.asset_issuer.slice(-6)}</span>}
              </span>
              <span className="font-semibold">{b.balance}</span>
            </li>
          ))}
        </ul>
      )}
    </GlassCard>
  );
}
