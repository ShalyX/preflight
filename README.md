# Preflight — prediction-market clarity

Caraxes Labs submission for the Solana Perps & Prediction Markets hackathon.

[Try Preflight live on devnet](https://shalyx.github.io/preflight/) · [Watch the approved demo](https://github.com/ShalyX/preflight/releases/tag/hackathon-demo)

Preflight is a decision layer for prediction markets: it makes the amount paid, fee treatment, estimated outcome, market close, and resolution rule visible before a wallet signs.

## The product

Prediction-market interfaces often show a probability or midpoint without making the executable trade understandable. Preflight keeps the flow narrow:

1. Read a binary crypto-price market from the PREDICT pm-AMM on Solana devnet.
2. Choose YES or NO and enter an amount.
3. See fee-aware indicative shares and payout, close time, and resolution metadata.
4. Connect a Solana wallet and review the market before signing.
5. Recompute the devnet quote from the fetched market account, apply a minimum-output bound, submit the pm-AMM swap, and link to the confirmed transaction.

The UI fails closed: preview markets cannot submit transactions, nonmatching market names or collateral cannot sign, expired/resolved markets are blocked, and pending submissions lock the trade controls. The market name states the threshold; the displayed on-chain authority resolves the outcome manually. The program does not enforce the SOL/USD rule using an oracle.

## Repository layout

- `app/` — React + TypeScript + Vite frontend
- `app/src/pmAmm.ts` — Solana devnet constants, read-only/client wiring, market verification, probability and quote helpers
- `app/src/pmAmm.test.ts` — focused market-verification tests
- `scripts/pm-amm-readonly.cjs` — read-only devnet inspection
- `scripts/pm-amm-quickstart.cjs` — disposable devnet create → quote → swap smoke test
- `docs/problem-research.md` — cited problem research and technical spike
- `docs/product-brief.md` — product direction and MVP boundary
- `docs/architecture.md` — implementation architecture
- `docs/demo-script.md` — timed demo script
- `docs/judge-walkthrough.md` — judge-facing narrative
- `docs/submission-checklist.md` — final submission checklist
- `artifacts/` — screenshots, architecture visual, and browser-signing evidence reel

## Run locally

Requirements: Node.js 24, pnpm 10, and a modern browser.

```bash
cd app
pnpm install --frozen-lockfile
pnpm dev --host 127.0.0.1
```

Open `http://127.0.0.1:5173`.

Use the [fresh-wallet walkthrough](docs/judge-walkthrough.md) to fund a disposable devnet wallet and trade. Open `/?market=<DEVNET_MARKET_PDA>` to select a replacement fixture without editing the source; use the market account address, not its numeric ID. Only a matching PREDICT pm-AMM market with the devnet collateral can sign.

## Validate locally

```bash
cd app
pnpm test
pnpm exec tsc --noEmit
pnpm exec oxlint src vite.config.ts
pnpm run build
```

## Devnet integration

The frontend targets Solana devnet and the PREDICT pm-AMM program. It uses the devnet mock mUSDC mint and supports Phantom plus the isolated Burner Wallet adapter for disposable devnet testing.

The canonical disposable-wallet smoke test verified:

- market PDA: `HHboTRu8mdoJJLWqoB7Ztna6sUV9y2YX4fgvnYuc1jPq`
- initial YES price: 50.00%
- trade: 5 mUSDC → 9.512016 YES
- post-trade YES price: 53.03%
- reference market: `https://pm-amm-devnet.vercel.app/market/85405994107845`

That market was intentionally created with a one-hour lifetime for the protocol smoke test and has since expired. The app detects this and disables signing rather than pretending it is active. The recording fixture now uses a six-hour lifetime so setup, QA, and retakes do not race the clock.

No mainnet wallet, mainnet transaction, seed phrase, private key, or real funds belong in this repository. Disposable wallet files must remain outside version control.

## Submission material

- [Architecture](docs/architecture.md)
- [Approved narrated demo](https://github.com/ShalyX/preflight/releases/tag/hackathon-demo) and [verified browser trade](docs/devnet-demo-record.md)
- [Timed demo script](docs/demo-script.md)
- [Judge walkthrough](docs/judge-walkthrough.md)
- [Submission checklist](docs/submission-checklist.md)
- [Visual architecture artifact](artifacts/preflight-architecture.html)
- [Screenshots and browser-signing evidence reel](artifacts/README.md)

## Current status

Implemented and verified:

- polished responsive market interface
- live devnet pm-AMM market read
- Phantom wallet modal and adapter wiring
- fee-aware indicative quote display
- guarded devnet swap path
- exact market-name and collateral-mint verification
- expiry/resolution and pending-transaction guards
- transaction-link feedback
- focused market-verification tests

Current judge fixture: [`GRe16PTzXSzFU8nWX3k1CJgR59H6frjTwwrTsBqk7tM7`](https://pm-amm-devnet.vercel.app/market/80268726683731), scheduled to close **December 20, 2026, 20:24:15 UTC**. The narrated video shows an earlier fixture; its finalized browser receipt remains independently verifiable after expiry.

## Attribution

The project uses the PREDICT pm-AMM TypeScript SDK, Solana web3.js, Anchor provider primitives, and Solana wallet-adapter packages. Product code, UI, verification gates, documentation, and demo materials were created for this submission.
