import { useMemo, useState } from 'react'
import './App.css'

type Market = {
  id: string
  eyebrow: string
  title: string
  subtitle: string
  closes: string
  probability: number
  liquidity: string
  volume: string
  resolution: string
  resolutionRule: string
  accent: string
}

const markets: Market[] = [
  { id: 'sol-200', eyebrow: 'SOL / USD · 1H', title: 'Will SOL close above $200?', subtitle: 'Settles from the designated Solana price feed at market close.', closes: '48m 12s', probability: 63, liquidity: '$12.4k', volume: '$84.2k', resolution: 'Solana price feed', resolutionRule: 'YES if SOL/USD ≥ $200 at close', accent: 'violet' },
  { id: 'btc-110', eyebrow: 'BTC / USD · 4H', title: 'Will BTC hold above $110k?', subtitle: 'A clean binary market with a four-hour resolution window.', closes: '2h 06m', probability: 58, liquidity: '$31.8k', volume: '$191.6k', resolution: 'Pyth price feed', resolutionRule: 'YES if BTC/USD ≥ $110,000 at close', accent: 'blue' },
  { id: 'sol-fees', eyebrow: 'SOLANA · 24H', title: 'Will Solana fees stay below $0.01?', subtitle: 'The network-cost thesis, made tradeable with a clear rule.', closes: '18h 44m', probability: 76, liquidity: '$8.1k', volume: '$49.7k', resolution: 'Network oracle', resolutionRule: 'YES if median fee remains below $0.01', accent: 'orange' }
]

function ArrowUpRight() {
  return <span aria-hidden="true" className="arrow-icon">↗</span>
}

