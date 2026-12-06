# Preflight 90-second demo script

## Before recording

- Start the app with `cd app && pnpm dev --host 127.0.0.1`.
- Use the current UI for the visual walkthrough.
- If a fresh active devnet fixture is available, use it for the signing segment with a disposable Burner Wallet or Phantom wallet.
- If not, keep the expired fixture visible and say that Preflight fails closed; do not fake a transaction.

## 0:00–0:12 — The problem

> Prediction markets often show a probability, but not the trade a user is actually about to make. Preflight is a decision layer that answers three questions before a wallet signs: what will I pay, what can I receive, and how does this market resolve?

Show the hero section and the three proof points.

## 0:12–0:28 — Market context

> The market board separates preview data from an RPC market. The featured account is read from the PREDICT pm-AMM on Solana devnet, while the other cards are clearly demo markets.

Show the featured market, the `RPC market` badge, close time, and RPC state.

## 0:28–0:48 — The preflight check

> I can choose YES or NO, enter an amount, and see fee-aware indicative shares and payout. The resolution rule and the resolution authority are visible beside the quote instead of hidden in a separate page.

Switch YES/NO, enter `5`, and point to:

- indicative shares
- indicative payout
- 2% protocol fee
- resolution rule
- authority-resolved account / oracle not shown

## 0:48–1:05 — Guardrails

> Before signing, Preflight refreshes the market account and verifies the exact market condition, collateral mint, expiry, and resolution state. Demo markets cannot sign. Pending transactions lock the controls.

Open the review modal. If the fixture is expired, show `Market is closed` and say:

> This is intentional safety behavior: the interface will not turn an expired smoke-test market into a fake live trade.

## 1:05–1:25 — Live transaction, when the fixture is active

With a fresh active fixture and funded disposable devnet wallet:

> The final quote is recomputed from the fetched account. The SDK swap includes the protocol fee treatment and a minimum-output bound. I sign with an isolated devnet wallet, then Preflight refreshes the account and links directly to the confirmed devnet transaction.

Show the transaction link and updated probability.

The current verified fixture and finalized swap are recorded in `docs/devnet-demo-record.md`. The browser-signing evidence reel in `artifacts/video/preflight-browser-signing-demo.mp4` shows the active market, live quote, review gate, signing transition, and confirmed Explorer link. It uses the disposable Burner Wallet on devnet only.

If no active fixture is available, skip this segment and show the recorded proof instead:

- 5 mUSDC spent
- 9.512016 YES acquired
- YES probability moved from 50.00% to 53.03%
- devnet reference market URL in the README

## 1:25–1:30 — Close

> Preflight is intentionally narrow: one market type, one protocol, one buy flow. Its value is not another market list; it is making the next signature understandable and safer.
