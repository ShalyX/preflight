import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { MarketAccount } from '@pm-amm/sdk'
import { useConnection, useWallet } from '@solana/wallet-adapter-react'
import { useWalletModal } from '@solana/wallet-adapter-react-ui'
import { createPmAmmClient, isOpenMarket, marketTradeTerms, marketProbability, readMarketAccount, selectedMarketAddress, swapQuote, TRADABLE_MARKETS, USDC_MINT } from './pmAmm'
import type { PublicKey } from '@solana/web3.js'
import { confirmedReceiptFill, reviewRefresh, type TradeQuote } from './tradeReview'
import { getPage } from './navigation'
import { WalletFunding } from './WalletFunding.tsx'
import { useDevnetBalances } from './walletFunding.ts'
import { fundingNotice, maxTradeAmount, tradeFundingCheck } from './tradeFunding'
import { assertSwapSolBudget } from './swapSolBudget'
import { MarketBoard } from './MarketBoard'
import { boardAllowsTrade, marketClose, useMarketBoard } from './liveMarkets'
import { PositionsView } from './PositionsView.tsx'
import { LandingHero } from './LandingHero'
import { LandingGuide } from './LandingGuide'
import { ReviewTerms } from './ReviewTerms'
import './App.css'
import './Workspace.css'

function ArrowUpRight() {
  return <span aria-hidden="true" className="arrow-icon">↗</span>
}

function focusLandingGuide() {
  document.getElementById('landing-guide-title')?.focus({ preventScroll: true })
  document.getElementById('how-it-works')?.scrollIntoView({ block: 'start' })
}

function App() {
  const [query, setQuery] = useState(window.location.search)
  const marketAddress = useMemo(() => selectedMarketAddress(query), [query])
  const { connection } = useConnection()
  const board = useMarketBoard(connection)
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
    if (inFlightRef.current || marketAddress?.equals(address)) return
    const target = new URL(window.location.href)
    target.searchParams.set('market', address.toBase58())
    target.hash = 'markets'
    window.history.pushState(null, '', target)
    setQuery(target.search)
  }
  // Remount order state on market switch; the wallet provider stays mounted.
  return <MarketWorkspace key={query} marketAddress={marketAddress} hasMarketQuery={new URLSearchParams(query).has('market')} board={board} selectMarket={selectMarket} tradeLocked={tradeLocked} lockTrade={lockTrade} inFlightRef={inFlightRef} />
}

