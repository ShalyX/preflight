import { AnchorProvider } from '@anchor-lang/core'
import { deriveNoMint, deriveYesMint, PmAmmClient, type MarketAccount } from '@pm-amm/sdk'
import { estimateSwapOutput, i80f48ToNumber, priceFromReserves } from '@pm-amm/sdk/math'
import { PublicKey, type Connection } from '@solana/web3.js'

export const RPC_URL = 'https://api.devnet.solana.com'
export const PROGRAM_ID = new PublicKey('GV1FMGHRYBjQLaghE5fnGuYCuCcpdt3GD5xEX3TwN16y')
export const USDC_MINT = new PublicKey('3WQ8hCqTNwjrh8WzE2XyoZoUrd1miPcwWfMkmFPUMEWZ')
const preflightAuthority = new PublicKey('9PFKqhegadzxv57vP2Mgbfjv5T3yd7h5xuTuTyQrBbgP')

export type TradableMarket = { address: PublicKey; authority: PublicKey; expectedName: string; symbol: string; rule: string }

export const TRADABLE_MARKETS: readonly TradableMarket[] = [
  {
    address: new PublicKey('GRe16PTzXSzFU8nWX3k1CJgR59H6frjTwwrTsBqk7tM7'),
    authority: preflightAuthority,
    expectedName: 'Preflight SOL/USD ≥ $200 2026-12-06T20:24',
    symbol: 'SOL / USD',
    rule: 'YES if SOL/USD ≥ $200 at close',
  },
  {
    address: new PublicKey('AqazjtDpznjUVwRTGf8vR96WMr2qBiSMbTVdnnJjXtdB'),
    authority: preflightAuthority,
    expectedName: 'Preflight BTC/USD ≥ $110000 2026-12-07T17:36',
    symbol: 'BTC / USD',
    rule: 'YES if BTC/USD ≥ $110,000 at close',
  },
  {
    address: new PublicKey('AtVfQHXNrLa7R2CUczQ87cjcaTXWUCJZ8LLo1JEp3MVr'),
    authority: preflightAuthority,
    expectedName: 'Preflight SOL/USD ≥ $150 2026-12-07T17:36',
    symbol: 'SOL / USD',
    rule: 'YES if SOL/USD ≥ $150 at close',
  },
]

export const DEMO_MARKET_PDA = TRADABLE_MARKETS[0].address

export function selectedMarketAddress(query: string): PublicKey | null {
  const [value, ...duplicates] = new URLSearchParams(query).getAll('market')
  if (value === undefined) return DEMO_MARKET_PDA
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
  if (!info || info.executable || !info.owner.equals(PROGRAM_ID)) return null
  return createPmAmmClient(connection).program.coder.accounts.decode<MarketAccount>('market', info.data)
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

export function marketTradeTerms(address: PublicKey | null, account: Pick<MarketAccount, 'authority' | 'name' | 'collateralMint' | 'yesMint' | 'noMint'> | null, catalog = TRADABLE_MARKETS) {
  if (!address || !account?.authority || !account.collateralMint.equals(USDC_MINT)) return null
  const listed = catalog.find((item) => item.address.equals(address))
  if (!listed || !listed.authority.equals(account.authority) || listed.expectedName !== marketName(account)) return null
  if (!account.yesMint.equals(deriveYesMint(PROGRAM_ID, address)) || !account.noMint.equals(deriveNoMint(PROGRAM_ID, address))) return null
  return { symbol: listed.symbol, rule: listed.rule }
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
