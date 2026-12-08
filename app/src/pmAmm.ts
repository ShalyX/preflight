import { AnchorProvider } from '@anchor-lang/core'
import { deriveMarketPda, deriveMarketVault, deriveNoMint, deriveYesMint, PmAmmClient, type MarketAccount } from '@pm-amm/sdk'
import { estimateSwapOutput, i80f48ToNumber, priceFromReserves } from '@pm-amm/sdk/math'
import { PublicKey, type Connection } from '@solana/web3.js'

export const RPC_URL = 'https://api.devnet.solana.com'
export const PROGRAM_ID = new PublicKey('GV1FMGHRYBjQLaghE5fnGuYCuCcpdt3GD5xEX3TwN16y')
export const USDC_MINT = new PublicKey('3WQ8hCqTNwjrh8WzE2XyoZoUrd1miPcwWfMkmFPUMEWZ')
const deadlineAuthority = new PublicKey('8EJdrvnfQiCpEELtAcLEX19Gdvkj2Db47egQH3SChYtn')
const deadlineRule = 'YES if the linked GitHub item is closed at the on-chain deadline; NO if it is open. Later changes do not count.'

export type TradableMarket = { address: PublicKey; authority: PublicKey; expectedName: string; title: string; label: string; sourceUrl: string; rule: string }

export const TRADABLE_MARKETS: readonly TradableMarket[] = [
  {
    address: new PublicKey('EUwWTh6xj8CwhRZ643BQaiTvFDxtJDZHdfWzjufTX4jS'),
    authority: deadlineAuthority,
    expectedName: 'deadline:xShadowxIQ/deadline-markets#2',
    title: 'Will Deadline’s dispute-protected resolution issue close?',
    label: 'Deadline #2',
    sourceUrl: 'https://github.com/xShadowxIQ/deadline-markets/issues/2',
    rule: deadlineRule,
  },
  {
    address: new PublicKey('6uBSAd3EGoRmFF1FjR1hG1tagXcAPYPT57sXM5SHh8pf'),
    authority: deadlineAuthority,
    expectedName: 'deadline:sparkfun-labs/pm-amm#12',
    title: 'Will PREDICT’s liquidity compute-limit issue close?',
    label: 'PREDICT pm-AMM #12',
    sourceUrl: 'https://github.com/sparkfun-labs/pm-amm/issues/12',
    rule: deadlineRule,
  },
  {
    address: new PublicKey('BG9ow8DBNrzuoh6kBuzccguxp5bZPuwDnN2dPFJMY3NZ'),
    authority: deadlineAuthority,
    expectedName: 'deadline:solana-foundation/solana-improvement-documents#747',
    title: 'Will Solana SIMD #747 close?',
    label: 'Solana SIMD #747',
    sourceUrl: 'https://github.com/solana-foundation/solana-improvement-documents/issues/747',
    rule: deadlineRule,
  },
  {
    address: new PublicKey('PWb2FV14mJAF9YnKkmpNHfko19vCAgh8eyqVDi8fodK'),
    authority: new PublicKey('42iuN6HVJi7iwiNKQbc2EDjdvwuyG9K1eQ6THV1r4avH'),
    expectedName: 'Fed target range upper bound <= 3.75% after Dec 2026 FOMC',
    title: 'Will the Fed’s target range top out at 3.75% or less?',
    label: 'MACRO · DECEMBER FOMC',
    sourceUrl: 'https://www.federalreserve.gov/newsevents/2026-December.htm',
    rule: 'YES if the upper bound of the federal funds target range after the December 2026 FOMC meeting is 3.75% or lower.',
  },
  {
    address: new PublicKey('3dvdFQWxdGscAx2YTFTXDJWcxXPyy62cAqC8P4pCfKXL'),
    authority: new PublicKey('8idKY3C8hM5o6ufRB2wAujmjUvT2aEL4rxvFb3tuNWHm'),
    expectedName: 'Will SOL trade above $75 on Coinbase at noon UTC, Dec 20?',
    title: 'Will SOL trade above $75 at noon UTC on Dec 20?',
    label: 'CRYPTO · COINBASE SOL/USD',
    sourceUrl: 'https://www.coinbase.com/advanced-trade/spot/SOL-USD',
    rule: 'YES if SOL trades strictly above $75 on Coinbase at 12:00 UTC on December 20, 2026.',
  },
  {
    address: new PublicKey('DU7dWxdYWsy91jXpRRW3sZE2hH2TQV1uXkthRAHXwjjg'),
    authority: new PublicKey('3KvusA9V7gERt1XPtw9gSvKr3SZmnQLFUS9xYT4zAru1'),
    expectedName: 'Super Bowl LXI goes to overtime?',
    title: 'Will Super Bowl LXI go to overtime?',
    label: 'SPORTS · NFL',
    sourceUrl: 'https://www.nfl.com/super-bowl/event-info',
    rule: 'YES if Super Bowl LXI goes to overtime. NO if the game ends in regulation.',
  },
]

