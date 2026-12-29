import { toast } from "sonner";
import { Check, WalletCards } from "lucide-react";
import { connectAlbedo, useAlbedoAddress } from "../lib/stellarTestnet";
import { Button } from "./ui/button";

export function ConnectWallet() {
  const address = useAlbedoAddress();
  const connect = () =>
    connectAlbedo().then(
      () => toast.success("Albedo connected (Stellar testnet)"),
      (error) => toast.error(error?.message ?? "Could not connect Albedo"),
    );

  return (
    <Button
      type="button"
      variant="outline"
      onClick={connect}
      title={address || "Connect Albedo"}
      className="h-10 shrink-0 gap-2 rounded-xl px-3 text-xs font-semibold"
    >
      {address ? <Check className="text-success" /> : <WalletCards />}
      <span>{address ? `${address.slice(0, 4)}…${address.slice(-4)}` : "Connect Albedo"}</span>
    </Button>
  );
}