function MarketWorkspace({ marketAddress, hasMarketQuery, board, selectMarket, tradeLocked, lockTrade, inFlightRef }: {
  marketAddress: PublicKey | null
  hasMarketQuery: boolean
  board: ReturnType<typeof useMarketBoard>
  selectMarket: (address: PublicKey) => void
  tradeLocked: boolean
  lockTrade: (locked: boolean) => void
  inFlightRef: { current: boolean }
}) {
  const [side, setSide] = useState<'yes' | 'no'>('yes')
  const [amount, setAmount] = useState('5')
  const [route, setRoute] = useState(window.location.hash)
  const renderedHash = useRef(route)
  const page = getPage(route, window.location.search)
  const [reviewOpen, setReviewOpen] = useState(false)
  const reviewTrigger = useRef<HTMLButtonElement>(null)
  const reviewHeading = useRef<HTMLHeadingElement>(null)
  const [reviewed, setReviewed] = useState<{ quote: TradeQuote; headline: number; side: 'yes' | 'no'; wallet?: string; close: number | null } | null>(null)
  const [quoteChange, setQuoteChange] = useState<{ previous: number; next: number } | null>(null)
  const [fill, setFill] = useState<ReturnType<typeof confirmedReceiptFill>>(null)
  const receiptSignature = useRef<string | null>(null)
  const [liveStatus, setLiveStatus] = useState<'loading' | 'connected' | 'fallback'>('loading')
  const [readAttempt, setReadAttempt] = useState(0)
  const [liveMarketAccount, setLiveMarketAccount] = useState<MarketAccount | null>(null)
  const [now, setNow] = useState(() => Math.floor(Date.now() / 1000))
  const [txState, setTxState] = useState<'idle' | 'pending' | 'success' | 'error'>('idle')
  const [txMessage, setTxMessage] = useState('')
  const { connection } = useConnection()
  const { publicKey, connected, signTransaction, signAllTransactions } = useWallet()
  const { setVisible: setWalletPickerVisible } = useWalletModal()
  const balanceState = useDevnetBalances()
  const activeWallet = useRef<typeof publicKey>(null)

  useLayoutEffect(() => {
    activeWallet.current = connected ? publicKey : null
    return () => { activeWallet.current = null }
  }, [connected, publicKey])

  const applyLiveMarket = (account: MarketAccount) => {
    setLiveMarketAccount(account)
    setLiveStatus('connected')
  }

  const listed = TRADABLE_MARKETS.find(({ address }) => marketAddress?.equals(address))
  useEffect(() => {
    if (!marketAddress || !listed || page !== 'markets') return
    let cancelled = false
    readMarketAccount(connection, marketAddress).then((account) => {
      if (cancelled) return
      if (!account || !marketTradeTerms(marketAddress, account)) {
        setLiveStatus('fallback')
        return
      }
      applyLiveMarket(account)
    }).catch(() => {
      if (!cancelled) setLiveStatus('fallback')
    })
    return () => { cancelled = true }
  }, [connection, marketAddress, listed, page, readAttempt])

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
    if (route === '#how-it-works') focusLandingGuide()
    else window.scrollTo(0, 0)
  }, [route])

  const terms = liveStatus === 'connected' ? marketTradeTerms(marketAddress, liveMarketAccount) : null
  const liveMarketEndTs = liveMarketAccount?.endTs.toNumber() ?? null
  const boardVerified = boardAllowsTrade(board.state, marketAddress, liveMarketEndTs, now)
  const marketActive = Boolean(boardVerified && terms && liveMarketAccount && isOpenMarket(liveMarketAccount, now))
  const currentTradeAllowed = useRef(false)
  useLayoutEffect(() => {
    currentTradeAllowed.current = marketActive
    return () => { currentTradeAllowed.current = false }
  }, [marketActive])
  const resolutionAuthority = terms?.authority.toBase58()
  const displayedProbability = marketActive && liveMarketAccount ? marketProbability(liveMarketAccount) : NaN
  const usablePrice = displayedProbability > 0 && displayedProbability < 100
  const numericAmount = Number(amount) || 0
  const selectedProbability = side === 'yes' ? displayedProbability : 100 - displayedProbability

  const amountValid = numericAmount >= 0.01 && numericAmount <= 1000
  const funding = tradeFundingCheck(balanceState.balances, Math.round(numericAmount * 1_000_000))
  const knownShortfall = connected && amountValid && marketActive && funding.status === 'short'
  const maxAmount = maxTradeAmount(balanceState.balances)
  const quoted = usablePrice && liveMarketAccount && amountValid ? swapQuote(liveMarketAccount, numericAmount, side) : null
  const previewQuote = quoted && Number.isFinite(quoted.output) && quoted.minOutputMicro > 0 ? quoted : null
  const canSign = Boolean(connected && publicKey && signTransaction && signAllTransactions && marketAddress && previewQuote)
  const displayTitle = listed?.title ?? 'Select a market'

  useEffect(() => {
    if (page === 'markets' && usablePrice) document.getElementById('trade-ticket-title')?.focus({ preventScroll: !window.matchMedia('(max-width: 900px)').matches })
  }, [page, usablePrice])

  useLayoutEffect(() => {
    if (reviewOpen) reviewHeading.current?.focus()
  }, [reviewOpen])

  const refreshMarkets = (refreshSelected = !reviewOpen) => {
    board.refresh()
    if (listed && refreshSelected) {
      setLiveStatus('loading')
      setReadAttempt((value) => value + 1)
    }
  }

  const closeReview = () => {
    if (inFlightRef.current) return
    setReviewOpen(false)
    // Refresh after dismissing a confirmed receipt. The selected-account effect
    // cancels older reads; a detached post-swap read must never re-enable a ticket.
    if (txState === 'success') refreshMarkets(true)
    window.requestAnimationFrame(() => {
      if (reviewTrigger.current && !reviewTrigger.current.disabled) reviewTrigger.current.focus()
      else document.getElementById('board-title')?.focus()
    })
  }

  const resetTxState = () => {
    if (inFlightRef.current) return
    setTxState('idle')
    setTxMessage('')
    receiptSignature.current = null
    setFill(null)
  }
  const openReview = () => {
    if (!previewQuote || inFlightRef.current) return
    resetTxState()
    setReviewed({ quote: previewQuote, headline: selectedProbability, side, wallet: publicKey?.toBase58(), close: liveMarketEndTs })
    setQuoteChange(null)
    setReviewOpen(true)
  }
  const matchesWallet = Boolean(reviewed?.wallet && reviewed.wallet === publicKey?.toBase58())
  const connectFromReview = () => {
    if (inFlightRef.current) return
    setReviewOpen(false)
    setWalletPickerVisible(true)
  }
  const focusFunding = () => {
    setReviewOpen(false)
    window.requestAnimationFrame(() => {
      const button = document.querySelector<HTMLButtonElement>('.wallet-funding-claim')
      button?.focus()
      button?.scrollIntoView({ block: 'nearest' })
    })
  }
  const executeTrade = async () => {
    if (inFlightRef.current || knownShortfall || !canSign || !reviewed || reviewed.side !== side || !matchesWallet || !marketAddress || !publicKey || !signTransaction || !signAllTransactions) return
    // Keep focus inside review before React disables the submit control.
    reviewHeading.current?.focus({ preventScroll: true })
    lockTrade(true)
    setTxState('pending')
    setTxMessage('Refreshing the devnet market quote…')
    try {
      const assertApprovalContext = () => {
        if (!activeWallet.current?.equals(publicKey)) throw new Error('Wallet changed. Reopen the review before signing.')
        if (!reviewed.close || reviewed.close <= Math.floor(Date.now() / 1000)) throw new Error('The market closed during review. Nothing was submitted.')
        if (!currentTradeAllowed.current) throw new Error('The market could no longer be verified. Nothing was submitted.')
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
      const account = await readMarketAccount(connection, marketAddress).catch(() => null)
      if (!account || !marketTradeTerms(marketAddress, account) || account.endTs.toNumber() !== reviewed.close || !isOpenMarket(account, Math.floor(Date.now() / 1000))) {
        setLiveMarketAccount(null)
        setLiveStatus('fallback')
        throw new Error('The selected market could not be verified as open with the reviewed terms. No wallet request was sent. Close review and refresh the board.')
      }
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

    } catch (error) {
      setTxState('error')
      setTxMessage(error instanceof Error ? error.message : 'The devnet transaction was not completed.')
    } finally {
      lockTrade(false)
    }
  }

  return (
    <div className={page === 'home' ? 'app-shell landing-shell' : 'app-shell workspace-shell'}>
      <header className="topbar" inert={reviewOpen || undefined}>
        <a className="brand" href="#home" aria-label="Preflight home"><span className="brand-mark"><span /></span><span>preflight</span></a>
        <nav className="main-nav" aria-label="Main navigation">
          <a className={page === 'markets' ? 'nav-link active' : 'nav-link'} href="#markets" aria-current={page === 'markets' ? 'page' : undefined}>Markets</a>
          <a className={page === 'positions' ? 'nav-link active' : 'nav-link'} href="#positions" aria-current={page === 'positions' ? 'page' : undefined}>My positions</a>
          <a className="nav-link" href="#how-it-works" aria-current={route === '#how-it-works' ? 'location' : undefined} onClick={(event) => {
            if (route !== '#how-it-works' || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
            event.preventDefault()
            focusLandingGuide()
          }}>How it works</a>
        </nav>
        <div className="topbar-actions">
          <span className="network-chip">Solana devnet</span>
          {/* Preserve in-flight faucet verification when the landing hides the controls. */}
          <div hidden={page === 'home'}><WalletFunding disabled={tradeLocked} balanceState={balanceState} /></div>
        </div>
      </header>

      <main id="top" className="page-content" inert={reviewOpen || undefined}>
        {page === 'positions' ? <PositionsView /> : page === 'home' ? (
          <>
            <LandingHero />
            <LandingGuide />
          </>
        ) : (
          <>
            <div className="workspace-grid live-market-layout" id="markets">
              <MarketBoard state={board.state} selected={marketAddress} now={now} locked={tradeLocked} select={selectMarket} refresh={() => refreshMarkets()} />
              {usablePrice && terms && liveMarketEndTs ? (
                <aside className="trade-panel panel-surface live-ticket" aria-labelledby="trade-ticket-title">
                  <div className="panel-label-row"><span className="section-kicker">TRADE TICKET</span><span className="shield-label">● OPEN · DEVNET</span></div>
                  <h2 id="trade-ticket-title" tabIndex={-1}>{displayTitle}</h2>
                  <p className="trade-source"><a href={terms.sourceUrl} target="_blank" rel="noreferrer">{terms.label} ↗</a> · Closes {marketClose(liveMarketEndTs)}</p>
                  <p className="ticket-caption">Market headline prices</p>
                  <div className="choice-toggle">
                    <button type="button" disabled={tradeLocked} aria-pressed={side === 'yes'} className={side === 'yes' ? 'choice active yes' : 'choice'} onClick={() => { resetTxState(); setSide('yes') }}><span>YES</span><strong>{displayedProbability.toFixed(1)}¢</strong></button>
                    <button type="button" disabled={tradeLocked} aria-pressed={side === 'no'} className={side === 'no' ? 'choice active no' : 'choice'} onClick={() => { resetTxState(); setSide('no') }}><span>NO</span><strong>{(100 - displayedProbability).toFixed(1)}¢</strong></button>
                  </div>
                  <label className="amount-label" htmlFor="amount">Spend <span>mUSDC</span></label>
                  <div className="amount-field"><input disabled={tradeLocked} id="amount" type="text" inputMode="decimal" aria-invalid={!amountValid} aria-describedby={amountValid ? undefined : 'amount-error'} value={amount} onChange={(event) => { const next = event.target.value; if (/^\d*(\.\d{0,2})?$/.test(next)) { resetTxState(); setAmount(next) } }} /><span>mUSDC</span><button type="button" disabled={tradeLocked || maxAmount === null} onClick={() => { if (maxAmount !== null) { resetTxState(); setAmount(maxAmount) } }}>MAX</button></div>
                  {!amountValid && <p id="amount-error" className="input-error">Enter an amount between 0.01 and 1,000 mUSDC.</p>}
                  {amountValid && !previewQuote && <p className="input-error">No usable quote for that amount.</p>}
                  {knownShortfall && <div className="trade-funding-warning" role="status"><p>{fundingNotice(funding)}</p><button type="button" onClick={focusFunding}>Go to wallet funding ↑</button></div>}
                  <div className="quote-breakdown">
                    <div><span>Estimated shares</span><strong>{previewQuote ? `${(previewQuote.output / 1e6).toFixed(4)} ${side.toUpperCase()}` : '—'}</strong></div>
                    <div><span>Estimated effective price</span><strong>{previewQuote ? `${(100 * previewQuote.amountInMicro / previewQuote.output).toFixed(2)}¢` : '—'}</strong></div>
                    <div><span>Protocol fee</span><strong>2% included</strong></div>
                  </div>
                  <button ref={reviewTrigger} type="button" className="review-button" disabled={!previewQuote || tradeLocked} onClick={openReview}>Review trade <ArrowUpRight /></button>
                  <p className="panel-footnote">The market creator resolves the outcome manually.</p>
                </aside>
              ) : (
                <aside className="board-ticket-placeholder" aria-live="polite">
                  <p className="section-kicker">TRADE TICKET</p>
                  <h2>{!hasMarketQuery ? 'Choose a market' : !listed ? 'Market not available' : liveStatus === 'loading' || board.state.phase === 'loading' ? 'Checking the market' : 'Trading unavailable'}</h2>
                  <p>{!hasMarketQuery ? 'Select a row to get a live quote and review the trade.' : !listed ? 'This link does not point to a supported trading market. Select an open market from the board.' : liveStatus === 'loading' || board.state.phase === 'loading' ? 'Verifying the selected account on Solana devnet.' : 'The selected market is not verified as open and tradeable. Refresh the board to try again.'}</p>
                </aside>
              )}
            </div>
          </>
        )}
        <footer className="footer"><span>PRE-FLIGHT FOR PREDICTION MARKETS</span><span>Built on Solana · Powered by PREDICT pm-AMM</span><span>Devnet · Test assets only</span></footer>
      </main>

      {reviewOpen && reviewed && <div className="modal-backdrop" role="presentation" onClick={closeReview}>
        <div className="review-modal" role="dialog" aria-modal="true" aria-labelledby="review-title" aria-describedby="review-context" onClick={(event) => event.stopPropagation()} onKeyDown={(event) => {
          if (event.key === 'Escape') { event.preventDefault(); closeReview(); return }
          if (event.key !== 'Tab') return
          const elements = [...event.currentTarget.querySelectorAll<HTMLElement>('a[href], button:not(:disabled), summary')]
            .filter((element) => element.tagName === 'SUMMARY' || !element.closest('details:not([open])'))
          const first = elements[0]
          const last = elements.at(-1)
          const active = document.activeElement
          if (!first || !last || !elements.some((element) => element === active) || (event.shiftKey ? active === first : active === last)) {
            event.preventDefault()
            const target = event.shiftKey ? last : first
            target?.focus()
          }
        }}>
          <button type="button" className="close-modal" disabled={tradeLocked} onClick={closeReview} aria-label="Close review">×</button>
          <p className="section-kicker">FINAL CHECK · DEVNET</p><h2 id="review-title" ref={reviewHeading} tabIndex={-1}>Review your trade</h2>
          <p id="review-context" className="modal-copy">{displayTitle}</p>
          <ReviewTerms side={reviewed.side} headline={reviewed.headline} quote={reviewed.quote} close={reviewed.close ? marketClose(reviewed.close, true) : undefined}
            resolution={listed && resolutionAuthority && marketAddress ? { rule: listed.rule, source: listed.sourceUrl, authority: resolutionAuthority, market: marketAddress.toBase58() } : undefined} />
          {quoteChange && txState !== 'success' && <p className="tx-error" role="status">Quote worsened. No wallet request was sent. The new estimate ({(Math.floor(quoteChange.next) / 1e6).toFixed(6)}) is below your previous minimum ({(quoteChange.previous / 1e6).toFixed(6)}). Review the new minimum above before signing.</p>}
          {txState === 'pending' && <p className="modal-footnote" role="status">{txMessage}</p>}
          {txState === 'success' && <p className="tx-success">{fill ? <>Actual fill: {fill.spent} mUSDC spent · {fill.received} {reviewed.side.toUpperCase()} received.</> : 'Trade confirmed. See the receipt for the actual fill.'}</p>}
          {txState === 'success' && <p className="tx-success">Confirmed: <a href={`https://explorer.solana.com/tx/${txMessage}?cluster=devnet`} target="_blank" rel="noreferrer">view transaction ↗</a></p>}
          {txState === 'error' && <p className="tx-error">{txMessage}</p>}
          {knownShortfall && !tradeLocked && txState !== 'success' && <div className="trade-funding-warning" role="status"><p>{fundingNotice(funding)}</p><button type="button" onClick={focusFunding}>Go to wallet funding ↑</button></div>}
          {!connected && !tradeLocked && marketActive && txState !== 'success'
            ? <button type="button" className="review-button" onClick={connectFromReview}>Connect wallet <ArrowUpRight /></button>
            : <button type="button" className="review-button" disabled={!canSign || knownShortfall || !matchesWallet || tradeLocked || txState === 'success'} onClick={() => void executeTrade()}>{txState === 'pending' ? 'Working…' : txState === 'success' ? 'Trade confirmed' : !marketActive ? 'Market unavailable' : !matchesWallet ? 'Reopen review for this wallet' : knownShortfall ? 'Insufficient devnet balance' : quoteChange ? 'Accept updated quote and sign' : 'Sign on devnet'} <ArrowUpRight /></button>}
        </div>
      </div>}
    </div>
  )
}

export default App