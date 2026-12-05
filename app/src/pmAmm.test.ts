import { describe, expect, it } from 'vitest'
import { PublicKey } from '@solana/web3.js'
import { isVerifiedPreflightMarket, USDC_MINT } from './pmAmm'

const nameBytes = (name: string) => Array.from(new TextEncoder().encode(name.padEnd(64, '\0')))
const account = (name: string, collateralMint = USDC_MINT) => ({
  name: nameBytes(name),
  collateralMint,
})

describe('isVerifiedPreflightMarket', () => {
  it('accepts the exact Preflight SOL/USD threshold market with the devnet mint', () => {
    expect(isVerifiedPreflightMarket(account('Preflight SOL/USD ≥ $200 2026-12-05T15:00'))).toBe(true)
  })

  it('rejects thresholds that only share the same prefix', () => {
    expect(isVerifiedPreflightMarket(account('Preflight SOL/USD ≥ $2000 2026-12-05T15:00'))).toBe(false)
    expect(isVerifiedPreflightMarket(account('Preflight SOL/USD ≥ $200.5 2026-12-05T15:00'))).toBe(false)
  })

  it('rejects a market using the wrong collateral mint', () => {
    const otherMint = PublicKey.unique()
    expect(isVerifiedPreflightMarket(account('Preflight SOL/USD ≥ $200 2026-12-05T15:00', otherMint))).toBe(false)
  })

  it('rejects malformed or unrelated names', () => {
    expect(isVerifiedPreflightMarket(account('Preflight SOL/USD > $200 2026-12-05T15:00'))).toBe(false)
    expect(isVerifiedPreflightMarket(account('Quickstart 2026-12-05T15:00'))).toBe(false)
  })
})
