import type { TradeQuote } from './tradeReview'

type Resolution = { rule: string; source: string; authority: string; market: string }

export function ReviewTerms({ side, headline, quote, close, resolution }: {
  side: 'yes' | 'no'; headline: number; quote: TradeQuote; close?: string; resolution?: Resolution
}) {
  const outcome = side.toUpperCase()
  const shares = (quote.output / 1e6).toFixed(4)
  const effective = (100 * quote.amountInMicro / quote.output).toFixed(2)
  return (
    <>
      <div className="review-ticket">
        <div className="review-ticket-head"><strong>Buy {outcome}</strong><span>{quote.amountInMicro / 1e6} mUSDC</span></div>
        <dl className="review-quote">
          <div><dt>Estimated shares</dt><dd>{shares}</dd></div>
          <div className="review-minimum"><dt>Minimum if filled</dt><dd>{(quote.minOutputMicro / 1e6).toFixed(6)}</dd></div>
        </dl>
        <p className="review-effective">Estimated price: <strong>{effective}¢</strong> per share</p>
      </div>
      <details className="review-details">
        <summary><span>Trade details</span>{resolution && <span className="review-mode">Manual resolution</span>}</summary>
        <dl className="review-ledger">
          <div><dt>{outcome} headline price</dt><dd>{headline.toFixed(2)}¢</dd></div>
          <div><dt>Payout if {outcome} resolves</dt><dd>~{shares} mUSDC</dd></div>
          <div><dt>Protocol fee</dt><dd>2% included</dd></div>
          {close && <div><dt>Closes</dt><dd>{close}</dd></div>}
        </dl>
        {resolution && <div className="review-resolution">
          <h3>How it resolves</h3>
          <p>{resolution.rule}</p>
          <p>The authority resolves the market manually; no oracle enforces the rule.</p>
          <div className="review-links">
            <a href={resolution.source} target="_blank" rel="noreferrer">Source ↗</a>
            <a href={`https://explorer.solana.com/address/${resolution.authority}?cluster=devnet`} target="_blank" rel="noreferrer">Authority ↗</a>
            <a href={`https://explorer.solana.com/address/${resolution.market}?cluster=devnet`} target="_blank" rel="noreferrer">Market account ↗</a>
          </div>
        </div>}
      </details>
    </>
  )
}
