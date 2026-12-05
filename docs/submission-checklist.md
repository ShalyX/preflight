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
- [x] Phantom wallet adapter is wired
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
- [x] `pnpm exec oxlint .`
- [x] `pnpm run build`
- [x] Browser smoke test
- [x] `git diff --check`
- [x] Independent code review passed

## Evidence

- [x] Canonical create → quote → swap result recorded in `docs/problem-research.md`
- [x] Local screenshots in `artifacts/screenshots/`
- [x] Architecture visual in `artifacts/preflight-architecture.html`
- [x] Storyboard video in `artifacts/video/`
- [x] Fresh active fixture and verified swap record in `docs/devnet-demo-record.md`
- [x] Timed demo script in `docs/demo-script.md`
- [x] Judge walkthrough in `docs/judge-walkthrough.md`

## Before final upload

- [x] Create a fresh active devnet market immediately before recording.
- [x] Fund a disposable devnet wallet; do not use mainnet funds.
- [ ] Run one fresh browser wallet swap and save the explorer URL. The CLI-backed swap is verified; browser wallet approval remains the final recording step.
- [ ] Replace the storyboard video with a live interaction recording.
- [ ] Confirm the submission form, repository URL, demo URL, and video URL.
- [ ] Re-run the four validation commands from the README.
