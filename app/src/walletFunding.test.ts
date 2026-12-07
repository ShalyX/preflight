import { AccountLayout, getAssociatedTokenAddressSync, TOKEN_PROGRAM_ID } from '@solana/spl-token'
import { PublicKey } from '@solana/web3.js'
import { describe, expect, it, vi } from 'vitest'
import { USDC_MINT } from './pmAmm'
import { formatRawBalance, readDevnetBalances, requestFaucet, verifyFaucetCredit } from './walletFunding.ts'
import type { DevnetBalances } from './walletFunding.ts'

const wallet = new PublicKey('GRe16PTzXSzFU8nWX3k1CJgR59H6frjTwwrTsBqk7tM7')
const rawMusdc = 9_007_199_254_740_993n

function rpc() {
  const data = Buffer.alloc(AccountLayout.span)
  AccountLayout.encode({
    mint: USDC_MINT, owner: wallet, amount: rawMusdc, state: 1,
    delegateOption: 0, delegate: PublicKey.default, isNativeOption: 0, isNative: 0n,
    delegatedAmount: 0n, closeAuthorityOption: 0, closeAuthority: PublicKey.default,
  }, data)
  return {
    getBalance: vi.fn().mockResolvedValue(1_123_456_789),
    getAccountInfo: vi.fn().mockResolvedValue({
      data, owner: TOKEN_PROGRAM_ID, executable: false, lamports: 2_039_280,
    }),
  }
}

describe('devnet wallet balances', () => {
  it('reads confirmed SOL and the exact mUSDC ATA in raw units', async () => {
    const connection = rpc()
    const balances = await readDevnetBalances(connection, wallet)
    expect(connection.getBalance).toHaveBeenCalledWith(wallet, 'confirmed')
    expect(connection.getAccountInfo).toHaveBeenCalledWith(getAssociatedTokenAddressSync(USDC_MINT, wallet, true), 'confirmed')
    expect(balances).toEqual({
      sol: { status: 'ready', raw: 1_123_456_789n },
      musdc: { status: 'ready', raw: rawMusdc },
    })
  })

  it('treats a missing ATA as a known zero balance', async () => {
    const connection = rpc()
    connection.getAccountInfo.mockResolvedValue(null)
    expect((await readDevnetBalances(connection, wallet)).musdc).toEqual({ status: 'ready', raw: 0n })
  })

  it('keeps mUSDC available when the SOL RPC read fails', async () => {
    const connection = rpc()
    connection.getBalance.mockRejectedValue(new Error('RPC unavailable'))
    expect(await readDevnetBalances(connection, wallet)).toEqual({
      sol: { status: 'error' }, musdc: { status: 'ready', raw: rawMusdc },
    })
  })

  it('does not confuse a failed ATA read with zero', async () => {
    const connection = rpc()
    connection.getAccountInfo.mockRejectedValue(new Error('RPC unavailable'))
    expect((await readDevnetBalances(connection, wallet)).musdc).toEqual({ status: 'error' })
  })

  it('does not label an actual SOL zero as an RPC error', async () => {
    const connection = rpc()
    connection.getBalance.mockResolvedValue(0)
    expect((await readDevnetBalances(connection, wallet)).sol).toEqual({ status: 'ready', raw: 0n })
  })

  it('rejects an unsafe integer when converting RPC lamports to bigint', async () => {
    const connection = rpc()
    connection.getBalance.mockResolvedValue(9_007_199_254_740_992)
    expect((await readDevnetBalances(connection, wallet)).sol).toEqual({ status: 'error' })
  })

  it('formats raw units without losing bigint precision or hiding a nonzero balance', () => {
    expect(formatRawBalance(rawMusdc, 6)).toBe('9007199254.740993')
    expect(formatRawBalance(1n, 9)).toBe('0.000000001')
    expect(formatRawBalance(10_500_000n, 6)).toBe('10.5')
    expect(formatRawBalance(0n, 6)).toBe('0')
  })

  it('does not report an account owned by another program as spendable', async () => {
    const connection = rpc()
    const account = await connection.getAccountInfo()
    connection.getAccountInfo.mockResolvedValue({ ...account, owner: PublicKey.default })
    expect((await readDevnetBalances(connection, wallet)).musdc).toEqual({ status: 'error' })
  })
})

