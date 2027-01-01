import { getAlbedoAddress } from "./stellarTestnet";

export const CONTRACT_ID = "CBG24W4IQAZZY6DESXVMOSQX3CGIYFQYUTSSUNKOSROGQZ2KCI4LNPZS";
const RPC_URL = "https://soroban-testnet.stellar.org";
// any funded testnet account works as the source for read-only simulation
const READ_SOURCE = "GCVYV5SUCXDU23AOOLWCCG46REA57OT2ESZWLHYICUH3YQNGSZL6WF7H";

export type ChainMarket = {
  id: number;
  question: string;
  resolver: string;
  endTime: number;
  status: string;
  yesWon: boolean;
  yesPool: number;
  noPool: number;
  myYes: number;
  myNo: number;
};

type Arg = [value: unknown, type?: string];
const xlm = (v: bigint) => Number(v) / 1e7;

async function build(source: string, method: string, args: Arg[]) {
  const sdk = await import("@stellar/stellar-sdk");
  const server = new sdk.rpc.Server(RPC_URL);
  const account = await server.getAccount(source);
  const params = args.map(([v, type]) => sdk.nativeToScVal(v, type ? ({ type } as any) : undefined));
  const tx = new sdk.TransactionBuilder(account, { fee: "1000", networkPassphrase: sdk.Networks.TESTNET })
    .addOperation(new sdk.Contract(CONTRACT_ID).call(method, ...params))
    .setTimeout(180)
    .build();
  return { sdk, server, tx };
}

async function read(method: string, args: Arg[] = []): Promise<any> {
  const { sdk, server, tx } = await build(READ_SOURCE, method, args);
  const sim = await server.simulateTransaction(tx);
  if (sdk.rpc.Api.isSimulationError(sim)) throw new Error(sim.error);
  return sdk.scValToNative(sim.result!.retval);
}

export async function getChainMarkets(address: string): Promise<ChainMarket[]> {
  const count = Number(await read("market_count"));
  const ids = Array.from({ length: Math.min(count, 12) }, (_, i) => count - 1 - i);
  return Promise.all(
    ids.map(async (id) => {
      const m = await read("get_market", [[id, "u32"]]);
      const stake = async (yes: boolean) =>
        address ? xlm(await read("get_stake", [[id, "u32"], [address, "address"], [yes]])) : 0;
      return {
        id,
        question: String(m.question),
        resolver: String(m.resolver),
        endTime: Number(m.end_time),
        status: String(m.status),
        yesWon: m.yes_won,
        yesPool: xlm(m.yes_pool),
        noPool: xlm(m.no_pool),
        myYes: await stake(true),
        myNo: await stake(false),
      };
    }),
  );
}

/** Simulates, asks Albedo to sign, submits and waits. Returns the transaction hash. */
async function invoke(method: string, args: Arg[]) {
  const address = getAlbedoAddress();
  if (!address) throw new Error("Connect Albedo first (top right)");
  const probe = await import("@stellar/stellar-sdk");
  await new probe.rpc.Server(RPC_URL).getAccount(address).catch(async () => {
    await fetch(`https://friendbot.stellar.org?addr=${address}`);
  });
  const { sdk, server, tx } = await build(address, method, args);
  const prepared = await server.prepareTransaction(tx);
  const { default: albedo } = await import("@albedo-link/intent");
  const signed = await albedo.tx({ xdr: prepared.toXDR(), network: "testnet", pubkey: address });
  const sent = await server.sendTransaction(
    sdk.TransactionBuilder.fromXDR(signed.signed_envelope_xdr, sdk.Networks.TESTNET),
  );
  if (sent.status === "ERROR") throw new Error("Stellar rejected the transaction");
  for (let i = 0; i < 30; i++) {
    await new Promise((r) => setTimeout(r, 1500));
    const result = await server.getTransaction(sent.hash);
    if (result.status === "SUCCESS") return sent.hash;
    if (result.status === "FAILED") throw new Error("Transaction failed on Stellar");
  }
  throw new Error(`Still pending: ${sent.hash}`);
}

const me = (): Arg => [getAlbedoAddress(), "address"];

export const createChainMarket = (question: string, minutes: number) =>
  invoke("create_market", [me(), [question, "string"], [BigInt(Math.floor(Date.now() / 1000) + minutes * 60), "u64"], me()]);
export const betOnChain = (id: number, yes: boolean, amount: number) =>
  invoke("bet", [[id, "u32"], me(), [yes], [BigInt(Math.round(amount * 1e7)), "i128"]]);
export const resolveOnChain = (id: number, yesWon: boolean) => invoke("resolve", [[id, "u32"], [yesWon]]);
export const claimOnChain = (id: number) => invoke("claim", [[id, "u32"], me()]);
