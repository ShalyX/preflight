import { useEffect, useState } from 'react'
import type { Connection, PublicKey } from '@solana/web3.js'
import { createPmAmmClient, decodeMarketAccount, isOpenMarket, marketProbability, marketTradeTerms, TRADABLE_MARKETS, type TradableMarket } from './pmAmm'

type LiveRow = TradableMarket & { yesPrice: number; close: number }
export type BoardState = { phase: 'loading' | 'error' } | { phase: 'ready'; rows: LiveRow[]; unavailable?: number }
const format: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'UTC' }
const utc = new Intl.DateTimeFormat('en-GB', format)
const exactUtc = new Intl.DateTimeFormat('en-GB', { ...format, year: 'numeric', second: '2-digit' })
export const marketClose = (seconds: number, exact = false) => `${(exact ? exactUtc : utc).format(seconds * 1000)} UTC`

export function boardAllowsTrade(state: BoardState, address: PublicKey | null, close: number | null, now: number) {
  return state.phase === 'ready' && state.rows.some((row) => address?.equals(row.address) && row.close === close && row.close > now)
}

export async function readMarketBoard(connection: Connection): Promise<Extract<BoardState, { phase: 'ready' }>> {
  const client = createPmAmmClient(connection)
  const infos = await connection.getMultipleAccountsInfo(TRADABLE_MARKETS.map(({ address }) => address), 'confirmed')
  if (infos.length !== TRADABLE_MARKETS.length) throw new Error('Incomplete market response')
  const now = Math.floor(Date.now() / 1000)
  let unavailable = 0
  const rows = TRADABLE_MARKETS.flatMap((market, i): LiveRow[] => {
    try {
      const account = decodeMarketAccount(client, infos[i])
      if (!account || !marketTradeTerms(market.address, account)) throw new Error('Market account did not match')
      if (!isOpenMarket(account, now)) return []
      const yesPrice = marketProbability(account)
      if (!Number.isFinite(yesPrice) || yesPrice <= 0 || yesPrice >= 100) return []
      return [{ ...market, yesPrice, close: account.endTs.toNumber() }]
    } catch {
      unavailable += 1
      return []
    }
  }).sort((a, b) => a.close - b.close)
  if (unavailable === TRADABLE_MARKETS.length) throw new Error('No market accounts could be verified')
  return { phase: 'ready', rows, unavailable }
}

export function useMarketBoard(connection: Connection) {
  const [state, setState] = useState<BoardState>({ phase: 'loading' })
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    let cancelled = false
    let reading = false
    let timer: number | undefined
    const read = async () => {
      if (cancelled || reading) return
      window.clearTimeout(timer)
      reading = true
      try {
        const next = await readMarketBoard(connection)
        if (!cancelled) setState(next)
      } catch {
        if (!cancelled) setState({ phase: 'error' })
      } finally {
        reading = false
        if (!cancelled && !document.hidden) timer = window.setTimeout(read, 45_000)
      }
    }
    const onVisibility = () => {
      if (document.hidden) window.clearTimeout(timer)
      else void read()
    }
    document.addEventListener('visibilitychange', onVisibility)
    void read()
    return () => {
      cancelled = true
      window.clearTimeout(timer)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [connection, attempt])
  return { state, refresh: () => { setState({ phase: 'loading' }); setAttempt((value) => value + 1) } }
}
