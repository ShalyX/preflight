# Submission checklist

## Product

- [x] One narrow product direction: Preflight
- [x] One clear user problem: trade and resolution clarity before signing
- [x] One focused flow: binary crypto-price market → quote → review → devnet swap
- [x] Demo data clearly distinguished from RPC state
- [x] Expired and unverified markets fail closed

## Technical

- [x] PREDICT pm-AMM SDK is central to the featured flow
- [x] Solana devnet configuration is explicit
- [x] Phantom and disposable Burner Wallet adapters are wired
- [x] Collateral mint is checked
- [x] Market condition boundary is checked
- [x] Expiry/resolution checks are enforced
- [x] Minimum-output bound is submitted
- [x] Transaction link is shown after confirmation
- [x] Post-trade account refresh is implemented
- [x] No private keys or seed phrases are committed

## Quality gates

- [x] `pnpm test`
- [x] `pnpm exec tsc --noEmit`
- [x] `pnpm exec oxlint src vite.config.ts`
- [x] `pnpm run build`
- [x] Browser smoke test
- [x] `git diff --check`
- [x] Independent code review passed

## Evidence

- [x] Canonical create → quote → swap result recorded in `docs/problem-research.md`
- [x] Local screenshots in `artifacts/screenshots/`
- [x] Architecture visual in `artifacts/preflight-architecture.html`
- [x] Browser-signing evidence reel in `artifacts/video/`
- [x] [Approved narrated demo](https://github.com/ShalyX/preflight/releases/tag/hackathon-demo) verified as a public download
- [x] Fresh active fixture and verified swap record in `docs/devnet-demo-record.md`
- [x] Timed demo script in `docs/demo-script.md`
- [x] Judge walkthrough in `docs/judge-walkthrough.md`

## Before final upload

- [x] Create a fresh active devnet market immediately before recording.
- [x] Fund a disposable devnet wallet; do not use mainnet funds.
- [x] Run one fresh browser wallet swap and save the finalized explorer URL.
- [x] Capture the browser review → signing → confirmation evidence reel.
- [x] Re-run the four validation commands from the README.
- [ ] Sign in to the official submission form, submit the public repo and approved demo, then verify and save the entry URL.