function App() {
  const [activeMarketId, setActiveMarketId] = useState(markets[0].id)
  const [side, setSide] = useState<'yes' | 'no'>('yes')
  const [amount, setAmount] = useState('5')
  const [connected, setConnected] = useState(false)
  const [activeTab, setActiveTab] = useState<'markets' | 'positions'>('markets')
  const [reviewOpen, setReviewOpen] = useState(false)

  const market = markets.find((item) => item.id === activeMarketId) ?? markets[0]
  const numericAmount = Number(amount) || 0
  const selectedProbability = side === 'yes' ? market.probability : 100 - market.probability
  const netAmount = numericAmount * 0.98
  const marketList = useMemo(() => markets.filter((item) => item.id !== activeMarketId), [activeMarketId])
  const amountValid = numericAmount > 0 && numericAmount <= 1000
  const estimatedShares = amountValid ? (netAmount / (selectedProbability / 100)).toFixed(2) : '—'
  const potentialPayout = amountValid ? Number(estimatedShares).toFixed(2) : '—'

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" href="#top" aria-label="Preflight home"><span className="brand-mark"><span /></span><span>preflight</span></a>
        <nav className="main-nav" aria-label="Main navigation">
          <button className={activeTab === 'markets' ? 'nav-link active' : 'nav-link'} onClick={() => setActiveTab('markets')}>Markets</button>
          <button className={activeTab === 'positions' ? 'nav-link active' : 'nav-link'} onClick={() => setActiveTab('positions')}>My positions</button>
          <button className="nav-link" onClick={() => { setActiveTab('markets'); setTimeout(() => document.getElementById('how-it-works')?.scrollIntoView({ behavior: 'smooth' }), 0) }}>How it works</button>
        </nav>
        <div className="topbar-actions"><span className="network-chip"><span className="status-dot" />Devnet preview</span><button className="wallet-button" onClick={() => setConnected((value) => !value)}><span className="wallet-orb" />{connected ? 'Demo wallet · 9PFK…BbgP' : 'Use demo wallet'}</button></div>
      </header>

      <main id="top" className="page-content">
        <section className="intro-row">
          <div><p className="kicker"><span className="live-line" />TRADE CLARITY · DEVNET PREVIEW</p><h1>Know the trade<br /><em>before</em> you sign.</h1><p className="intro-copy">Preflight turns prediction-market uncertainty into a clear decision: indicative price, estimated payout, resolution rule, and risk — in one view.</p></div>
          <div className="intro-proof"><div className="proof-line"><span>01</span><strong>Fee-aware estimates</strong><small>Preview math includes the protocol fee</small></div><div className="proof-line"><span>02</span><strong>Clear resolution</strong><small>Know what decides the outcome</small></div><div className="proof-line"><span>03</span><strong>Solana native</strong><small>Fast, low-cost settlement</small></div></div>
        </section>
        <div className="demo-banner"><span className="status-dot" />DEMO DATA · Market values and wallet state are preview-only until live feed and wallet wiring is connected.</div>

        {activeTab === 'positions' ? (
          <section className="positions-view panel-surface"><div className="section-heading"><div><p className="section-kicker">PORTFOLIO PREVIEW</p><h2>Your positions</h2></div><span className="muted-label">{connected ? 'Demo wallet active' : 'Preview state'}</span></div><div className="empty-position"><div className="empty-glyph">{connected ? '◎' : '⌁'}</div><h3>{connected ? 'No demo positions yet' : 'Your portfolio is private by default'}</h3><p>{connected ? 'Live wallet positions appear here after the signing integration is connected.' : 'Use the demo wallet state to inspect the planned cost basis, current value, and executable exit view.'}</p><button className="button primary" onClick={() => connected ? setActiveTab('markets') : setConnected(true)}>{connected ? 'Explore markets' : 'Use demo wallet'} <ArrowUpRight /></button></div></section>
        ) : (
          <>
            <section className="workspace-grid">
              <div className="market-column"><div className="section-heading"><div><p className="section-kicker">MARKET BOARD</p><h2>Trade what you can explain.</h2></div><span className="muted-label">{markets.length} demo markets</span></div><div className="market-list">
                <button className={`featured-market accent-${market.accent}`} onClick={() => document.querySelector('.trade-panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}><div className="market-card-top"><span className="market-eyebrow">{market.eyebrow}</span><span className="live-badge"><span className="status-dot" />Demo market</span></div><div className="featured-main"><div><h3>{market.title}</h3><p>{market.subtitle}</p></div><div className="probability"><span>YES</span><strong>{market.probability}%</strong><div className="probability-track"><span style={{ width: `${market.probability}%` }} /></div></div></div><div className="featured-footer"><span>Demo close <strong>{market.closes}</strong></span><span>Liquidity <strong>{market.liquidity}</strong></span><span>Volume <strong>{market.volume}</strong></span><span className="open-link">Inspect trade <ArrowUpRight /></span></div></button>
                <div className="market-stack">{marketList.map((item) => <button className="market-row" key={item.id} onClick={() => setActiveMarketId(item.id)}><div className={`mini-signal accent-${item.accent}`} /><div className="market-row-title"><span>{item.eyebrow}</span><strong>{item.title}</strong></div><div className="row-prob"><span>YES</span><strong>{item.probability}%</strong></div><div className="row-close">{item.closes}<small>to close</small></div><ArrowUpRight /></button>)}</div>
              </div></div>

              <aside className="trade-panel panel-surface"><div className="panel-label-row"><span className="section-kicker">INDICATIVE QUOTE</span><span className="shield-label">◈ Preview only</span></div><h2>{market.title}</h2><div className="price-readout"><div><span className="tiny-label">DEMO YES PRICE</span><strong>{market.probability}.00¢</strong></div><div className="price-change">+2.8%<small>demo change</small></div></div><div className="choice-toggle"><button aria-pressed={side === 'yes'} className={side === 'yes' ? 'choice active yes' : 'choice'} onClick={() => setSide('yes')}><span>YES</span><strong>{market.probability}¢</strong></button><button aria-pressed={side === 'no'} className={side === 'no' ? 'choice active no' : 'choice'} onClick={() => setSide('no')}><span>NO</span><strong>{100 - market.probability}¢</strong></button></div><label className="amount-label" htmlFor="amount">I want to spend <span>mUSDC</span></label><div className="amount-field"><input id="amount" type="text" inputMode="decimal" min="0.01" max="1000" step="0.01" aria-invalid={!amountValid} aria-describedby={amountValid ? undefined : 'amount-error'} value={amount} onChange={(event) => { const next = event.target.value; if (/^\d*(\.\d{0,2})?$/.test(next)) setAmount(next) }} /><span>mUSDC</span><button onClick={() => setAmount('1000')}>MAX</button></div>{!amountValid && <p id="amount-error" className="input-error">Enter an amount between 0.01 and 1,000 mUSDC.</p>}<div className="quote-breakdown"><div><span>Estimated shares</span><strong>{estimatedShares} {side.toUpperCase()}</strong></div><div><span>Potential payout</span><strong>{potentialPayout} mUSDC</strong></div><div><span>Protocol fee</span><strong>2% included</strong></div><div><span>Resolution rule</span><strong className="resolution-value">{market.resolutionRule} ↗</strong></div><div><span>Resolution feed</span><strong className="resolution-value">{market.resolution} ↗</strong></div></div><button className="review-button" disabled={!connected || !amountValid} onClick={() => setReviewOpen(true)}>{connected ? 'Review demo trade' : 'Use demo wallet to preview'} <ArrowUpRight /></button><p className="trade-note"><span>i</span> Indicative preview: live SDK quotes and wallet signing are the next integration step. No transaction is submitted here.</p></aside>
            </section>
            <section className="confidence-strip" id="how-it-works"><div className="strip-number">01</div><div><p className="section-kicker">THE PRE-FLIGHT CHECK</p><h2>Three questions before every signature.</h2></div><div className="check-item"><span>01</span><strong>What will I pay?</strong><small>Executable price, not a midpoint.</small></div><div className="check-item"><span>02</span><strong>What can I receive?</strong><small>Shares, payout, and exit value.</small></div><div className="check-item"><span>03</span><strong>How does it resolve?</strong><small>Rule, feed, and close time.</small></div></section>
          </>
        )}
        <footer className="footer"><span>PRE-FLIGHT FOR PREDICTION MARKETS</span><span>Built on Solana · Powered by PREDICT pm-AMM</span><span>Preview / devnet</span></footer>
      </main>

      {reviewOpen && <div className="modal-backdrop" role="presentation" onClick={() => setReviewOpen(false)}><div className="review-modal" role="dialog" aria-modal="true" aria-labelledby="review-title" onClick={(event) => event.stopPropagation()}><button className="close-modal" onClick={() => setReviewOpen(false)} aria-label="Close review">×</button><p className="section-kicker">FINAL CHECK · DEMO</p><h2 id="review-title">Review your trade.</h2><p className="modal-copy">One last look before this becomes a real devnet transaction.</p><div className="modal-summary"><span>{side.toUpperCase()} on {market.title}</span><strong>{amount} mUSDC</strong><small>≈ {estimatedShares} shares · max payout {potentialPayout} mUSDC</small></div><div className="modal-warning"><span>!</span><p>This demo market resolves with: {market.resolutionRule}. The displayed close time is preview data.</p></div><button className="review-button disabled-button" disabled>Signing integration next <ArrowUpRight /></button><p className="modal-footnote">No wallet transaction is submitted by this preview.</p></div></div>}
    </div>
  )
}

export default App