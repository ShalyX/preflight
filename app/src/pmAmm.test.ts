import { describe, expect, it } from 'vitest'
import { PublicKey } from '@solana/web3.js'
import { DEMO_MARKET_PDA, isVerifiedPreflightMarket, selectedMarketAddress, USDC_MINT } from './pmAmm'

it('selects exactly one canonical devnet market address, without silent fallback', () => {
  const key = PublicKey.unique().toBase58()
  expect(selectedMarketAddress('')?.toBase58()).toBe(DEMO_MARKET_PDA.toBase58())
  expect(selectedMarketAddress(`?market=${key}`)?.toBase58()).toBe(key)
  expect(selectedMarketAddress('?market=')).toBeNull()
  expect(selectedMarketAddress(`?market=${encodeURIComponent(` ${key}`)}`)).toBeNull()
  expect(selectedMarketAddress(`?market=${key}&market=${key}`)).toBeNull()
})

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
    expect(isVerifiedPreflightMarket(account('Preflight SOL/USD ≥ $200 but resolves NO'))).toBe(false)
    expect(isVerifiedPreflightMarket(account('Preflight SOL/USD > $200 2026-12-05T15:00'))).toBe(false)
    expect(isVerifiedPreflightMarket(account('Quickstart 2026-12-05T15:00'))).toBe(false)
  })
})
