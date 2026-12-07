# Judge walkthrough

## What problem is Preflight solving?

Prediction-market users can see a probability without understanding the executable cost, fee treatment, payout, slippage, or resolution authority. Preflight puts those decisions in the signing path.

## Why is this a Solana product?

The core action is a real PREDICT pm-AMM trade on Solana devnet. The frontend reads a market account through the official SDK, calculates the accrued-liquidity quote, verifies the devnet collateral mint, and submits the wallet-signed swap through the same SDK.

## What should a judge verify?

1. Open [Preflight Markets](https://shalyx.github.io/preflight/#markets) or [run locally](../README.md#run-locally). Under **Trade on Preflight**, select **SOL/USD ≥ $200**, **BTC/USD ≥ $110,000**, or **SOL/USD ≥ $150**. Look for `RPC market` and `Active`. The separate directory and demo previews do not trade.
2. Connect a disposable devnet Phantom wallet or choose `Burner Wallet`. Open the wallet dropdown in the header for balances and to copy its **public** address. Keep the tab open: the burner is in-memory and may get a new address on reload. Never use it for real funds.
3. Get devnet SOL at [Solana Faucet](https://faucet.solana.com/) and select **Devnet**. If it declines or is rate-limited, transfer at least 0.05 **devnet** SOL from an already-funded disposable wallet. Never send mainnet SOL.
4. Click **Claim faucet** in the Preflight header to request mock collateral. If the official faucet reports a cap, the app shows the response without claiming funds arrived. For CLI testing, the same official endpoint accepts the public address (Bash, Git Bash or WSL):

   ```bash
   curl --fail-with-body https://pm-amm-devnet.vercel.app/api/faucet \
     -H 'Content-Type: application/json' \
     -d '{"wallet":"YOUR_DISPOSABLE_PUBLIC_ADDRESS"}'
   ```

   A successful response returns a devnet transaction signature. `sol: 0` means the faucet supplied mUSDC only; step 3 still applies. If the mUSDC faucet limits you, use an existing funded devnet wallet or transfer at least 5 mUSDC of mint `3WQ8hCqTNwjrh8WzE2XyoZoUrd1miPcwWfMkmFPUMEWZ` from one.
5. Select **YES**, enter **5 mUSDC**, and click **Review trade**. Read the stated threshold, full on-chain authority and market address. This market is **manually resolved**; the program does not enforce the threshold with an oracle.
6. Click **Sign on devnet** and follow the confirmed Explorer link. The estimate after refresh is a new quote, not the actual fill. Use the receipt's token balance changes to check the fill.
7. Open **My positions** with the same wallet connected. It reads actual on-chain YES and NO holdings for tracked Preflight markets, including previous fixtures. The page does not scan all Solana markets or calculate P&L.

### Replace an expired fixture

Only the app's catalogued PDAs can sign. To create a replacement, [install the app dependencies](../README.md#run-locally), then run from the repository root using a funded **disposable** devnet keypair. Set `PREFLIGHT_MARKET` to `SOL_200` (default), `BTC_110`, or `SOL_150`.

**Bash or WSL (with Linux/macOS Node):**

```bash
NODE_PATH="$PWD/app/node_modules" WALLET="$HOME/.config/solana/preflight-devnet.json" \
  DURATION_SECS=1209600 node scripts/pm-amm-quickstart.cjs
```

**Git Bash (with Windows Node):** use native Windows paths in the environment variables. Windows Node cannot resolve the Git Bash `/c/...` form of `$PWD` in `NODE_PATH`.

```bash
NODE_PATH="$(pwd -W)/app/node_modules" \
  WALLET="$(cygpath -am "$HOME/.config/solana/preflight-devnet.json")" \
  DURATION_SECS=1209600 node scripts/pm-amm-quickstart.cjs
```

Keep the keypair outside the checkout. The script prints the new market PDA, exact name, authority, close time and smoke-swap receipt. Before replacing a catalog entry, add its old PDA to `previousFixtures` in `app/src/positions.ts` so existing holdings stay visible. Then update `TRADABLE_MARKETS` in `app/src/pmAmm.ts` and rebuild. The first catalog entry is the default. Use the PDA, not the reference site's numeric market ID; a deep link alone cannot authorize trading.

## The strongest evidence

The canonical disposable-wallet integration test completed:

- created a PREDICT pm-AMM market on devnet
- read initial YES price at 50.00%
- bought 9.512016 YES for 5 mUSDC
- read post-trade YES price at 53.03%
- returned a public reference market URL

This evidence is recorded in `docs/problem-research.md` and the repeatable script is `scripts/pm-amm-quickstart.cjs`.

The browser path was also exercised against the six-hour fixture:

- connected a disposable Burner Wallet
- opened the live review gate with 5 mUSDC on YES
- submitted the pm-AMM swap from the browser
- verified the returned signature as `finalized` with `err: null`
- captured the result in `artifacts/video/preflight-browser-signing-demo.mp4`

## Honest limitations

- The recording fixture was active in the video and has since closed. The current judge markets are separate: SOL/$200 closes Dec 20, 2026 at 20:24:15 UTC; BTC/$110k and SOL/$150 close Dec 21 at 17:36:16 and 17:36:41 UTC, respectively.
- The public RPC faucet can be unavailable or rate-limited.
- Burner Wallet is included only for isolated devnet testing; it is not a production wallet and must never receive real funds.
- Resolution is authority-driven in the current pm-AMM integration; the UI does not claim an oracle feed that it does not actually read.
- My Positions is a scoped, read-only holdings view; network-wide tracking and redemption are outside this MVP.

## Why the product is more than a mock

Each supported market is protocol-backed. Preflight distinguishes previews from live trading, and it verifies the selected account again immediately before requesting a signature.
