import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { MarketAccount } from '@pm-amm/sdk'
import { useConnection, useWallet } from '@solana/wallet-adapter-react'
import { createPmAmmClient, marketTradeTerms, marketName, marketProbability, readMarketAccount, selectedMarketAddress, swapQuote, TRADABLE_MARKETS, USDC_MINT } from './pmAmm'
import type { PublicKey } from '@solana/web3.js'
import { confirmedReceiptFill, reviewRefresh, type TradeQuote } from './tradeReview'
import { getPage } from './navigation'
import { WalletFunding } from './WalletFunding.tsx'
import { useDevnetBalances } from './walletFunding.ts'
import { fundingNotice, maxTradeAmount, tradeFundingCheck } from './tradeFunding'
import { assertSwapSolBudget } from './swapSolBudget'
import MarketDirectory from './MarketDirectory.tsx'
import { PositionsView } from './PositionsView.tsx'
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

  { id: 'sol-fees', eyebrow: 'SOLANA · 24H', title: 'Will Solana fees stay below $0.01?', subtitle: 'The network-cost thesis, made tradeable with a clear rule.', closes: '18h 44m', probability: 76, liquidity: '$8.1k', volume: '$49.7k', resolution: 'Network oracle', resolutionRule: 'YES if median fee remains below $0.01', accent: 'orange' }
]

function ArrowUpRight() {
  return <span aria-hidden="true" className="arrow-icon">↗</span>
}

function App() {
  const [query, setQuery] = useState(window.location.search)
  const marketAddress = useMemo(() => selectedMarketAddress(query), [query])
  const inFlightRef = useRef(false)
  const pendingUrl = useRef<string | null>(null)
  const [tradeLocked, setTradeLocked] = useState(false)
  const lockTrade = (locked: boolean) => {
    if (!locked && pendingUrl.current && window.location.href !== pendingUrl.current) {
      window.history.pushState(null, '', pendingUrl.current)
    }
    inFlightRef.current = locked
    pendingUrl.current = locked ? window.location.href : null
    setTradeLocked(locked)
  }
  useEffect(() => {
    const sync = () => {
      if (pendingUrl.current) {
        // Keep the workspace that owns the pending review and its eventual receipt.
        if (window.location.href !== pendingUrl.current) window.history.pushState(null, '', pendingUrl.current)
        return
      }
      setQuery(window.location.search)
    }
    window.addEventListener('popstate', sync)
    window.addEventListener('hashchange', sync)
    return () => {
      window.removeEventListener('popstate', sync)
      window.removeEventListener('hashchange', sync)
    }
  }, [])
  const selectMarket = (address: PublicKey) => {
    if (inFlightRef.current) return
    const target = new URL(window.location.href)
    target.searchParams.set('market', address.toBase58())
    target.hash = 'markets'
    window.history.pushState(null, '', target)
    setQuery(target.search)
  }
  // Remount order state on market switch; the wallet provider stays mounted.
  return <MarketWorkspace key={query} marketAddress={marketAddress} selectMarket={selectMarket} tradeLocked={tradeLocked} lockTrade={lockTrade} inFlightRef={inFlightRef} />
}

