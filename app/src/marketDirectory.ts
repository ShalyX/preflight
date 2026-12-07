import type { MarketAccount } from '@pm-amm/sdk'
import { Connection, PublicKey } from '@solana/web3.js'
import { createPmAmmClient, DEMO_MARKET_PDA, marketName, PROGRAM_ID, RPC_URL } from './pmAmm.ts'

// Curated devnet accounts. The SDK's fetchAllMarkets only filters by account size,
// not by deadline or limit; browsing this list needs one six-account read instead.
const directoryAddresses = [
  'DhFGat8avBXxyBJdgygh7BLGMsmswDS1GJbyf7Us2ayU',
  '8vnAVUNRCXFC8kjntmoWj9tDf4RvfnpjhmwJ8M4PnUZM',
  'BnL3uNdGcbcXaCngomtChbfTntK76F7CUFkQqPnZ3T5k',
  '5pv2Cjd9HodwUfroUUab6D8415C7ScoSFKHrRMJgHNmH',
  '3fdMMq22NpXDb788PrRDEfkeQjnCSZj3BwgbTNU4k6c9',
  '4DaHAucLQkvjbtCH9NH7GodaUqnFh3NbgvtRMATyca8J',
].map((address) => new PublicKey(address)).filter((address) => !address.equals(DEMO_MARKET_PDA))

const directoryConnection = new Connection(RPC_URL, {
  disableRetryOnRateLimit: true,
  fetch: (url, init) => fetch(url, { ...init, signal: AbortSignal.timeout(12_000) }),
})

export type DirectoryMarket = {
  address: string
  name: string
  closeAtMs: number | null
  resolved: boolean
}

export async function loadMarketDirectory(connection = directoryConnection) {
  const { program: { coder } } = createPmAmmClient(connection)
  const accounts = await connection.getMultipleAccountsInfo(directoryAddresses, 'confirmed')
  if (accounts.length !== directoryAddresses.length) throw new Error('Incomplete directory RPC response')

  const markets = accounts.flatMap((info, index): DirectoryMarket[] => {
    if (!info?.owner.equals(PROGRAM_ID) || info.executable) return []
    let market: MarketAccount
    try {
      market = coder.accounts.decode<MarketAccount>('market', info.data)
    } catch {
      return []
    }
    const closeAtMs = Number(market.endTs.toString()) * 1000
    return [{
      address: directoryAddresses[index].toBase58(),
      name: marketName(market),
      closeAtMs: closeAtMs > 0 && Number.isFinite(new Date(closeAtMs).valueOf()) ? closeAtMs : null,
      resolved: market.resolved,
    }]
  })
  return { markets, checkedAtMs: Date.now() }
}
