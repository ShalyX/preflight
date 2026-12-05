# Judge walkthrough

## What problem is Preflight solving?

Prediction-market users can see a probability without understanding the executable cost, fee treatment, payout, slippage, or resolution authority. Preflight puts those decisions in the signing path.

## Why is this a Solana product?

The core action is a real PREDICT pm-AMM trade on Solana devnet. The frontend reads a market account through the official SDK, calculates the accrued-liquidity quote, verifies the devnet collateral mint, and submits the wallet-signed swap through the same SDK.

## What should a judge verify?

1. Open the app and identify the `Devnet` network chip.
2. Confirm that the featured market is labeled `RPC market` while the other cards remain demo data.
3. Change YES/NO and amount; inspect fee-aware indicative values.
4. Read the resolution rule and authority-resolved status.
5. Connect Phantom if available.
6. Open review and confirm that demo, expired, unresolved, wrong-mint, or unverified terms cannot sign.
7. With an active fixture, sign the devnet swap and follow the explorer link.

## The strongest evidence

The canonical disposable-wallet integration test completed:

- created a PREDICT pm-AMM market on devnet
- read initial YES price at 50.00%
- bought 9.512016 YES for 5 mUSDC
- read post-trade YES price at 53.03%
- returned a public reference market URL

This evidence is recorded in `docs/problem-research.md` and the repeatable script is `scripts/pm-amm-quickstart.cjs`.

## Honest limitations

- The recorded smoke-test market had a one-hour duration and is now expired.
- The public RPC faucet can be unavailable or rate-limited.
- Resolution is authority-driven in the current pm-AMM integration; the UI does not claim an oracle feed that it does not actually read.
- The positions view is a prepared surface; a complete position indexer is outside this narrow MVP.

## Why the product is more than a mock

The demo markets are visual scaffolding, but the featured path is protocol-backed. The UI distinguishes those states, blocks unsafe signing, and uses the on-chain account as the source of truth before submission.