function MarketWorkspace({ marketAddress, selectMarket, tradeLocked, lockTrade, inFlightRef }: {
  marketAddress: PublicKey | null
  selectMarket: (address: PublicKey) => void
  tradeLocked: boolean
  lockTrade: (locked: boolean) => void
  inFlightRef: { current: boolean }
}) {
  const [activeMarketId, setActiveMarketId] = useState(markets[0].id)
  const [side, setSide] = useState<'yes' | 'no'>('yes')
  const [amount, setAmount] = useState('5')
  const [route, setRoute] = useState(window.location.hash)
  const renderedHash = useRef(route)
  const page = getPage(route, window.location.search)
  const [reviewOpen, setReviewOpen] = useState(false)
  const [reviewed, setReviewed] = useState<{ quote: TradeQuote; headline: number; side: 'yes' | 'no'; wallet?: string; close: number | null } | null>(null)
  const [quoteChange, setQuoteChange] = useState<{ previous: number; next: number } | null>(null)
  const [fill, setFill] = useState<ReturnType<typeof confirmedReceiptFill>>(null)
  const receiptSignature = useRef<string | null>(null)
  const [liveStatus, setLiveStatus] = useState<'loading' | 'connected' | 'fallback'>('loading')
  const [readAttempt, setReadAttempt] = useState(0)
  const [liveMarketName, setLiveMarketName] = useState<string | null>(null)
  const [liveProbability, setLiveProbability] = useState<number | null>(null)
  const [liveMarketAccount, setLiveMarketAccount] = useState<MarketAccount | null>(null)
  const [liveMarketEndTs, setLiveMarketEndTs] = useState<number | null>(null)
  const [liveMarketResolved, setLiveMarketResolved] = useState(false)
  const [now, setNow] = useState(() => Math.floor(Date.now() / 1000))
  const [txState, setTxState] = useState<'idle' | 'pending' | 'success' | 'error'>('idle')
  const [txMessage, setTxMessage] = useState('')
  const { connection } = useConnection()
  const { publicKey, connected, signTransaction, signAllTransactions } = useWallet()
  const balanceState = useDevnetBalances()
  const activeWallet = useRef<typeof publicKey>(null)

  useLayoutEffect(() => {
    activeWallet.current = connected ? publicKey : null
    return () => { activeWallet.current = null }
  }, [connected, publicKey])

  const applyLiveMarket = (account: MarketAccount) => {
    setLiveMarketAccount(account)
    setLiveMarketName(marketName(account))
    setLiveProbability(marketProbability(account))
    setLiveMarketEndTs(account.endTs.toNumber())
    setLiveMarketResolved(Boolean(account.resolved))
    setLiveStatus('connected')
  }

  useEffect(() => {
    if (!marketAddress) return
    let cancelled = false
    readMarketAccount(connection, marketAddress).then((account) => {
      if (cancelled) return
      if (!account) {
        setLiveStatus('fallback')
        return
      }
      if (!account.collateralMint?.equals?.(USDC_MINT)) {
        setLiveStatus('fallback')
        return
      }
      applyLiveMarket(account)
    }).catch(() => {
      if (!cancelled) setLiveStatus('fallback')
    })
    return () => { cancelled = true }
  }, [connection, marketAddress, readAttempt])

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Math.floor(Date.now() / 1000)), 15_000)
    return () => window.clearInterval(timer)
  }, [])

  useEffect(() => {
    const onHashChange = () => {
      const nextHash = window.location.hash
      if (inFlightRef.current || nextHash === renderedHash.current) return
      renderedHash.current = nextHash
      setRoute(nextHash)
      setReviewOpen(false)
    }
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [inFlightRef])

  useEffect(() => {
    if (route === '#how-it-works') document.getElementById('how-it-works')?.scrollIntoView({ block: 'start' })
    else window.scrollTo(0, 0)
  }, [route])

  const market = markets.find((item) => item.id === activeMarketId) ?? markets[0]
  const showWorkspace = activeMarketId !== markets[0].id || liveStatus === 'connected'
  const isLiveMarket = activeMarketId === markets[0].id && liveStatus === 'connected'
  const marketActive = isLiveMarket && Boolean(liveMarketEndTs && liveMarketEndTs > now) && !liveMarketResolved
  const terms = isLiveMarket ? marketTradeTerms(marketAddress, liveMarketAccount) : null
  const liveMarketMatches = Boolean(terms)
  const resolutionAuthority = isLiveMarket ? liveMarketAccount?.authority?.toBase58() : undefined
  const displayedProbability = isLiveMarket ? liveProbability ?? market.probability : market.probability
  const numericAmount = Number(amount) || 0
  const selectedProbability = side === 'yes' ? displayedProbability : 100 - displayedProbability
  const netAmount = numericAmount * 0.98
  const marketList = markets.filter((item, index) => index !== 0 && item.id !== activeMarketId)
  const amountValid = numericAmount >= 0.01 && numericAmount <= 1000
  const funding = tradeFundingCheck(balanceState.balances, Math.round(numericAmount * 1_000_000))
  const knownShortfall = connected && amountValid && isLiveMarket && funding.status === 'short'
  const maxAmount = maxTradeAmount(balanceState.balances)
  const canSign = Boolean(connected && publicKey && signTransaction && signAllTransactions && marketAddress && marketActive && liveMarketMatches && resolutionAuthority && amountValid)
  const previewQuote = isLiveMarket && liveMarketAccount && amountValid ? swapQuote(liveMarketAccount, numericAmount, side) : null
  const estimatedShares = amountValid ? (previewQuote ? (previewQuote.output / 1_000_000).toFixed(2) : (netAmount / (selectedProbability / 100)).toFixed(2)) : '—'
  const potentialPayout = amountValid ? Number(estimatedShares).toFixed(2) : '—'
  const displayTitle = isLiveMarket ? liveMarketName ?? 'Live pm-AMM market' : market.title
  const displaySubtitle = isLiveMarket ? 'Live account read from the PREDICT pm-AMM on Solana devnet.' : market.subtitle
  const displayClose = isLiveMarket && liveMarketEndTs ? new Date(liveMarketEndTs * 1000).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) : market.closes
  const displayResolutionRule = isLiveMarket ? (terms ? `${terms.rule} (stated rule)` : 'Market terms do not match this Preflight flow') : market.resolutionRule
  const displayResolutionFeed = isLiveMarket ? 'Manual resolution · no oracle enforcement' : market.resolution

  const resetTxState = () => {
    if (inFlightRef.current) return
    setTxState('idle')
    setTxMessage('')
    receiptSignature.current = null
    setFill(null)
  }
  const openReview = () => {
    if (!showWorkspace || inFlightRef.current) return
    resetTxState()
    setReviewed(previewQuote ? { quote: previewQuote, headline: selectedProbability, side, wallet: publicKey?.toBase58(), close: liveMarketEndTs } : null)
    setQuoteChange(null)
    setReviewOpen(true)
  }
  const matchesWallet = Boolean(reviewed?.wallet && reviewed.wallet === publicKey?.toBase58())
  const focusFunding = () => {
    setReviewOpen(false)
    const button = document.querySelector<HTMLButtonElement>('.wallet-funding-claim')
    button?.focus()
    button?.scrollIntoView({ block: 'nearest' })
  }
  const executeTrade = async () => {
    if (inFlightRef.current || knownShortfall || !canSign || !reviewed || reviewed.side !== side || !matchesWallet || !marketAddress || !publicKey || !signTransaction || !signAllTransactions) return
    lockTrade(true)
    setTxState('pending')
    setTxMessage('Refreshing the devnet market quote…')
    try {
      const assertApprovalContext = () => {
        if (!activeWallet.current?.equals(publicKey)) throw new Error('Wallet changed. Reopen the review before signing.')
        if (!reviewed.close || reviewed.close <= Math.floor(Date.now() / 1000)) throw new Error('The market closed during review. Nothing was submitted.')
      }
      const client = createPmAmmClient(connection, {
        publicKey,
        signAllTransactions,
        signTransaction: async (transaction) => {
          setTxMessage('Checking the exact devnet SOL fee and token account rent…')
          await assertSwapSolBudget(connection, transaction, publicKey)
          assertApprovalContext()
          setTxMessage('Waiting for wallet approval…')
          const signed = await signTransaction(transaction)
          // Anchor broadcasts after this callback returns, not when the prompt opens.
          assertApprovalContext()
          return signed
        },
      })
      const account = await readMarketAccount(connection, marketAddress)
      if (!account) throw new Error('The devnet market is no longer available.')
      if (!marketTradeTerms(marketAddress, account) || account.endTs.toNumber() !== reviewed.close) throw new Error('The market identity or close time no longer matches this review. Reload before signing.')
      if (account.resolved || account.endTs.toNumber() <= Math.floor(Date.now() / 1000)) throw new Error('This devnet market is closed. Refresh and choose an active market.')
      const quote = swapQuote(account, numericAmount, side)
      const minimum = reviewRefresh(reviewed.quote, quote)
      if (minimum === null) throw new Error('No usable quote is available for this order.')
      if (minimum === 'reconfirm') {
        const headline = marketProbability(account)
        applyLiveMarket(account)
        setQuoteChange({ previous: reviewed.quote.minOutputMicro, next: quote.output })
        setReviewed({ ...reviewed, quote, headline: side === 'yes' ? headline : 100 - headline })
        setTxState('idle')
        setTxMessage('')
        return
      }
      setTxMessage('Checking devnet wallet balances…')
      const currentFunding = tradeFundingCheck(await balanceState.refresh(), quote.amountInMicro)
      if (currentFunding.status !== 'ready') throw new Error(fundingNotice(currentFunding))
      setTxMessage('Submitting the reviewed devnet trade…')
      const signature = await client.send.swap(marketAddress, side === 'yes' ? 'usdcToYes' : 'usdcToNo', quote.amountInMicro, minimum)
      setTxState('success')
      setTxMessage(signature)
      receiptSignature.current = signature
      void balanceState.refresh()
      const outcomeMint = side === 'yes' ? account.yesMint : account.noMint
      // A late receipt may not overwrite another trade's result. Fill is bound to this signature.
      void connection.getParsedTransaction(signature, { commitment: 'confirmed', maxSupportedTransactionVersion: 0 }).then((receipt) => {
        const owner = publicKey.toBase58()
        const keys = receipt?.transaction.message.accountKeys ?? []
        if (receiptSignature.current === signature && keys.some((key) => key.signer && key.pubkey.equals(publicKey)) && keys.some((key) => key.pubkey.equals(marketAddress))) {
          setFill(confirmedReceiptFill(receipt, signature, owner, USDC_MINT.toBase58(), outcomeMint.toBase58()))
        }
      }).catch(() => { /* Explorer remains available if receipt indexing lags. */ })
      void readMarketAccount(connection, marketAddress).then((refreshedAccount) => {
        if (refreshedAccount && marketTradeTerms(marketAddress, refreshedAccount)) applyLiveMarket(refreshedAccount)
      }).catch(() => { /* A follow-up read cannot invalidate a successful swap. */ })
    } catch (error) {
      setTxState('error')
      setTxMessage(error instanceof Error ? error.message : 'The devnet transaction was not completed.')
    } finally {
      lockTrade(false)
    }
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" href="#home" aria-label="Preflight home"><span className="brand-mark"><span /></span><span>preflight</span></a>
        <nav className="main-nav" aria-label="Main navigation">
          <a className={page === 'markets' ? 'nav-link active' : 'nav-link'} href="#markets" aria-current={page === 'markets' ? 'page' : undefined}>Markets</a>
          <a className={page === 'positions' ? 'nav-link active' : 'nav-link'} href="#positions" aria-current={page === 'positions' ? 'page' : undefined}>My positions</a>
          <a className="nav-link" href="#how-it-works">How it works</a>
        </nav>
        <div className="topbar-actions"><span className="network-chip"><span className="status-dot" />Devnet · {liveStatus === 'connected' ? 'RPC live' : 'preview'}</span><WalletFunding disabled={tradeLocked} balanceState={balanceState} /></div>
      </header>

      <main id="top" className="page-content">
        {page === 'positions' ? <PositionsView /> : page === 'home' ? (
          <>
        <section className="intro-row">
          <div><p className="kicker"><span className="live-line" />TRADE CLARITY · DEVNET PREVIEW</p><h1>Know the trade<br /><em>before</em> you sign.</h1><p className="intro-copy">Preflight turns prediction-market uncertainty into a clear decision: indicative price, estimated payout, resolution rule, and risk — in one view.</p><div className="hero-actions"><a className="hero-primary" href="#markets">Explore markets <ArrowUpRight /></a><a className="hero-secondary" href="https://github.com/ShalyX/preflight/releases/tag/hackathon-demo" target="_blank" rel="noreferrer">Watch the demo <ArrowUpRight /></a></div></div>
          <div className="intro-proof"><div className="proof-line"><span>01</span><strong>Fee-aware estimates</strong><small>Preview math includes the protocol fee</small></div><div className="proof-line"><span>02</span><strong>Clear resolution</strong><small>Know what decides the outcome</small></div><div className="proof-line"><span>03</span><strong>Solana native</strong><small>Fast, low-cost settlement</small></div></div>
        </section>
            <section className="confidence-strip" id="how-it-works"><div className="strip-number">01</div><div><p className="section-kicker">THE PRE-FLIGHT CHECK</p><h2>Three questions before every signature.</h2></div><div className="check-item"><span>01</span><strong>What will I pay?</strong><small>Estimated effective price, with fees included.</small></div><div className="check-item"><span>02</span><strong>What can I receive?</strong><small>Estimated shares, minimum output, and conditional payout.</small></div><div className="check-item"><span>03</span><strong>How does it resolve?</strong><small>Stated rule, resolution authority, and close time.</small></div></section>
          </>
        ) : (
          <>
            <section className="markets-heading" id="markets">
              <p className="section-kicker">SOLANA DEVNET · MARKET WORKSPACE</p>
              <h1>Explore markets.</h1>
              <p>Inspect the quote, minimum shares, and settlement rule before you sign.</p>
            </section>
            <p className="section-kicker trade-market-heading">TRADE ON PREFLIGHT · DEVNET</p>
            <div className="trade-market-picker" role="group" aria-label="Select a Preflight trading market">
              {TRADABLE_MARKETS.map((item) => (
                <button key={item.address.toBase58()} type="button" disabled={tradeLocked}
                  aria-pressed={activeMarketId === markets[0].id && Boolean(marketAddress?.equals(item.address))}
                  onClick={() => {
                    if (marketAddress?.equals(item.address)) {
                      resetTxState()
                      setActiveMarketId(markets[0].id)
                    } else selectMarket(item.address)
                  }}>
                  <small>{item.symbol} · DEVNET</small>
                  <strong>{item.rule.replace(/^YES if /, '')}</strong>
                </button>
              ))}
            </div>
            <div className="demo-banner" role="status"><span className="status-dot" />{liveStatus === 'connected' ? `RPC LIVE · Reading ${liveMarketName ?? 'pm-AMM market'} from devnet. Wallet signing remains opt-in.` : !marketAddress ? 'Invalid market address. Select a market above.' : liveStatus === 'loading' ? 'Reading the selected devnet market…' : 'The selected market could not be loaded. Trading is unavailable.'}
              {marketAddress && liveStatus === 'fallback' && <button type="button" className="market-read-retry" disabled={tradeLocked} onClick={() => { setLiveStatus('loading'); setReadAttempt((last) => last + 1) }}>Retry</button>}
            </div>

            {showWorkspace && <section className="workspace-grid">
              <div className="market-column"><div className="section-heading"><div><p className="section-kicker">MARKET BOARD</p><h2>Trade what you can explain.</h2></div><span className="muted-label">Selected account</span></div><div className="market-list">
                <button className={`featured-market accent-${market.accent}`} onClick={() => document.querySelector('.trade-panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}><div className="market-card-top"><span className="market-eyebrow">{isLiveMarket ? `${terms?.symbol ?? 'PM-AMM'} · DEVNET` : market.eyebrow}</span><span className="live-badge"><span className="status-dot" />{isLiveMarket ? 'RPC market' : 'Demo market'}</span></div><div className="featured-main"><div><h3>{displayTitle}</h3><p>{displaySubtitle}</p></div><div className="probability"><span>YES</span><strong>{displayedProbability.toFixed(1)}%</strong><div className="probability-track"><span style={{ width: `${displayedProbability}%` }} /></div></div></div><div className="featured-footer"><span>{isLiveMarket ? 'On-chain close' : 'Demo close'} <strong>{displayClose}</strong></span><span>{isLiveMarket ? 'RPC state' : 'Liquidity'} <strong>{isLiveMarket ? (marketActive ? 'Active' : 'Closed') : market.liquidity}</strong></span><span>{isLiveMarket ? 'Market' : 'Volume'} <strong>{isLiveMarket ? (liveMarketName ?? 'pm-AMM') : market.volume}</strong></span><span className="open-link">Inspect trade <ArrowUpRight /></span></div></button>
                <div className="market-stack">{marketList.map((item) => <button className="market-row" disabled={tradeLocked} key={item.id} onClick={() => { resetTxState(); setActiveMarketId(item.id) }}><div className={`mini-signal accent-${item.accent}`} /><div className="market-row-title"><span>PREVIEW ONLY · {item.eyebrow}</span><strong>{item.title}</strong></div><div className="row-prob"><span>YES</span><strong>{item.probability}%</strong></div><div className="row-close">{item.closes}<small>to close</small></div><ArrowUpRight /></button>)}</div>
              </div></div>

              <aside className="trade-panel panel-surface"><div className="panel-label-row"><span className="section-kicker">INDICATIVE QUOTE</span><span className="shield-label">◈ {isLiveMarket ? 'RPC read' : 'Preview only'}</span></div><h2>{displayTitle}</h2><div className="price-readout"><div><span className="tiny-label">{isLiveMarket ? 'RPC YES PRICE' : 'DEMO YES PRICE'}</span><strong>{displayedProbability.toFixed(2)}¢</strong></div><div className="price-change">{isLiveMarket ? 'RPC' : '+2.8%'}<small>{isLiveMarket ? 'devnet read' : 'demo change'}</small></div></div><div className="choice-toggle"><button disabled={tradeLocked} aria-pressed={side === 'yes'} className={side === 'yes' ? 'choice active yes' : 'choice'} onClick={() => { resetTxState(); setSide('yes') }}><span>YES</span><strong>{displayedProbability.toFixed(1)}¢</strong></button><button disabled={tradeLocked} aria-pressed={side === 'no'} className={side === 'no' ? 'choice active no' : 'choice'} onClick={() => { resetTxState(); setSide('no') }}><span>NO</span><strong>{(100 - displayedProbability).toFixed(1)}¢</strong></button></div><label className="amount-label" htmlFor="amount">I want to spend <span>mUSDC</span></label><div className="amount-field"><input disabled={tradeLocked} id="amount" type="text" inputMode="decimal" min="0.01" max="1000" step="0.01" aria-invalid={!amountValid} aria-describedby={amountValid ? undefined : 'amount-error'} value={amount} onChange={(event) => { const next = event.target.value; if (/^\d*(\.\d{0,2})?$/.test(next)) { resetTxState(); setAmount(next) } }} /><span>mUSDC</span><button disabled={tradeLocked || !isLiveMarket || maxAmount === null} title={maxAmount === null ? 'Connect and fund a devnet wallet to use Max' : 'Use available mUSDC, up to the order limit'} onClick={() => { if (maxAmount !== null) { resetTxState(); setAmount(maxAmount) } }}>MAX</button></div>{!amountValid && <p id="amount-error" className="input-error">Enter an amount between 0.01 and 1,000 mUSDC.</p>}{knownShortfall && <div className="trade-funding-warning" role="status"><p>{fundingNotice(funding)}</p><button type="button" onClick={focusFunding}>Go to wallet funding ↑</button></div>}<div className="quote-breakdown"><div><span>Indicative shares</span><strong>{estimatedShares} {side.toUpperCase()}</strong></div><div><span>Indicative payout</span><strong>{potentialPayout} mUSDC</strong></div><div><span>Protocol fee</span><strong>2% included</strong></div><div><span>Resolution rule</span><strong className="resolution-value">{displayResolutionRule}</strong></div><div><span>Settlement</span><strong className="resolution-value">{displayResolutionFeed}</strong></div>{resolutionAuthority && <div><span>On-chain authority</span><strong title={resolutionAuthority}>{resolutionAuthority.slice(0, 8)}…{resolutionAuthority.slice(-8)}</strong></div>}</div><button className="review-button" disabled={!amountValid || tradeLocked} onClick={openReview}>Review trade <ArrowUpRight /></button><p className="panel-footnote">{isLiveMarket ? (marketActive ? 'Live market read · final quote refreshes before signing' : 'This RPC market is closed · signing is disabled') : 'Preview state · select the RPC market for devnet signing'}</p>
              </aside>
            </section>}

            <MarketDirectory excludedMarketAddress={marketAddress} />
          </>
        )}
        <footer className="footer"><span>PRE-FLIGHT FOR PREDICTION MARKETS</span><span>Built on Solana · Powered by PREDICT pm-AMM</span><span>Preview / devnet</span></footer>
      </main>

      {reviewOpen && <div className="modal-backdrop" role="presentation" onClick={() => { if (!tradeLocked) setReviewOpen(false) }}><div className="review-modal" role="dialog" aria-modal="true" aria-labelledby="review-title" onClick={(event) => event.stopPropagation()}><button className="close-modal" disabled={tradeLocked} onClick={() => setReviewOpen(false)} aria-label="Close review">×</button><p className="section-kicker">FINAL CHECK · DEVNET</p><h2 id="review-title">Review your trade.</h2><p className="modal-copy">The market account and quote are refreshed immediately before signing.</p><div className="modal-summary"><span>{side.toUpperCase()} on {displayTitle}</span><strong>{amount} mUSDC</strong>{reviewed && reviewed.quote.output > 0 ? <div className="review-metrics"><small>{reviewed.side.toUpperCase()} headline price <b>{reviewed.headline.toFixed(2)}¢</b></small><small>Est. effective price <b>{(100 * reviewed.quote.amountInMicro / reviewed.quote.output).toFixed(2)}¢</b></small><small>Est. shares <b>{(reviewed.quote.output / 1e6).toFixed(4)}</b></small><small>Est. payout if right <b>{(reviewed.quote.output / 1e6).toFixed(4)} mUSDC</b></small><small>Minimum shares if filled <b>{(reviewed.quote.minOutputMicro / 1e6).toFixed(6)}</b></small><small>Protocol fee <b>2% included</b></small></div> : <small>Indicative: ≈ {estimatedShares} shares · payout ≈ {potentialPayout} mUSDC</small>}</div><div className="modal-warning"><span>!</span><p>Resolution rule: {displayResolutionRule}. {isLiveMarket ? `Target market: ${liveMarketName ?? 'pm-AMM market'} · ${marketActive ? 'active' : 'closed'}.` : 'This is preview data; only the RPC market can sign.'}</p></div>{resolutionAuthority && marketAddress && <p className="modal-footnote" style={{ overflowWrap: 'anywhere' }}>Manual resolution; no oracle enforces the stated rule.<br />On-chain authority: <a href={`https://explorer.solana.com/address/${resolutionAuthority}?cluster=devnet`} target="_blank" rel="noreferrer">{resolutionAuthority}</a><br />Market PDA: {marketAddress.toBase58()}</p>}{quoteChange && txState !== 'success' && <p className="tx-error" role="status">Quote worsened. No wallet request was sent. The new estimate ({(Math.floor(quoteChange.next) / 1e6).toFixed(6)}) is below your previous minimum ({(quoteChange.previous / 1e6).toFixed(6)}). Review the new minimum above before signing.</p>}{txState === 'pending' && <p className="modal-footnote" role="status">{txMessage}</p>}{txState === 'success' && <p className="tx-success">{fill ? <>Actual fill: {fill.spent} mUSDC spent · {fill.received} {side.toUpperCase()} received.</> : 'Trade confirmed. See the receipt for the actual fill.'}</p>}{txState === 'success' && <p className="tx-success">Confirmed: <a href={`https://explorer.solana.com/tx/${txMessage}?cluster=devnet`} target="_blank" rel="noreferrer">view transaction ↗</a></p>}{txState === 'error' && <p className="tx-error">{txMessage}</p>}{knownShortfall && !tradeLocked && txState !== 'success' && <div className="trade-funding-warning" role="status"><p>{fundingNotice(funding)}</p><button type="button" onClick={focusFunding}>Go to wallet funding ↑</button></div>}<button className="review-button" disabled={!canSign || knownShortfall || !matchesWallet || txState === 'pending' || txState === 'success'} onClick={() => void executeTrade()}>{txState === 'pending' ? 'Working…' : txState === 'success' ? 'Trade confirmed' : !connected ? 'Connect wallet first' : !isLiveMarket ? 'Select RPC market' : !marketActive ? 'Market is closed' : !liveMarketMatches ? 'Market does not match' : !matchesWallet ? 'Reopen review for this wallet' : knownShortfall ? 'Insufficient devnet balance' : quoteChange ? 'Accept updated quote and sign' : 'Sign on devnet'} <ArrowUpRight /></button><p className="modal-footnote">The transaction keeps your reviewed minimum. If the latest estimate falls below it, you must approve a new quote before the wallet opens.</p></div></div>}
    </div>
  )
}

export default App