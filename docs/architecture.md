# Preflight architecture

## One-line model

Preflight is a browser client that reads a verified PREDICT pm-AMM market from Solana devnet, explains the trade, and optionally submits one guarded wallet-signed swap.

## Runtime flow

```text
User browser
  │
  ├─ React/Vite UI
  │    ├─ market board and demo states
  │    ├─ indicative quote panel
  │    ├─ review modal and transaction feedback
  │    └─ positions preview
  │
  ├─ Solana wallet adapter
  │    └─ Phantom modal → user signature only
  │
  └─ @pm-amm/sdk
       ├─ read-only market fetch
       ├─ market account validation
       ├─ accrued-liquidity / fee-aware quote calculation
       └─ pm-AMM swap instruction
             │
             ▼
       Solana devnet
         ├─ PREDICT pm-AMM program
         └─ devnet mock mUSDC mint
```

## Component responsibilities

### `app/src/SolanaProviders.tsx`

Owns the Solana context:

- `ConnectionProvider` points to `https://api.devnet.solana.com`.
- `WalletProvider` exposes the Phantom adapter.
- `WalletModalProvider` supplies the wallet selection modal.

### `app/src/pmAmm.ts`

Owns protocol-facing logic:

- program ID and devnet mUSDC constants
- read-only and wallet-backed `PmAmmClient` creation
- market probability calculation using accrued liquidity
- market-name decoding
- exact Preflight market and collateral-mint verification
- fee-aware swap quote and minimum-output calculation

### `app/src/App.tsx`

Owns the user journey:

- market selection
- YES/NO and amount state
- clear preview-versus-RPC labels
- expiry and resolution guards
- review modal
- in-flight transaction lock
- post-confirmation market refresh and explorer link

## Safety gates

The app does not treat any fetched account as tradeable. Signing requires all of the following:

1. The selected market is the configured devnet PDA.
2. The fetched account uses the configured devnet mUSDC mint.
3. The market name matches the exact `Preflight SOL/USD ≥ $200` condition boundary.
4. The market is not resolved.
5. The market end time is still in the future.
6. A wallet is connected and exposes signing methods.
7. The amount is within the UI range.
8. No prior transaction is in flight.

The market is fetched again immediately before the swap. A successful swap triggers a second read so the probability and account metadata do not remain stale.

## Trust boundaries

- The browser never receives or stores a seed phrase or private key.
- Wallet approval is explicit; the app does not sign silently.
- Demo markets are display-only.
- Resolution is represented honestly: the current pm-AMM account is authority-resolved and no oracle feed is claimed by the UI.
- Devnet is the only target during development.

## External protocol facts

The PREDICT pm-AMM SDK and program are the core integration, not a mock. The verified disposable-wallet spike created a market, read its price, executed a bounded swap, and read back the resulting YES balance and price. See `docs/problem-research.md` for the cited findings and exact result.
