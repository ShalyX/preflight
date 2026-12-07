import { getAssociatedTokenAddressSync, TOKEN_PROGRAM_ID, unpackAccount } from '@solana/spl-token'
import { useConnection, useWallet } from '@solana/wallet-adapter-react'
import type { Connection, PublicKey } from '@solana/web3.js'
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { USDC_MINT } from './pmAmm'

export type BalanceRead = { status: 'ready'; raw: bigint } | { status: 'error' }
export type DevnetBalances = { sol: BalanceRead; musdc: BalanceRead }
type BalanceConnection = Pick<Connection, 'getBalance' | 'getAccountInfo'>

export type DevnetBalanceState = {
  balances: DevnetBalances | null
  loading: boolean
  refresh: () => Promise<DevnetBalances | null>
}

/** Uses the app's devnet ConnectionProvider; raw balances are bigint (lamports and micro-mUSDC). */
export function useDevnetBalances(): DevnetBalanceState {
  const { connection } = useConnection()
  const { connected, publicKey } = useWallet()
  const owner = connected ? publicKey : null
  const scope = useMemo(() => ({ connection, owner }), [connection, owner])
  const active = useRef<{ scope: typeof scope | null; readId: number }>({ scope: null, readId: 0 })
  const [state, setState] = useState<{ scope: typeof scope; balances: DevnetBalances | null; loading: boolean } | null>(null)

  const refresh = useCallback(async () => {
    const current = active.current
    if (!scope.owner || current.scope !== scope) return null
    const id = ++current.readId
    setState((previous) => ({ scope, balances: previous?.scope === scope ? previous.balances : null, loading: true }))
    const balances = await readDevnetBalances(scope.connection, scope.owner)
    if (current.scope !== scope) return null
    if (id === current.readId) setState({ scope, balances, loading: false })
    return balances
  }, [scope])

  useLayoutEffect(() => {
    const current = active.current
    current.scope = scope
    return () => {
      current.scope = null
      current.readId++
    }
  }, [scope])

  useEffect(() => { void refresh() }, [refresh])

  return {
    balances: state?.scope === scope ? state.balances : null,
    loading: Boolean(owner && (state?.scope !== scope || state.loading)),
    refresh,
  }
}

export async function readDevnetBalances(connection: BalanceConnection, wallet: PublicKey): Promise<DevnetBalances> {
  const [sol, musdc] = await Promise.allSettled([
    (async () => {
      const lamports = await connection.getBalance(wallet, 'confirmed')
      if (!Number.isSafeInteger(lamports) || lamports < 0) throw new Error('Invalid lamport balance')
      return BigInt(lamports)
    })(),
    (async () => {
      const ata = getAssociatedTokenAddressSync(USDC_MINT, wallet, true)
      const info = await connection.getAccountInfo(ata, 'confirmed')
      if (info === null) return 0n
      const account = unpackAccount(ata, info, TOKEN_PROGRAM_ID)
      if (!account.owner.equals(wallet) || !account.mint.equals(USDC_MINT) || !account.isInitialized || account.isFrozen) {
        throw new Error('Invalid or unspendable collateral account')
      }
      return account.amount
    })(),
  ])
  const toBalance = (result: PromiseSettledResult<bigint>): BalanceRead => result.status === 'fulfilled'
    ? { status: 'ready', raw: result.value }
    : { status: 'error' }
  return { sol: toBalance(sol), musdc: toBalance(musdc) }
}

export function formatRawBalance(raw: bigint, decimals: number): string {
  if (decimals === 0) return raw.toString()
  const digits = raw.toString().padStart(decimals + 1, '0')
  const whole = digits.slice(0, -decimals)
  const fraction = digits.slice(-decimals).replace(/0+$/, '')
  return fraction ? `${whole}.${fraction}` : whole
}

const FAUCET_URL = 'https://pm-amm-devnet.vercel.app/api/faucet'

type FaucetResult = { status: 'accepted' } | { status: 'rate-limited' | 'error'; message: string }

async function readFaucetMessage(response: Response): Promise<string | undefined> {
  try {
    if (response.headers.get('content-type')?.startsWith('text/plain')) {
      return (await response.text()).trim().slice(0, 320) || undefined
    }
    const body = await response.json() as { error?: unknown; message?: unknown } | null
    return [body?.error, body?.message]
      .find((value): value is string => typeof value === 'string' && Boolean(value.trim()))?.trim().slice(0, 320)
  } catch {
    return undefined
  }
}

export async function requestFaucet(wallet: PublicKey, fetcher: typeof fetch = fetch, signal?: AbortSignal): Promise<FaucetResult> {
  try {
    const timeout = AbortSignal.timeout(15_000)
    const response = await fetcher(FAUCET_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ wallet: wallet.toBase58() }),
      credentials: 'omit',
      redirect: 'error',
      signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
    })
    if (response.ok) return { status: 'accepted' }
    const message = await readFaucetMessage(response)
    return response.status === 429
      ? { status: 'rate-limited', message: message ?? 'Daily faucet limit reached. Try again when the limit resets.' }
      : { status: 'error', message: message ?? `Faucet request failed (HTTP ${response.status}).` }
  } catch {
    return { status: 'error', message: 'Could not reach the PREDICT faucet. Refresh balances before trying again.' }
  }
}

type Verification = { status: 'credited'; musdcDelta: bigint } | { status: 'unchanged' | 'unverified' }

export async function verifyFaucetCredit(
  before: DevnetBalances | null,
  refresh: () => Promise<DevnetBalances | null>,
  wait: () => Promise<void> = () => new Promise((resolve) => setTimeout(resolve, 1_000)),
  signal?: AbortSignal,
): Promise<Verification> {
  for (let attempt = 0; attempt < 3; attempt++) {
    if (attempt > 0) await wait()
    if (signal?.aborted) break
    const after = await refresh()
    if (!after || before?.musdc.status !== 'ready') break
    if (after.musdc.status === 'ready') {
      const musdcDelta = after.musdc.raw - before.musdc.raw
      if (musdcDelta > 0n) return { status: 'credited', musdcDelta }
      if (attempt === 2) return { status: 'unchanged' }
    }
  }
  return { status: 'unverified' }
}
