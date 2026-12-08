import type { PublicKey } from '@solana/web3.js'
import { marketClose, type BoardState } from './liveMarkets'
import './MarketBoard.css'

export function MarketBoard({ state, selected, now, locked, select, refresh }: {
  state: BoardState; selected: PublicKey | null; now: number; locked: boolean; select: (address: PublicKey) => void; refresh: () => void
}) {
  const rows = state.phase === 'ready' ? state.rows.filter(({ close }) => close > now) : []
  return (
    <section className="live-board" aria-labelledby="board-title">
      <header className="live-board-header">
        <div><p className="section-kicker">PREDICT PM-AMM · SOLANA DEVNET</p><h1 id="board-title" tabIndex={-1}>Market Board</h1></div>
        <button type="button" className="board-refresh" disabled={locked || state.phase === 'loading'} onClick={refresh}>{state.phase === 'error' ? 'Retry' : 'Refresh'}</button>
      </header>
      <p className="board-intro">Compare open markets by headline price and closing time. Select one to price your order.</p>
      <div className="board-surface">
        <div className="board-ledger-caption">
          <span>{rows.length > 0 ? `${rows.length} open ${rows.length === 1 ? 'market' : 'markets'}` : 'Supported markets'}</span>
          <span>By closing time</span>
        </div>
        {rows.length > 0 && <div className="board-labels" aria-hidden="true"><span>Market</span><span>Headline prices</span><span>Closes</span></div>}
        {state.phase === 'loading' && <p className="board-status" role="status">Checking market accounts on Solana devnet…</p>}
        {state.phase === 'error' && <p className="board-status" role="alert">Could not verify open markets. Retry the devnet read.</p>}
        {state.phase === 'ready' && rows.length === 0 && <p className="board-status" role="status">{state.unavailable ? 'No open markets verified. Some accounts could not be read.' : 'No open markets in the supported catalog right now.'}</p>}
        {rows.length > 0 && <ul className="board-list" role="list">{rows.map(({ address, title, label, close, yesPrice }) => (
          <li key={address.toBase58()}><button className="board-row" type="button" data-market-address={address.toBase58()} aria-pressed={selected?.equals(address) ?? false} disabled={locked} onClick={() => select(address)}>
            <span className="board-name"><small>{label}</small><strong>{title}</strong></span>
            <span className="board-prices"><span><small>YES</small> {yesPrice.toFixed(1)}¢</span><span><small>NO</small> {(100 - yesPrice).toFixed(1)}¢</span></span>
            <time dateTime={new Date(close * 1000).toISOString()}>{marketClose(close)}</time>
          </button></li>
        ))}</ul>}
      </div>
      {state.phase === 'ready' && rows.length > 0 && <p className="board-note">{state.unavailable ? 'Some accounts could not be verified. ' : ''}Headline prices are not order quotes. The ticket estimates shares and price for the amount you enter.</p>}
    </section>
  )
}
