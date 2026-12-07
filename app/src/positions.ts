import { TOKEN_PROGRAM_ID, unpackAccount } from '@solana/spl-token'
import { Connection, PublicKey, type AccountInfo } from '@solana/web3.js'
import type { MarketAccount } from '@pm-amm/sdk'
import { createPmAmmClient, marketTradeTerms, marketName, PROGRAM_ID, RPC_URL, TRADABLE_MARKETS, USDC_MINT } from './pmAmm'

// Original trades can outlive the market used by the current demo.
const previousFixtures = [
  'GRe16PTzXSzFU8nWX3k1CJgR59H6frjTwwrTsBqk7tM7',
  'AqazjtDpznjUVwRTGf8vR96WMr2qBiSMbTVdnnJjXtdB',
  'AtVfQHXNrLa7R2CUczQ87cjcaTXWUCJZ8LLo1JEp3MVr',
  '3dRb5wd4ifJns12N5TAWQJnb9dGa6F8SftmfZqPDc962',
  'GNj3RZLkFSZZdX4uxCoFHie3ScQEpqQ8yerWM1fcPVZB',
  'HHboTRu8mdoJJLWqoB7Ztna6sUV9y2YX4fgvnYuc1jPq',
].map((address) => new PublicKey(address))

const positionConnection = new Connection(RPC_URL, {
  disableRetryOnRateLimit: true,
  fetch: (url, init) => fetch(url, { ...init, signal: AbortSignal.timeout(12_000) }),
})

type PositionMarket = { address: string; name: string; yesMint: string; noMint: string; endTs: number; resolved: boolean }
type OwnedToken = { owner: string; mint: string; amount: bigint }

export function isPositionMarketTracked(address: PublicKey, market: Parameters<typeof marketTradeTerms>[1] & object) {
  if (previousFixtures.some((fixture) => fixture.equals(address))) return market.collateralMint.equals(USDC_MINT)
  return marketTradeTerms(address, market) !== null
}

export function decodePositionTokens(accounts: readonly { pubkey: PublicKey; account: AccountInfo<Buffer> }[]): OwnedToken[] {
  try {
    return accounts.flatMap(({ pubkey, account }) => {
      const token = unpackAccount(pubkey, account, TOKEN_PROGRAM_ID)
      return token.isInitialized ? [{ owner: token.owner.toBase58(), mint: token.mint.toBase58(), amount: token.amount }] : []
    })
  } catch {
    throw new Error('Could not verify all wallet token balances')
  }
}

export function positionsFromWallet(markets: PositionMarket[], tokens: OwnedToken[], wallet: string) {
  const owned = new Map<string, bigint>()
  for (const token of tokens) {
    if (token.owner !== wallet || token.amount <= 0n) continue
    owned.set(token.mint, (owned.get(token.mint) ?? 0n) + token.amount)
  }
  return markets.map((market) => ({ ...market, yes: owned.get(market.yesMint) ?? 0n, no: owned.get(market.noMint) ?? 0n }))
    .filter(({ yes, no }) => yes > 0n || no > 0n)
}

export async function loadPositions(owner: PublicKey, connection = positionConnection) {
  const marketAddresses = [...new Map([...TRADABLE_MARKETS.map(({ address }) => address), ...previousFixtures]
    .map((address) => [address.toBase58(), address])).values()]
  const client = createPmAmmClient(connection)
  const [accounts, tokens] = await Promise.all([
    connection.getMultipleAccountsInfo(marketAddresses, 'confirmed'),
    connection.getTokenAccountsByOwner(owner, { programId: TOKEN_PROGRAM_ID }, 'confirmed'),
  ])
  if (accounts.length !== marketAddresses.length) throw new Error('Incomplete market response')
  const known = accounts.flatMap((account, i): PositionMarket[] => {
    if (!account || account.executable || !account.owner.equals(PROGRAM_ID)) return []
    try {
      const address = marketAddresses[i]
      const market = client.program.coder.accounts.decode<MarketAccount>('market', account.data)
      if (!isPositionMarketTracked(address, market) || !market.yesMint.equals(client.yesMint(address)) || !market.noMint.equals(client.noMint(address))) return []
      const endTs = market.endTs.toNumber()
      return [{ address: address.toBase58(), name: marketName(market), yesMint: market.yesMint.toBase58(), noMint: market.noMint.toBase58(), endTs, resolved: market.resolved }]
    } catch {
      return []
    }
  })
  if (!known.length) throw new Error('No tracked markets could be read')
  const holdings = decodePositionTokens(tokens.value)
  return { positions: positionsFromWallet(known, holdings, owner.toBase58()), checkedCount: known.length, totalCount: marketAddresses.length, checkedAt: Date.now() }
}
