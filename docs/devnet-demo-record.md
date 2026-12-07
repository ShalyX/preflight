# Fresh devnet demo record

Recorded: 2026-12-06T14:29:32Z

## Disposable browser wallet

- Public wallet: `hP88XCL3Aj9KPUrpMRhCxvZfXzPcxmFB6CnHQJ63xaX`
- Funding: 0.2 SOL and 20 mUSDC transferred from the disposable WSL smoke-test wallet
- Wallet adapter: Burner Wallet, devnet only
- Private key: held only by the browser adapter/runtime and disposable WSL setup; never committed or shared

## Fresh active market

- Market PDA: `3dRb5wd4ifJns12N5TAWQJnb9dGa6F8SftmfZqPDc962`
- Market name: `Preflight SOL/USD ≥ $200 2026-12-06T14:05`
- Duration: six hours from creation
- Initial YES price: 50.00%
- CLI smoke trade: 5 mUSDC → 9.512116 YES; YES moved to 53.03%
- Reference market: https://pm-amm-devnet.vercel.app/market/5589183606986
- CLI smoke transaction: https://explorer.solana.com/tx/417Gii3do5nXXLibsTsx2HGcQy5FFWPMjQenEL2JbvusogJPNZhtkNboLjXFxTdQQmEtwUmVZ7YCgpEvBwVsx5k6?cluster=devnet

## Browser-signed trade

- Amount: 5 mUSDC on YES
- Review quote: approximately 8.55 YES before signing. The later 8.17 YES display is an indicative quote after refresh, not this trade's fill.
- Actual fill: 8.548417 YES for 5 mUSDC, verified from this wallet's pre/post token balances on the exact swap transaction.
- Transaction: https://explorer.solana.com/tx/5UJhLvfqVYHRQiYUHf1BViNNCATAEyxk8h1YRXr8ifpZrBUUsXyGGhVKNRtAQFPnKc2BeQ1cRz2zf4ozNnk2cjP2?cluster=devnet
- RPC verification: `finalized`, `err: null`, slot `530132842`
- Evidence reel: `artifacts/video/preflight-browser-signing-demo.mp4`
- Narrated demo: [approved public release](https://github.com/ShalyX/preflight/releases/tag/hackathon-demo)
- Evidence screenshots: `artifacts/screenshots/browser-review-active.png` and `artifacts/screenshots/browser-trade-confirmed.png`

## App wiring

At recording time the app targeted this six-hour market. It has since closed; the receipt is historical and is not the current judge fixture. The recorded browser flow verified:

- live account title is shown from the fetched PDA
- RPC state is `Active`
- live YES price is read from the pm-AMM account
- resolution rule is shown as `YES if SOL/USD ≥ $200 at close`
- resolution feed is honestly shown as authority-resolved; no oracle is claimed
- the review modal refreshes and verifies the market before signing
- the confirmed state links directly to Solana Explorer

The fixture is intentionally disposable devnet state. Do not use the burner wallet or any associated keys with mainnet or real funds.

## Current judge fixture

- Market PDA: `GRe16PTzXSzFU8nWX3k1CJgR59H6frjTwwrTsBqk7tM7`
- Closes: `2026-12-20T20:24:15.000Z`
- On-chain resolution authority: `9PFKqhegadzxv57vP2Mgbfjv5T3yd7h5xuTuTyQrBbgP`
- [Reference market](https://pm-amm-devnet.vercel.app/market/80268726683731) · [Fixture smoke swap](https://explorer.solana.com/tx/2qTuQomhpXojCRy7EoYnKF3PmzppLCQdQYNangFx1rM5yiMBApp3QW4oz9yAekk4Yrb6KGkNLFVWw6zii7zjNeBA?cluster=devnet)

### Hosted build smoke test (not pilot traction)

- [Hosted app](https://shalyx.github.io/preflight/), source build `cc0a34c`.
- Fresh disposable Burner Wallet: `HePRT4aRbjtpk1sS1d2Xfzf9jkrgsgwJ1G2MkpU91X84`.
- Reviewed minimum: **8.908023 YES**. Preflight displayed **5.000000 mUSDC spent · 8.998005 YES received** from the matching receipt.
- [Solana Explorer receipt](https://explorer.solana.com/tx/2UbRD4zo9Ei98bhF2RYy9qeCpv8DureVYimN32b9yoQzedUMSA6VHttbiZqdWjLmoru95s7LpK1rumN6txmZTat6?cluster=devnet): finalized, no error, slot `530269806`. RPC verified the matching signer, market, pm-AMM swap and token deltas.
- Internal devnet QA only. No real funds and no independent tester counted.

## Multi-market browser QA

The same disposable devnet Burner Wallet placed these orders from two different market reviews in a local Preflight production build. Both transactions finalized with no error. The app's displayed actual fills matched the signer's token balance deltas on the exact market receipts.

- **BTC/USD ≥ $110,000:** 5 mUSDC → **8.998830 YES**, [finalized receipt](https://explorer.solana.com/tx/2cDLr6aXipu8iRfxJ9eSJpzYAttFzEYZHMkp6LSpYuytstfX1aS8y4mGKbHHn7sPJKPZhz8ckY882NkEsK5BLeYv?cluster=devnet), slot `530551766`.
- **SOL/USD ≥ $150:** 5 mUSDC → **10.086415 NO**, [finalized receipt](https://explorer.solana.com/tx/1BhP1u53DhejZwyM9tSzoGhD9RL1W1BnKUPLuAwCdi2uhwYVizCWa9YSyShKZJjfgez6HCUC7HUxHPW3Ngxmmkc?cluster=devnet), slot `530552195`.

This is internal QA, not independent tester activity or a mainnet trade.