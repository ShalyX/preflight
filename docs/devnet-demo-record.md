# Fresh devnet demo record

Recorded: 2026-12-05T17:52:30Z

## Disposable wallet

- Public wallet: `9PFKqhegadzxv57vP2Mgbfjv5T3yd7h5xuTuTyQrBbgP`
- Balance before trade: 4.971 SOL and 1,945.05 mUSDC
- Private key: stored only in WSL outside the repository; never commit or share it

## Fresh active market

- Market PDA: `GNj3RZLkFSZZdX4uxCoFHie3ScQEpqQ8yerWM1fcPVZB`
- Market name: `Preflight SOL/USD ≥ $200 2026-12-05T17:51`
- Duration: one hour from creation
- Initial YES price: 50.00%
- Post-trade YES price: 53.03%
- Trade: 5 mUSDC → 9.511978 YES
- Reference market: https://pm-amm-devnet.vercel.app/market/1711334134032
- Swap transaction: https://explorer.solana.com/tx/4yWT1raVsYpT9uzSsjxSV3LewZTFW1QAP8XG7N4Gd7fNNxFiyZcsiuvx3zHTF9b7FGSUYeqQJSqtBx5KNTCHDnNt?cluster=devnet

## App wiring

`app/src/pmAmm.ts` now points `DEMO_MARKET_PDA` at this fresh market. The browser read was verified after the update:

- live account title is shown from the fetched PDA
- RPC state is `Active`
- live YES price is shown at 53.03%
- resolution rule is shown as `YES if SOL/USD ≥ $200 at close`
- resolution feed is honestly shown as authority-resolved; no oracle is claimed

This fixture is the one to use for the live browser recording. Recreate it again if the one-hour window expires before the final upload.
