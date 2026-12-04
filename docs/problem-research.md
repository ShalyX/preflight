# Problem research

## Research focus

We are looking for one repeated user pain in prediction markets or perpetuals that can become a narrow, working Solana product. The sources below are user reports and product/design research, so they are signals rather than proof of market-wide prevalence.

## User and product signals

### 1. Displayed value can differ from executable exit value

A Solana user reported seeing a prediction-market position valued at $47.55 while the available cash-out offer was $22.19, and complained that a midpoint display hid the actual executable price and that the interface offered no limit order.[5]

**Possible pain:** users cannot tell what they can actually buy or sell before signing.

### 2. Position history and portfolio visibility are weak

A prediction-market user asked for a clearer view of how much they paid for shares when selling and a usable way to see all ongoing markets in the portfolio.[7]

**Possible pain:** users cannot quickly understand their exposure, cost basis, or current exit options.

### 3. New users struggle to identify where their edge comes from

A prediction-market user described uncertainty around signal quality, entry price, sizing, and market selection after using prediction markets for months.[6]

**Possible pain:** the product gives users a trade button without enough decision support.

### 4. Perpetual-futures interfaces often hide risk until too late

A trading-terminal usability study focused on showing liquidation price before confirmation, separating collateral from position size, keeping prices consistent, and placing fees beside the order.[8]

**Possible pain:** traders cannot understand the consequence of a trade before they approve it.

## Candidate wedges

### A. Preflight — know the trade before signing

For prediction-market users, show:

- executable buy and sell quotes, not only midpoint value
- price impact and available liquidity
- estimated payout and fees
- market close time and resolution source
- current position, cost basis, and exit value
- a clear transaction result after signing

**Core flow:** connect wallet → choose a market → inspect real quote and risk → buy YES or NO → see confirmed position and transaction.

### B. MarketLens — find markets worth trading

Rank markets by liquidity, spread, freshness, resolution quality, and activity. Let a user move from discovery to one trade.

**Risk:** discovery alone may feel like an analytics dashboard rather than a product with a strong on-chain action.

### C. Resolve — make settlement understandable

Show market rules, evidence, resolution status, dispute state, and claimable funds in one place.

**Risk:** resolution/oracle integration may be too large for a solo first build.

## Current recommendation

Start with **Preflight**, focused on prediction markets rather than a full perpetuals terminal. It addresses several observed frustrations with one narrow action: helping a user understand the real trade before signing.

The working product sentence is:

> For prediction-market users, Preflight shows the real cost, exit value, risk, and resolution rules before they sign a Solana trade.

The PREDICT pm-AMM should be evaluated as the core protocol integration because the event includes a sponsor bounty for products that use it as a central part of the product.[1]

## MVP boundary

- One Solana network: devnet while building
- One wallet flow
- One prediction-market protocol
- One market type
- One buy action and one position view
- Real quote/transaction data in the judged flow
- No mobile app, social feed, AI analyst, or multi-protocol router in v1

## Acceptance test

A fresh user can connect a wallet, choose a market, answer "What will I pay?", "What can I receive or sell for?", and "How will this resolve?", then complete the core transaction and see the resulting position.

## Next verification step

Before coding the product, verify the PREDICT pm-AMM documentation, devnet access, SDK/API path, transaction flow, and whether a market can be created or traded within the remaining hackathon time.

## Sources

[1] https://hackathons.solana.com/hackathons/perps-and-prediction-markets
[5] https://www.reddit.com/r/solana/comments/1r5fwmz/dont_use_phantoms_prediction_market_youre_getting/
[6] https://www.reddit.com/r/PredictionMarkets/comments/1v2ydqx/im_frustrated_ive_tried_prediction_markets_for/
[7] https://stacker.news/items/968067
[8] https://vendry.io/case-study/how-we-designed-corvane-a-crypto-trading-terminal-for-perpetual-futures-200070

