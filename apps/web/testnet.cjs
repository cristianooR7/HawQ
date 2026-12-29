const fs = require("fs");
const edit = (file, pairs, required) => {
  let s = fs.readFileSync(file, "utf8").replace(/\r\n/g, "\n");
  for (const [a, b] of pairs) {
    if (!s.includes(a)) {
      if (required) throw new Error("Not found in " + file + ": " + a);
      console.log("skipped in", file, ":", a);
      continue;
    }
    s = s.split(a).join(b);
  }
  fs.writeFileSync(file, s);
  console.log("updated", file);
};
edit("src/hooks/usePositions.ts", [
  ['import { getPositions,', 'import { toast } from "sonner";\nimport { getAlbedoAddress, recordOnStellar } from "../lib/stellarTestnet";\nimport { getPositions,'],
  ['mutationFn: logPosition,', `mutationFn: async (input: PositionInput) => {
      // Swaps are already on chain; every other trade is signed and recorded here.
      if (input.venue === "stellar-testnet") return logPosition(input);
      const hash = await recordOnStellar(
        \`hawq:\${input.product}\`,
        \`\${input.side} $\${input.sizeUsd} @\${input.entryPrice ?? "-"} \${input.symbolOrMarket}\`,
      );
      toast.success("Recorded on Stellar testnet", {
        action: {
          label: "View",
          onClick: () => window.open(\`https://stellar.expert/explorer/testnet/tx/\${hash}\`, "_blank"),
        },
      });
      return logPosition({ ...input, walletAddress: getAlbedoAddress() });
    },
    onError: (error: Error) => toast.error(error.message),`],
], true);
edit("src/components/StellarSwap.tsx", [
  ['import { usePositions } from "../hooks/usePositions";', 'import { usePositions } from "../hooks/usePositions";\nimport { connectAlbedo, useAlbedoAddress } from "../lib/stellarTestnet";'],
  ['const [address, setAddress] = useState("");', 'const address = useAlbedoAddress();'],
  [`const { default: albedo } = await import("@albedo-link/intent");
      const { pubkey } = await albedo.publicKey({});
      setAddress(pubkey);`, 'await connectAlbedo();'],
], true);
edit("src/components/DemoNotice.tsx", [
  ["simulated orders only. No deposit or wallet required.", "orders are signed in Albedo on Stellar testnet. Test funds only."],
]);
edit("src/routes/spot.tsx", [
  ["demo swaps", "testnet orders"], ["demo swap", "testnet order"], ["Demo swap", "Testnet order"],
  ["Simulated at your $${price.toLocaleString()} price. No funds moved.", "Recorded at your $${price.toLocaleString()} price. Test funds only."],
  ["Simulated only. HawQ does not execute a live spot swap.", "Signed in Albedo and recorded on Stellar testnet. No asset swap."],
  ["Demo only — no live swap or funds moved", "Stellar testnet: order record only"],
  ["other pairs are demo-only.", "other pairs record orders on Stellar testnet."],
]);
edit("src/routes/perps.tsx", [
  ["demo-only positions", "Stellar testnet positions"], ['venue: "paper"', 'venue: "stellar-record"'],
  ["paper position", "testnet position"],
  ["Simulated at your $${price.toLocaleString()} entry price. No order was sent.", "Recorded at your $${price.toLocaleString()} entry price."],
  ["PAPER TRADING", "STELLAR TESTNET"], ["Paper trade using your entry price.", "Record a position on Stellar testnet."],
  ["Place paper ${side}", "Place testnet ${side}"], ["No wallet required: no order is sent", "Signed in Albedo. Position record only."],
]);
edit("src/routes/markets.tsx", [
  ["demo positions", "testnet positions"], ["demo position", "testnet position"],
  ["simulated, not a real trade.", "recorded on Stellar testnet."], ["Simulated stake", "Testnet stake"],
  ["This is a simulated demo forecast. HawQ records a paper position", "This forecast is recorded on Stellar testnet. HawQ saves a position"],
  ["it does not place a real order, transfer funds, or request a wallet signature.", "no funds move. Albedo asks you to sign it."],
  ["Recording demo bet…", "Waiting for Albedo…"], ["Confirm demo ", "Confirm testnet "],
]);
edit("src/routes/my-positions.tsx", [["demo ", "testnet "]]);