describe('PREDICT devnet faucet', () => {
  it('posts only the public address to the official devnet endpoint', async () => {
    const fetcher = vi.fn().mockResolvedValue(Response.json({ signature: 'unverified', sol: 0 }))
    expect(await requestFaucet(wallet, fetcher)).toEqual({ status: 'accepted' })
    expect(fetcher).toHaveBeenCalledExactlyOnceWith('https://pm-amm-devnet.vercel.app/api/faucet', expect.objectContaining({
      method: 'POST', headers: { 'Content-Type': 'application/json' }, redirect: 'error',
      body: JSON.stringify({ wallet: wallet.toBase58() }),
    }))
  })

  it('returns the server daily cap message as text', async () => {
    const text = 'Daily cap reached <strong>until tomorrow</strong>'
    const fetcher = vi.fn().mockResolvedValue(Response.json({ error: text }, { status: 429 }))
    expect(await requestFaucet(wallet, fetcher)).toEqual({ status: 'rate-limited', message: text })
  })

  it('supplies a daily cap message when the 429 is empty', async () => {
    const fetcher = vi.fn().mockResolvedValue(new Response(null, { status: 429 }))
    expect(await requestFaucet(wallet, fetcher)).toEqual({ status: 'rate-limited', message: expect.stringMatching(/daily.*limit/i) })
  })

  it('surfaces a non-OK response even if a signature is present', async () => {
    const fetcher = vi.fn().mockResolvedValue(Response.json({ message: 'Faucet unavailable', signature: 'no-credit' }, { status: 503 }))
    expect(await requestFaucet(wallet, fetcher)).toEqual({ status: 'error', message: 'Faucet unavailable' })
  })

  it('returns a retryable error when the network request rejects', async () => {
    const fetcher = vi.fn().mockRejectedValue(new TypeError('Failed to fetch'))
    expect(await requestFaucet(wallet, fetcher)).toEqual({ status: 'error', message: expect.stringMatching(/could not reach/i) })
  })
})

function snapshot(musdc: DevnetBalances['musdc'], sol = 0n): DevnetBalances {
  return { sol: { status: 'ready', raw: sol }, musdc }
}

describe('on-chain faucet verification', () => {
  const before = snapshot({ status: 'ready', raw: rawMusdc })

  it('waits for an on-chain mUSDC increase with exact bigint deltas', async () => {
    const refresh = vi.fn().mockResolvedValueOnce(before).mockResolvedValue(snapshot({ status: 'ready', raw: rawMusdc + 1n }))
    const wait = vi.fn().mockResolvedValue(undefined)
    expect(await verifyFaucetCredit(before, refresh, wait)).toEqual({ status: 'credited', musdcDelta: 1n })
    expect(refresh).toHaveBeenCalledTimes(2)
  })

  it('does not claim mUSDC was credited if only SOL changed', async () => {
    const refresh = vi.fn().mockResolvedValue(snapshot(before.musdc, 1n))
    expect(await verifyFaucetCredit(before, refresh, async () => {})).toEqual({ status: 'unchanged' })
    expect(refresh).toHaveBeenCalledTimes(3)
  })

  it('does not treat an RPC failure as a confirmed zero balance', async () => {
    const refresh = vi.fn().mockResolvedValue(snapshot({ status: 'error' }))
    expect(await verifyFaucetCredit(before, refresh, async () => {})).toEqual({ status: 'unverified' })
  })

  it('does not attribute an existing balance to a claim when the baseline read failed', async () => {
    const refresh = vi.fn().mockResolvedValue(before)
    expect(await verifyFaucetCredit(snapshot({ status: 'error' }), refresh, async () => {})).toEqual({ status: 'unverified' })
  })
})
