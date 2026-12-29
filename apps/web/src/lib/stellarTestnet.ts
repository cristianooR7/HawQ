import { useSyncExternalStore } from "react";

const KEY = "hawq:albedo";
const HORIZON = "https://horizon-testnet.stellar.org";
const listeners = new Set<() => void>();
let current = "";

export function getAlbedoAddress() {
  if (!current && typeof window !== "undefined") current = localStorage.getItem(KEY) ?? "";
  return current;
}

export function useAlbedoAddress() {
  return useSyncExternalStore(
    (notify) => {
      listeners.add(notify);
      return () => listeners.delete(notify);
    },
    getAlbedoAddress,
    () => "",
  );
}

export async function connectAlbedo() {
  const { default: albedo } = await import("@albedo-link/intent");
  const { pubkey } = await albedo.publicKey({});
  current = pubkey;
  localStorage.setItem(KEY, pubkey);
  listeners.forEach((notify) => notify());
  return pubkey;
}

/** Writes an order to Stellar testnet as a manageData operation signed in Albedo. */
export async function recordOnStellar(name: string, value: string) {
  const address = getAlbedoAddress();
  if (!address) throw new Error("Connect Albedo first (top right)");
  const { default: albedo } = await import("@albedo-link/intent");
  const { BASE_FEE, Horizon, Networks, Operation, TransactionBuilder } =
    await import("@stellar/stellar-sdk");
  const server = new Horizon.Server(HORIZON);
  const account = await server.loadAccount(address).catch(async () => {
    await fetch(`https://friendbot.stellar.org?addr=${address}`);
    return server.loadAccount(address);
  });
  const tx = new TransactionBuilder(account, {
    fee: String(Number(BASE_FEE) * 10),
    networkPassphrase: Networks.TESTNET,
  })
    .addOperation(Operation.manageData({ name, value: value.slice(0, 64) }))
    .setTimeout(180)
    .build();
  const signed = await albedo.tx({ xdr: tx.toXDR(), network: "testnet", pubkey: address });
  const result = await server.submitTransaction(
    TransactionBuilder.fromXDR(signed.signed_envelope_xdr, Networks.TESTNET),
  );
  return result.hash;
}
