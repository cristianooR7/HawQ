import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { getAlbedoAddress, recordOnStellar } from "../lib/stellarTestnet";
import { getPositions, logPosition, type PositionInput } from "../lib/api/hawq";

/** Server-backed demo positions; legacy hawq:positions local data is left untouched. */
export function usePositions(product?: PositionInput["product"]) {
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: ["hawq-positions"],
    queryFn: getPositions,
    refetchInterval: 30_000,
    retry: 1,
  });
  const mutation = useMutation({
    mutationFn: async (input: PositionInput) => {
      // Swaps are already on chain; every other trade is signed and recorded here.
      if (input.venue === "stellar-testnet") return logPosition(input);
      const hash = await recordOnStellar(
        `hawq:${input.product}`,
        `${input.side} $${input.sizeUsd} @${input.entryPrice ?? "-"} ${input.symbolOrMarket}`,
      );
      toast.success("Recorded on Stellar testnet", {
        action: {
          label: "View",
          onClick: () => window.open(`https://stellar.expert/explorer/testnet/tx/${hash}`, "_blank"),
        },
      });
      return logPosition({ ...input, walletAddress: getAlbedoAddress() });
    },
    onError: (error: Error) => toast.error(error.message),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["hawq-positions"] }),
  });
  return {
    ...query,
    positions: (query.data ?? []).filter(
      (position) => !product || position.product === product,
    ),
    log: mutation.mutateAsync,
    isSubmitting: mutation.isPending,
  };
}
