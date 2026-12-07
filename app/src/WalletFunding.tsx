import { useWallet } from '@solana/wallet-adapter-react'
import { useWalletModal } from '@solana/wallet-adapter-react-ui'
import type { PublicKey } from '@solana/web3.js'
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { formatRawBalance, requestFaucet, useDevnetBalances, verifyFaucetCredit } from './walletFunding.ts'
import type { BalanceRead, DevnetBalanceState } from './walletFunding.ts'
import './WalletFunding.css'

type FundingProps = { disabled?: boolean; balanceState?: DevnetBalanceState }

export function WalletFunding({ disabled = false, balanceState }: FundingProps) {
  return balanceState
    ? <FundingWithWallet disabled={disabled} balanceState={balanceState} />
    : <FundingWithOwnBalances disabled={disabled} />
}

function FundingWithOwnBalances({ disabled }: { disabled: boolean }) {
  const balanceState = useDevnetBalances()
  return <FundingWithWallet disabled={disabled} balanceState={balanceState} />
}

function FundingWithWallet({ disabled, balanceState }: Required<FundingProps>) {
  const { connected, publicKey, disconnect, connecting, disconnecting } = useWallet()
  const { setVisible } = useWalletModal()
  const wallet = connected ? publicKey : null
  return <FundingControls key={wallet?.toBase58() ?? 'disconnected'} wallet={wallet}
    disabled={Boolean(disabled || connecting || disconnecting)} balanceState={balanceState}
    connect={() => setVisible(true)} disconnect={disconnect} />
}

type Notice = { kind: 'info' | 'success' | 'warning'; text: string }

function balanceText(balance: BalanceRead | undefined, decimals: number) {
  if (!balance) return 'Checking…'
  return balance.status === 'ready' ? formatRawBalance(balance.raw, decimals) : 'Unavailable'
}

function FundingControls({ wallet, disabled, balanceState, connect, disconnect }: Required<FundingProps> & {
  wallet: PublicKey | null
  connect: () => void
  disconnect: () => Promise<void>
}) {
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState<Notice | null>(null)
  const lifetime = useRef({ operation: null as AbortController | null })
  const root = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const panelId = useId()
  const { balances, loading, refresh } = balanceState
  const address = wallet?.toBase58()

  useLayoutEffect(() => {
    const current = lifetime.current
    return () => { current.operation?.abort() }
  }, [])
  useEffect(() => {
    if (!open) return
    const outside = (event: PointerEvent) => {
      if (event.target instanceof Node && !root.current?.contains(event.target)) setOpen(false)
    }
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false)
        if (event.target instanceof Node && root.current?.contains(event.target)) trigger.current?.focus()
      }
    }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('keydown', escape)
    }
  }, [open])

  async function claim() {
    if (disabled || lifetime.current.operation) return
    if (!wallet) { connect(); return }
    const controller = new AbortController()
    lifetime.current.operation = controller
    setOpen(true)
    setBusy(true)
    setNotice({ kind: 'info', text: 'Preparing PREDICT devnet faucet claim…' })
    try {
      const before = await refresh()
      if (controller.signal.aborted) return
      setNotice({ kind: 'info', text: 'Requesting devnet mUSDC…' })
      const result = await requestFaucet(wallet, undefined, controller.signal)
      if (controller.signal.aborted) return
      if (result.status !== 'accepted') {
        setNotice({ kind: 'warning', text: result.message })
        return
      }
      setNotice({ kind: 'info', text: 'Claim accepted. Checking the balance on devnet…' })
      const verification = await verifyFaucetCredit(before, refresh, undefined, controller.signal)
      if (controller.signal.aborted) return
      if (verification.status === 'credited') {
        setNotice({ kind: 'success', text: `On-chain balance increased by ${formatRawBalance(verification.musdcDelta, 6)} mUSDC.` })
      } else {
        const text = verification.status === 'unchanged' ? 'No on-chain mUSDC increase detected yet.' : 'Could not verify the claim on devnet.'
        setNotice({ kind: 'warning', text: `${text} Refresh balances to check again.` })
      }
    } catch {
      if (!controller.signal.aborted) setNotice({ kind: 'warning', text: 'Could not check the claim. Refresh balances before trying again.' })
    } finally {
      lifetime.current.operation = null
      if (!controller.signal.aborted) setBusy(false)
    }
  }

  async function copyAddress() {
    if (!address) return
    try {
      await navigator.clipboard.writeText(address)
      setNotice({ kind: 'info', text: 'Public wallet address copied.' })
    } catch {
      setNotice({ kind: 'warning', text: 'Clipboard unavailable. Select and copy the public address above.' })
    }
  }

  return (
    <div className="wallet-funding" ref={root}>
      <button type="button" className="wallet-funding-claim" disabled={disabled || busy} onClick={() => void claim()} title="Claim mock collateral from the PREDICT devnet faucet">
        <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
          <path d="M8 2v8m-3-3 3 3 3-3M3 11v3h10v-3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        {busy ? 'Claiming…' : 'Claim faucet'}
      </button>
      <button type="button" className="wallet-funding-trigger" ref={trigger} disabled={disabled && !wallet}
        aria-expanded={wallet ? open : undefined} aria-controls={wallet ? panelId : undefined}
        title={address} onClick={() => wallet ? setOpen(!open) : connect()}>
        <span className="wallet-funding-orb" aria-hidden="true" />
        {address ? `${address.slice(0, 4)}…${address.slice(-4)}` : 'Connect wallet'}
        {wallet && <svg width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" aria-hidden="true"><path d="m2 4 3 3 3-3" /></svg>}
      </button>
      {wallet && <section className="wallet-funding-panel" id={panelId} aria-labelledby={`${panelId}-title`} hidden={!open}>
        <h2 id={`${panelId}-title`}>Devnet wallet</h2>
        <code className="wallet-funding-address">{address}</code>
        <dl className="wallet-funding-balances">
          <div><dt>Devnet SOL</dt><dd>{balanceText(balances?.sol, 9)}</dd></div>
          <div><dt>mUSDC</dt><dd>{balanceText(balances?.musdc, 6)}</dd></div>
        </dl>
        <p className="wallet-funding-notice" role="status" data-kind={notice?.kind}>{notice?.text}</p>
        <div className="wallet-funding-actions">
          <button type="button" disabled={busy || loading} onClick={() => void refresh()}>{loading ? 'Refreshing…' : 'Refresh balances'}</button>
          <a href="https://faucet.solana.com/" target="_blank" rel="noreferrer">Get devnet SOL</a>
          <button type="button" onClick={() => void copyAddress()}>Copy address</button>
          <button type="button" disabled={disabled || busy} onClick={() => void disconnect().catch(() => {
            setNotice({ kind: 'warning', text: 'Could not disconnect the wallet. Try again.' })
          })}>Disconnect</button>
        </div>
      </section>}
    </div>
  )
}
