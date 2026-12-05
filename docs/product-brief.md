# Preflight product brief

## Direction

**Preflight** is a prediction-market decision layer for Solana. It answers three questions before a wallet signs:

1. What will I actually pay?
2. What can I receive or exit for?
3. What rule and data source decide the outcome?

## Target user

A curious crypto user who wants to trade a prediction market but does not trust a midpoint price, hidden slippage, or vague resolution language.

## Product sentence

> For prediction-market users, Preflight makes the real trade and the settlement rule clear before they sign a Solana transaction.

## MVP vertical slice

1. Open the market board.
2. Select one binary crypto-price market.
3. See live probability, liquidity, close time, and resolution source.
4. Choose YES or NO.
5. Enter an amount and see estimated shares, payout, fee treatment, and resolution rule.
6. Connect a wallet.
7. Review the exact quote and slippage bound.
8. Sign one real devnet pm-AMM swap.
9. Read back the resulting position and transaction link.

## Explicit non-goals

- No full exchange or multi-protocol router.
- No mobile app in the first submission.
- No generic AI analyst.
- No social feed.
- No real-money mainnet flow during development.
- No hand-rolled pricing when the PREDICT SDK exposes exact helpers.

## Visual direction

Primary surface: **Monitor**, with a focused **Operate** trade panel.

- Dark charcoal canvas for a serious market terminal.
- Lime for confirmed action and live state.
- Violet/cyan/orange signals for market identity, not decoration.
- Manrope for interface hierarchy; DM Mono for prices, timestamps, and technical labels.
- Thin rules, purposeful density, no fake metric cards, no glossy gradients.

## Acceptance test

A fresh user can understand the featured market in 30 seconds, change the side and amount, open the review state, and identify the exact next step. Once wallet wiring is connected, the same flow completes a devnet swap and displays the resulting position.

## Current implementation status

- Polished interactive UI shell: implemented.
- Market switching, side selection, amount calculation, wallet preview state, positions empty state, and review modal: implemented.
- PREDICT pm-AMM devnet create → quote → swap: verified separately in the canonical smoke test.
- Browser wallet adapter: connected through the Phantom wallet modal.
- Live pm-AMM market read: connected to devnet; the demo market's on-chain probability is shown when available.
- Live wallet transaction path: implemented with SDK quote recomputation, 2% fee treatment, a 1% minimum-output buffer, and transaction-link feedback; requires a connected Phantom wallet and an active funded devnet market to execute.
