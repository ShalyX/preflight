import { useEffect, useId, useState } from 'react'
import { useWallet } from '@solana/wallet-adapter-react'
import { useWalletModal } from '@solana/wallet-adapter-react-ui'
import { PublicKey } from '@solana/web3.js'
import { loadPositions } from './positions'
import { formatRawBalance } from './walletFunding'
import './PositionsView.css'

type Snapshot = Awaited<ReturnType<typeof loadPositions>>
type ViewState = { status: 'loading' | 'error' } | { status: 'ready'; snapshot: Snapshot }

export function PositionsView() {
  const { connected, publicKey } = useWallet()
  const { setVisible } = useWalletModal()
  return (
    <section className="positions-page" aria-labelledby="positions-title">
      <header className="markets-heading positions-heading">
        <p className="section-kicker">ON-CHAIN HOLDINGS · SOLANA DEVNET</p>
        <h1 id="positions-title">My positions</h1>
        <p>See the YES and NO shares this wallet holds across tracked Preflight markets, including closed markets. This is not a network-wide portfolio.</p>
      </header>
      {connected && publicKey ? <WalletPositions key={publicKey.toBase58()} owner={publicKey.toBase58()} /> : (
        <div className="position-empty panel-surface">
          <p className="position-state">Wallet not connected</p>
          <h2>Connect a devnet wallet</h2>
          <p>Use the same address that holds your shares. A Burner Wallet may use a different address after a reload.</p>
          <button className="position-action position-primary" type="button" onClick={() => setVisible(true)}>Connect wallet <span aria-hidden="true">↗</span></button>
          <a className="position-browse" href="#markets">Browse markets without a wallet</a>
        </div>
      )}
    </section>
  )
}

function WalletPositions({ owner }: { owner: string }) {
  const [revision, setRevision] = useState(0)
  const [state, setState] = useState<ViewState>({ status: 'loading' })
  const statusId = useId()
  useEffect(() => {
    let ignore = false
    loadPositions(new PublicKey(owner)).then(
      (snapshot) => { if (!ignore) setState({ status: 'ready', snapshot }) },
      () => { if (!ignore) setState({ status: 'error' }) },
    )
    return () => { ignore = true }
  }, [owner, revision])
  const refresh = () => {
    setState({ status: 'loading' })
    setRevision((value) => value + 1)
  }

  return <PositionsLedger state={state} owner={owner} statusId={statusId} refresh={refresh} />
}

export function PositionsLedger({ state, owner, statusId, refresh }: { state: ViewState; owner: string; statusId: string; refresh: () => void }) {
  const snapshot = state.status === 'ready' ? state.snapshot : null
  const now = snapshot ? Math.floor(snapshot.checkedAt / 1000) : 0
  return (
    <>
      <div className="position-toolbar">
        <a href={`https://explorer.solana.com/address/${owner}?cluster=devnet`} target="_blank" rel="noreferrer" title={owner}>Wallet {owner.slice(0, 8)}…{owner.slice(-8)} ↗</a>
        <button type="button" className="position-action" onClick={refresh} disabled={state.status === 'loading'} aria-describedby={statusId}>Refresh positions</button>
      </div>
      <p className="position-status" id={statusId} role={state.status === 'error' ? 'alert' : 'status'}>
        {state.status === 'loading' ? 'Reading on-chain token balances…' : state.status === 'error' ? 'Could not check positions on devnet. Refresh to try again.' : snapshot && `${snapshot.checkedCount < snapshot.totalCount ? 'Partial read. ' : ''}Read ${snapshot.checkedCount} of ${snapshot.totalCount} tracked markets. Last checked ${new Date(snapshot.checkedAt).toLocaleTimeString()}.`}
      </p>
      {snapshot && snapshot.positions.length === 0 && (
        <div className="position-empty panel-surface">
          <p className="position-state">{snapshot.checkedCount === snapshot.totalCount ? 'No holdings' : 'Incomplete read'}</p>
          <h2>{snapshot.checkedCount === snapshot.totalCount ? 'No positions in the tracked markets' : 'No positions found in the markets we could read'}</h2>
          <p>This wallet doesn’t hold YES or NO tokens in the markets checked.</p>
          <a className="position-action position-primary" href="#markets">Explore markets <span aria-hidden="true">↗</span></a>
        </div>
      )}
      {snapshot && snapshot.positions.length > 0 && <div className="positions-ledger panel-surface">
        <div className="positions-ledger-caption"><span>{snapshot.positions.length} {snapshot.positions.length === 1 ? 'holding' : 'holdings'}</span><span>On-chain shares</span></div>
        <ul className="position-list" role="list">
        {snapshot.positions.map((position) => (
          <li key={position.address}>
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
        </ul>
      </div>}
    </>
  )
}
