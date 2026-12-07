import { useEffect, useId, useState } from 'react'
import { useWallet } from '@solana/wallet-adapter-react'
import { useWalletModal } from '@solana/wallet-adapter-react-ui'
import { PublicKey } from '@solana/web3.js'
import { loadPositions } from './positions'
import { formatRawBalance } from './walletFunding'
import './PositionsView.css'

type Snapshot = Awaited<ReturnType<typeof loadPositions>>
type ViewState = { status: 'loading' | 'error' } | { status: 'ready'; snapshot: Snapshot }

export function PositionsView({ marketAddress }: { marketAddress: PublicKey | null }) {
  const { connected, publicKey } = useWallet()
  const { setVisible } = useWalletModal()
  return (
    <section className="positions-page" aria-labelledby="positions-title">
      <header className="markets-heading">
        <p className="section-kicker">SOLANA DEVNET · PORTFOLIO</p>
        <h1 id="positions-title">My positions.</h1>
        <p>On-chain YES and NO balances for this wallet across the current and previous Preflight markets. This is not a network-wide portfolio.</p>
      </header>
      {connected && publicKey ? <WalletPositions key={`${publicKey.toBase58()}:${marketAddress?.toBase58() ?? ''}`} owner={publicKey.toBase58()} selected={marketAddress} /> : (
        <div className="position-empty panel-surface">
          <h2>Connect a devnet wallet</h2>
          <p>Positions are tied to the wallet that holds the tokens. Reconnecting or reloading a Burner Wallet may give you a new address.</p>
          <button className="position-action" type="button" onClick={() => setVisible(true)}>Connect wallet ↗</button>
        </div>
      )}
    </section>
  )
}

function WalletPositions({ owner, selected }: { owner: string; selected: PublicKey | null }) {
  const [revision, setRevision] = useState(0)
  const [state, setState] = useState<ViewState>({ status: 'loading' })
  const statusId = useId()
  useEffect(() => {
    let ignore = false
    loadPositions(new PublicKey(owner), selected).then(
      (snapshot) => { if (!ignore) setState({ status: 'ready', snapshot }) },
      () => { if (!ignore) setState({ status: 'error' }) },
    )
    return () => { ignore = true }
  }, [owner, selected, revision])
  const refresh = () => {
    setState({ status: 'loading' })
    setRevision((value) => value + 1)
  }
  const snapshot = state.status === 'ready' ? state.snapshot : null
  const now = snapshot ? Math.floor(snapshot.checkedAt / 1000) : 0
  return (
    <>
      <div className="position-toolbar">
        <a href={`https://explorer.solana.com/address/${owner}?cluster=devnet`} target="_blank" rel="noreferrer" title={owner}>Wallet {owner.slice(0, 8)}…{owner.slice(-8)} ↗</a>
        <button type="button" className="position-action" onClick={refresh} disabled={state.status === 'loading'} aria-describedby={statusId}>Refresh positions</button>
      </div>
      <p className="position-status" id={statusId} role="status">
        {state.status === 'loading' ? 'Reading on-chain token balances…' : state.status === 'error' ? 'Could not check positions on devnet. Refresh to try again.' : snapshot && `Read ${snapshot.checkedCount} of ${snapshot.totalCount} tracked markets. Last checked ${new Date(snapshot.checkedAt).toLocaleTimeString()}.`}
      </p>
      {snapshot && snapshot.positions.length === 0 && (
        <div className="position-empty panel-surface">
          <h2>{snapshot.checkedCount === snapshot.totalCount ? 'No positions in the tracked markets' : 'No positions found in the markets we could read'}</h2>
          <p>This wallet doesn’t hold YES or NO tokens in the markets checked.</p>
          <a className="hero-primary" href="#markets">Explore markets ↗</a>
        </div>
      )}
      {snapshot && snapshot.positions.length > 0 && <ul className="position-list">
        {snapshot.positions.map((position) => (
          <li key={position.address} className="panel-surface">
            <div>
              <p className="section-kicker">{position.resolved ? 'RESOLVED ON-CHAIN' : position.endTs <= now ? 'CLOSED · AWAITING RESOLUTION' : 'OPEN'}</p>
              <h2>{position.name}</h2>
              <a href={`https://explorer.solana.com/address/${position.address}?cluster=devnet`} target="_blank" rel="noreferrer">View market on Explorer ↗</a>
            </div>
            <dl className="position-numbers">
              <div><dt>YES shares</dt><dd>{formatRawBalance(position.yes, 6)}</dd></div>
              <div><dt>NO shares</dt><dd>{formatRawBalance(position.no, 6)}</dd></div>
            </dl>
          </li>
        ))}
      </ul>}
    </>
  )
}
