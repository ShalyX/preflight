import { PublicKey } from '@solana/web3.js'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import { WalletFunding } from './WalletFunding.tsx'

const adapters = vi.hoisted(() => ({ useWallet: vi.fn(), setVisible: vi.fn() }))
vi.mock('@solana/wallet-adapter-react', () => ({ useWallet: adapters.useWallet, useConnection: vi.fn() }))
vi.mock('@solana/wallet-adapter-react-ui', () => ({ useWalletModal: () => ({ setVisible: adapters.setVisible }) }))

const publicKey = new PublicKey('GRe16PTzXSzFU8nWX3k1CJgR59H6frjTwwrTsBqk7tM7')
const balanceState = { balances: null, loading: false, refresh: vi.fn() }

describe('wallet funding header', () => {
  it('keeps faucet and connect controls visible before connecting', () => {
    adapters.useWallet.mockReturnValue({ connected: false, publicKey: null })
    const html = renderToStaticMarkup(<WalletFunding balanceState={balanceState} />)
    expect(html).toMatch(/<button[^>]*>[^]*?Claim faucet/)
    expect(html).toContain('Connect wallet')
  })

  it('shows confirmed SOL zero separately from an unavailable collateral balance', () => {
    adapters.useWallet.mockReturnValue({ connected: true, publicKey })
    const html = renderToStaticMarkup(<WalletFunding balanceState={{
      ...balanceState, balances: { sol: { status: 'ready', raw: 0n }, musdc: { status: 'error' } },
    }} />)
    expect(html).toContain('aria-expanded="false"')
    expect(html).toContain('<dt>Devnet SOL</dt><dd>0</dd>')
    expect(html).toContain('<dt>mUSDC</dt><dd>Unavailable</dd>')
    expect(html).toContain('Refresh balances')
    expect(html).toContain('Get devnet SOL')
    expect(html).toContain('Disconnect')
  })

  it('makes the claim button inert when disabled by the parent', () => {
    adapters.useWallet.mockReturnValue({ connected: true, publicKey })
    const html = renderToStaticMarkup(<WalletFunding balanceState={balanceState} disabled />)
    expect(html).toMatch(/<button[^>]*disabled=""[^>]*>[^]*?Claim faucet/)
  })
})
