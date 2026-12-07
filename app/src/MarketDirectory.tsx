import { useEffect, useId, useState } from 'react'
import type { PublicKey } from '@solana/web3.js'
import { loadMarketDirectory } from './marketDirectory.ts'
import './MarketDirectory.css'

type MarketDirectoryProps = {
  excludedMarketAddress?: PublicKey | string | null
}

type DirectoryState =
  | { phase: 'loading' | 'error' }
  | { phase: 'ready'; snapshot: Awaited<ReturnType<typeof loadMarketDirectory>> }

const utcDate = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'UTC' })

export function MarketDirectory({ excludedMarketAddress }: MarketDirectoryProps) {
  const headingId = useId()
  const [attempt, setAttempt] = useState(0)
  const [state, setState] = useState<DirectoryState>({ phase: 'loading' })

  useEffect(() => {
    let ignore = false
    loadMarketDirectory().then(
      (snapshot) => { if (!ignore) setState({ phase: 'ready', snapshot }) },
      () => { if (!ignore) setState({ phase: 'error' }) },
    )
    return () => { ignore = true }
  }, [attempt])

  const checkedAtMs = state.phase === 'ready' ? state.snapshot.checkedAtMs : null
  const markets = state.phase === 'ready'
    ? state.snapshot.markets.filter(({ address }) => address !== excludedMarketAddress?.toString())
    : []

  return (
    <section className="market-directory" aria-labelledby={headingId}>
      <header className="market-directory-header">
        <div>
          <span className="market-directory-tag">Solana devnet · Read-only</span>
          <h2 id={headingId}>More devnet markets</h2>
          <p>Browse a curated set of pm-AMM accounts. Resolution rules and oracle sources are unverified. Trading isn’t available here.</p>
        </div>
        <button
          type="button"
          disabled={state.phase === 'loading'}
          onClick={() => {
            setState({ phase: 'loading' })
            setAttempt((last) => last + 1)
          }}
        >
          {state.phase === 'error' ? 'Retry' : 'Refresh accounts'}
        </button>
      </header>

      {state.phase === 'loading' && <p className="market-directory-notice" role="status">Reading pm-AMM accounts from Solana devnet…</p>}
      {state.phase === 'error' && <p className="market-directory-notice" role="alert">Couldn’t read these accounts from devnet. Try again in a moment.</p>}
      {state.phase === 'ready' && markets.length === 0 && (
        <p className="market-directory-notice" role="status">No additional accounts in this curated set were available to display.</p>
      )}
      {checkedAtMs !== null && markets.length > 0 && (
        <>
          <p className="market-directory-check" role="status">
            Last checked <time dateTime={new Date(checkedAtMs).toISOString()}>{utcDate.format(checkedAtMs)} UTC</time>
          </p>
          <ul className="market-directory-list">
            {markets.map(({ address, name, closeAtMs, resolved }) => (
              <li key={address}>
                <p className="market-directory-tag">Read-only · {resolved ? 'Resolved on-chain' : closeAtMs !== null && closeAtMs <= checkedAtMs ? 'Deadline passed' : 'Unresolved'}</p>
                <h3>{name}</h3>
                <p className="market-directory-deadline">
                  {closeAtMs === null ? 'On-chain deadline unavailable' : (
                    <>On-chain deadline: <time dateTime={new Date(closeAtMs).toISOString()}>{utcDate.format(closeAtMs)} UTC</time></>
                  )}
                </p>
                <a
                  href={`https://explorer.solana.com/address/${address}?cluster=devnet`}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`View on Solana Explorer: account ${address} (opens in a new tab)`}
                >
                  View on Solana Explorer ↗
                </a>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  )
}

export default MarketDirectory
