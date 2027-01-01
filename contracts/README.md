# HawQ prediction market (Soroban)

A small prediction market contract for Stellar testnet. Anyone can open a yes/no market, bet XLM on either side, and the winning side shares both pools.

## How it works

- `create_market(creator, question, end_time, resolver)` opens a market. Betting closes at `end_time`.
- `bet(market_id, bettor, yes, amount)` moves XLM into the contract and records the stake.
- `resolve(market_id, yes_won)` is called by the market's resolver after `end_time`.
- `claim(market_id, bettor)` pays a winner their stake times the total pool, divided by the winning pool, rounded down.
- `void_if_unresolved(market_id)` lets anyone cancel a market if the resolver has not settled it 7 days after `end_time`. Everyone is then refunded.
- A market with no bets on the winning side is voided on resolve, and everyone is refunded.

## Honest limits

- **The resolver is a trusted party.** It is not a decentralised oracle. Whoever creates a market names its resolver (by default, themselves), and that account decides the outcome. The 7 day void is the only safeguard if the resolver disappears.
- This is a testnet demo with test XLM. It has not been audited.

## Tests

```
cd contracts
cargo test --package prediction-market
```

14 tests cover proportional payouts, single claims, closing at the end time, resolver-only settlement, voiding and refunds, and input validation.

## Build and deploy

The GitHub Action in `.github/workflows/build-contract.yml` runs the tests and builds `prediction_market.wasm`. Download it from the run's artifacts, then:

```
cd contracts/scripts
npm install
node deploy-market.mjs --wasm=path/to/prediction_market.wasm
```

The script funds a throwaway testnet key, uploads and creates the contract, calls `init`, and prints the contract ID and three transaction hashes. Use `--dry` to check that every transaction builds without sending anything.
