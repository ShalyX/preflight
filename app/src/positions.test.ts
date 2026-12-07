import { describe, expect, it } from 'vitest'
import { decodePositionTokens, isPositionMarketTracked, positionsFromWallet } from './positions'
import { PublicKey } from '@solana/web3.js'
import { BN } from '@anchor-lang/core'
import { deriveNoMint, deriveYesMint } from '@pm-amm/sdk'
import { TOKEN_PROGRAM_ID } from '@solana/spl-token'
import { DEMO_MARKET_PDA, PROGRAM_ID, TRADABLE_MARKETS, USDC_MINT } from './pmAmm'

const market = { address: 'market-1', name: 'SOL/USD example', yesMint: 'yes-mint', noMint: 'no-mint', resolved: false, endTs: 99999 }
const wallet = 'connected-wallet'
const token = (mint: string, amount: bigint, owner = wallet) => ({ owner, mint, amount })

describe('positions from wallet token balances', () => {
  it('allows only a tracked fixture or verified Preflight condition', () => {
    const account = (name: string) => ({ name: Array.from(new TextEncoder().encode(name)), collateralMint: USDC_MINT, authority: TRADABLE_MARKETS[0].authority, marketId: new BN(0), vault: PublicKey.default, yesMint: deriveYesMint(PROGRAM_ID, DEMO_MARKET_PDA), noMint: deriveNoMint(PROGRAM_ID, DEMO_MARKET_PDA) })
    expect(isPositionMarketTracked(DEMO_MARKET_PDA, account('Historical SOL/USD market'))).toBe(true)
    expect(isPositionMarketTracked(PublicKey.unique(), account('Unrelated pm-AMM market'))).toBe(false)
    expect(isPositionMarketTracked(PublicKey.unique(), account('Preflight SOL/USD ≥ $200'))).toBe(false)
  })
  it('reports broken token account data instead of reporting no holdings', () => {
    expect(() => decodePositionTokens([{ pubkey: PublicKey.unique(), account: { owner: TOKEN_PROGRAM_ID, data: Buffer.alloc(12), lamports: 1, executable: false } }])).toThrow('Could not verify all wallet token balances')
  })
  it('sums the connected wallet’s outcome tokens, not collateral or another owner’s tokens', () => {
    const [position] = positionsFromWallet([market], [token('yes-mint', 8_900_000n), token('yes-mint', 98_005n), token('no-mint', 100_000n), token('yes-mint', 500n, 'someone-else'), token('musdc', 10_000_000n)], wallet)
    expect(position).toMatchObject({ ...market, yes: 8_998_005n, no: 100_000n })
  })
  it('does not fabricate holdings for an empty wallet or unrelated token', () => {
    expect(positionsFromWallet([market], [token('unrelated', 10n), token('yes-mint', 0n)], wallet)).toEqual([])
  })
  it('keeps real positions for a closed or resolved market', () => {
    expect(positionsFromWallet([{ ...market, resolved: true }], [token('no-mint', 50n)], wallet)).toMatchObject([{ resolved: true, yes: 0n, no: 50n }])
  })
})
