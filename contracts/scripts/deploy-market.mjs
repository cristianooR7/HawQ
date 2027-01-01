#!/usr/bin/env node
// Deploys the HawQ prediction market contract to Stellar testnet and calls init().
//
//   node deploy-market.mjs                 # deploy with a fresh, Friendbot-funded throwaway key
//   DEPLOY_SECRET=S... node deploy-market.mjs   # deploy with your own testnet key
//   node deploy-market.mjs --dry           # build every transaction offline, send nothing
//
// Output ends with the contract ID and the three transaction hashes to paste into the README.
// Testnet only. The throwaway key is printed once so you can reuse it; it holds no real value.

import { readFileSync, existsSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import {
  Account,
  Address,
  Asset,
  BASE_FEE,
  Contract,
  Keypair,
  Networks,
  Operation,
  TransactionBuilder,
  hash,
  nativeToScVal,
  rpc,
  xdr,
} from "@stellar/stellar-sdk";

const RPC_URL = process.env.SOROBAN_RPC_URL ?? "https://soroban-testnet.stellar.org";
const FRIENDBOT = "https://friendbot.stellar.org";
const PASSPHRASE = Networks.TESTNET;
const here = dirname(fileURLToPath(import.meta.url));

const args = process.argv.slice(2);
const dry = args.includes("--dry");
const wasmArg = args.find((a) => a.startsWith("--wasm="))?.slice(7);
const wasmPath = resolve(
  wasmArg ?? resolve(here, "../target/wasm32v1-none/release/prediction_market.wasm"),
);

function fail(msg) {
  console.error(`\nError: ${msg}`);
  process.exit(1);
}

if (!existsSync(wasmPath)) {
  fail(
    `Contract file not found at ${wasmPath}\n` +
      `Download prediction_market.wasm from the "Build contract" GitHub Action artifact, ` +
      `then run: node deploy-market.mjs --wasm=path\\to\\prediction_market.wasm`,
  );
}
const wasm = readFileSync(wasmPath);
console.log(`Contract file: ${wasmPath} (${wasm.length} bytes)`);

// The market is denominated in native XLM through its Stellar Asset Contract.
const nativeToken = Asset.native().contractId(PASSPHRASE);
console.log(`Betting token (native XLM contract): ${nativeToken}`);

const keypair = process.env.DEPLOY_SECRET
  ? Keypair.fromSecret(process.env.DEPLOY_SECRET)
  : Keypair.random();
console.log(`Deployer: ${keypair.publicKey()}${process.env.DEPLOY_SECRET ? "" : " (new throwaway key)"}`);

const server = new rpc.Server(RPC_URL);

function build(source, op) {
  return new TransactionBuilder(source, { fee: BASE_FEE, networkPassphrase: PASSPHRASE })
    .addOperation(op)
    .setTimeout(120)
    .build();
}

if (dry) {
  // Offline check: every transaction builds and serialises. Nothing is sent.
  const source = new Account(keypair.publicKey(), "0");
  const wasmHash = hash(wasm);
  const salt = Buffer.alloc(32, 7);
  const upload = build(source, Operation.uploadContractWasm({ wasm }));
  const create = build(
    new Account(keypair.publicKey(), "1"),
    Operation.createCustomContract({
      address: Address.fromString(keypair.publicKey()),
      wasmHash,
      salt,
    }),
  );
  const contractId = "CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC";
  const init = build(
    new Account(keypair.publicKey(), "2"),
    new Contract(contractId).call("init", nativeToScVal(Address.fromString(nativeToken), { type: "address" })),
  );
  for (const [name, tx] of [["upload", upload], ["create", create], ["init", init]]) {
    tx.sign(keypair);
    console.log(`dry: ${name} transaction builds (${tx.toXDR().length} chars of XDR)`);
  }
  console.log("\nDry run complete. Nothing was sent.");
  process.exit(0);
}

async function fund(publicKey) {
  try {
    await server.getAccount(publicKey);
    return;
  } catch {
    // not funded yet
  }
  console.log("Funding the deployer with Friendbot...");
  const res = await fetch(`${FRIENDBOT}?addr=${encodeURIComponent(publicKey)}`);
  if (!res.ok) fail(`Friendbot said ${res.status}. Try again in a minute, or set DEPLOY_SECRET to a funded testnet key.`);
}

async function send(op, label) {
  const account = await server.getAccount(keypair.publicKey());
  const prepared = await server.prepareTransaction(build(account, op));
  prepared.sign(keypair);
  const sent = await server.sendTransaction(prepared);
  if (sent.status === "ERROR") {
    fail(`${label}: network rejected the transaction: ${JSON.stringify(sent.errorResult ?? sent)}`);
  }
  let result = await server.getTransaction(sent.hash);
  for (let i = 0; i < 40 && result.status === "NOT_FOUND"; i++) {
    await new Promise((r) => setTimeout(r, 1500));
    result = await server.getTransaction(sent.hash);
  }
  if (result.status !== "SUCCESS") fail(`${label}: transaction ${sent.hash} ended as ${result.status}`);
  console.log(`${label}: ${sent.hash}`);
  return { hash: sent.hash, result };
}

await fund(keypair.publicKey());

const wasmHash = hash(wasm);
const uploaded = await send(Operation.uploadContractWasm({ wasm }), "Upload contract code");

const created = await send(
  Operation.createCustomContract({
    address: Address.fromString(keypair.publicKey()),
    wasmHash,
    salt: Keypair.random().rawPublicKey(),
  }),
  "Create contract",
);
const contractId = Address.fromScVal(created.result.returnValue).toString();

const initialised = await send(
  new Contract(contractId).call(
    "init",
    nativeToScVal(Address.fromString(nativeToken), { type: "address" }),
  ),
  "Initialise market",
);

console.log("\n--- Paste this into the README ---");
console.log(`Contract ID: ${contractId}`);
console.log(`Explorer:    https://stellar.expert/explorer/testnet/contract/${contractId}`);
console.log(`Upload tx:   ${uploaded.hash}`);
console.log(`Create tx:   ${created.hash}`);
console.log(`Init tx:     ${initialised.hash}`);
if (!process.env.DEPLOY_SECRET) {
  console.log(`\nThrowaway deployer secret (testnet only, keep if you want to redeploy): ${keypair.secret()}`);
}