export const DEMO_MARKET_PDA = new PublicKey('GRe16PTzXSzFU8nWX3k1CJgR59H6frjTwwrTsBqk7tM7')

export function selectedMarketAddress(query: string): PublicKey | null {
  const [value, ...duplicates] = new URLSearchParams(query).getAll('market')
  if (value === undefined) return null
  if (duplicates.length || !/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(value)) return null
  try {
    const address = new PublicKey(value)
    return address.toBase58() === value ? address : null
  } catch {
    return null
  }
}

export type AdapterWallet = {
  publicKey: PublicKey
  signTransaction: (transaction: any) => Promise<any>
  signAllTransactions: (transactions: any[]) => Promise<any[]>
}

export function createPmAmmClient(connection: Connection, wallet?: AdapterWallet | null) {
  if (wallet?.publicKey) {
    const provider = new AnchorProvider(connection, wallet as any, { commitment: 'confirmed' })
    return PmAmmClient.fromProvider(provider, PROGRAM_ID, USDC_MINT)
  }
  return PmAmmClient.readOnly(connection, PROGRAM_ID, USDC_MINT)
}

export async function readMarketAccount(connection: Connection, address: PublicKey): Promise<MarketAccount | null> {
  const info = await connection.getAccountInfo(address, 'confirmed')
  return decodeMarketAccount(createPmAmmClient(connection), info)
}

export function decodeMarketAccount(client: PmAmmClient, info: Awaited<ReturnType<Connection['getAccountInfo']>>): MarketAccount | null {
  if (!info || info.executable || !info.owner.equals(PROGRAM_ID)) return null
  return client.program.coder.accounts.decode<MarketAccount>('market', info.data)
}

export function marketProbability(account: any): number {
  const now = Math.floor(Date.now() / 1000)
  const endTs = account.endTs.toNumber()
  const lZero = i80f48ToNumber(account.lZero)
  const lEff = lZero * Math.sqrt(Math.max(endTs - now, 1))
  const lLast = lZero * Math.sqrt(Math.max(endTs - account.lastAccrualTs.toNumber(), 1))
  const x = i80f48ToNumber(account.reserveYes) * (lEff / lLast)
  const y = i80f48ToNumber(account.reserveNo) * (lEff / lLast)
  return priceFromReserves(x, y, lEff) * 100
}

export function marketName(account: any): string {
  return new TextDecoder().decode(Uint8Array.from(account.name)).replace(/\0+$/, '') || 'Untitled pm-AMM market'
}

export function isVerifiedPreflightMarket(account: any): boolean {
  return /^Preflight SOL\/USD ≥ \$200(?: \d{4}-\d{2}-\d{2}T\d{2}:\d{2})?$/.test(marketName(account)) && Boolean(account.collateralMint?.equals?.(USDC_MINT))
}

export function marketTradeTerms(address: PublicKey | null, account: Pick<MarketAccount, 'authority' | 'name' | 'collateralMint' | 'yesMint' | 'noMint' | 'marketId' | 'vault'> | null, catalog = TRADABLE_MARKETS) {
  if (!address || !account?.authority || !account.collateralMint.equals(USDC_MINT)) return null
  const listed = catalog.find((item) => item.address.equals(address))
  if (!listed || !listed.authority.equals(account.authority) || listed.expectedName !== marketName(account)) return null
  if (!address.equals(deriveMarketPda(PROGRAM_ID, account.marketId)) || !account.vault.equals(deriveMarketVault(PROGRAM_ID, address))) return null
  if (!account.yesMint.equals(deriveYesMint(PROGRAM_ID, address)) || !account.noMint.equals(deriveNoMint(PROGRAM_ID, address))) return null
  return listed
}

export function isOpenMarket(account: MarketAccount, now: number) {
  return account.endTs.toNumber() > now && !account.resolved && account.winningSide === 0
    && [account.lZero, account.reserveYes, account.reserveNo].every((value) => i80f48ToNumber(value) > 0)
}

export function swapQuote(account: any, amountUsdc: number, side: 'yes' | 'no') {
  const now = Math.floor(Date.now() / 1000)
  const endTs = account.endTs.toNumber()
  const lZero = i80f48ToNumber(account.lZero)
  const lEff = lZero * Math.sqrt(Math.max(endTs - now, 1))
  const lLast = lZero * Math.sqrt(Math.max(endTs - account.lastAccrualTs.toNumber(), 1))
  const x = i80f48ToNumber(account.reserveYes) * (lEff / lLast)
  const y = i80f48ToNumber(account.reserveNo) * (lEff / lLast)
  const amountInMicro = Math.round(amountUsdc * 1_000_000)
  const { output, priceImpact } = estimateSwapOutput(x, y, lEff, amountInMicro * 0.98, side)
  return { amountInMicro, output, minOutputMicro: Math.floor(output * 0.99), priceImpact }
}
