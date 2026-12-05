import { AnchorProvider } from '@anchor-lang/core'
import { PmAmmClient } from '@pm-amm/sdk'
import { estimateSwapOutput, i80f48ToNumber, priceFromReserves } from '@pm-amm/sdk/math'
import { PublicKey, type Connection } from '@solana/web3.js'

export const RPC_URL = 'https://api.devnet.solana.com'
export const PROGRAM_ID = new PublicKey('GV1FMGHRYBjQLaghE5fnGuYCuCcpdt3GD5xEX3TwN16y')
export const USDC_MINT = new PublicKey('3WQ8hCqTNwjrh8WzE2XyoZoUrd1miPcwWfMkmFPUMEWZ')
export const DEMO_MARKET_PDA = new PublicKey('GNj3RZLkFSZZdX4uxCoFHie3ScQEpqQ8yerWM1fcPVZB')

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
  return /^Preflight SOL\/USD ≥ \$200(?:\s|$)/.test(marketName(account)) && Boolean(account.collateralMint?.equals?.(USDC_MINT))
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
