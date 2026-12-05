# Preflight — prediction-market clarity

Caraxes Labs submission for the Solana Perps & Prediction Markets hackathon.

Preflight is a decision layer for prediction markets: it makes the amount paid, fee treatment, estimated outcome, market close, and resolution rule visible before a wallet signs.

## The product

Prediction-market interfaces often show a probability or midpoint without making the executable trade understandable. Preflight keeps the flow narrow:

1. Read a binary crypto-price market from the PREDICT pm-AMM on Solana devnet.
2. Choose YES or NO and enter an amount.
3. See fee-aware indicative shares and payout, close time, and resolution metadata.
4. Connect a Solana wallet and review the market before signing.
5. Recompute the devnet quote from the fetched market account, apply a minimum-output bound, submit the pm-AMM swap, and link to the confirmed transaction.

The UI fails closed: demo markets never submit transactions, unverified market terms cannot sign, expired/resolved markets are blocked, and pending submissions lock the trade controls.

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
- `artifacts/` — screenshots, architecture visual, and demo storyboard video

## Run locally

Requirements: Node.js, pnpm, and a modern browser.

```bash
cd app
pnpm install
pnpm dev --host 127.0.0.1
```

Open `http://127.0.0.1:5173`.

## Validate locally

```bash
cd app
pnpm test
pnpm exec tsc --noEmit
pnpm exec oxlint .
pnpm run build
```

## Devnet integration

The frontend targets Solana devnet and the PREDICT pm-AMM program. It uses the devnet mock mUSDC mint and supports Phantom through the Solana wallet adapter.

The canonical disposable-wallet smoke test verified:

- market PDA: `HHboTRu8mdoJJLWqoB7Ztna6sUV9y2YX4fgvnYuc1jPq`
- initial YES price: 50.00%
- trade: 5 mUSDC → 9.512016 YES
- post-trade YES price: 53.03%
- reference market: `https://pm-amm-devnet.vercel.app/market/85405994107845`

That market was intentionally created with a one-hour lifetime for the protocol smoke test and has since expired. The app detects this and disables signing rather than pretending it is active. A new active fixture should be created immediately before the final live demo when faucet access is available.

No mainnet wallet, mainnet transaction, seed phrase, private key, or real funds belong in this repository. Disposable wallet files must remain outside version control.

## Submission material

- [Architecture](docs/architecture.md)
- [Fresh devnet demo record](docs/devnet-demo-record.md)
- [Timed demo script](docs/demo-script.md)
- [Judge walkthrough](docs/judge-walkthrough.md)
- [Submission checklist](docs/submission-checklist.md)
- [Visual architecture artifact](artifacts/preflight-architecture.html)
- [Screenshots and storyboard video](artifacts/README.md)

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

Current demo fixture: `GNj3RZLkFSZZdX4uxCoFHie3ScQEpqQ8yerWM1fcPVZB`, active for one hour from its creation, with the verified swap recorded in [the devnet demo record](docs/devnet-demo-record.md). Recreate it immediately before uploading if the window expires. The public RPC faucet may still refuse new SOL airdrops, so the funded disposable WSL wallet is kept outside the repository.

## Attribution

The project uses the PREDICT pm-AMM TypeScript SDK, Solana web3.js, Anchor provider primitives, and Solana wallet-adapter packages. Product code, UI, verification gates, documentation, and demo materials were created for this submission.
