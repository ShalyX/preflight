import { describe, expect, it } from 'vitest'
import { PublicKey, type Connection } from '@solana/web3.js'
import { deriveNoMint, deriveYesMint } from '@pm-amm/sdk'
import { DEMO_MARKET_PDA, isVerifiedPreflightMarket, marketTradeTerms, PROGRAM_ID, selectedMarketAddress, USDC_MINT } from './pmAmm'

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

it('matches an explicitly configured market by address, exact title, mint and authority', () => {
  const address = PublicKey.unique()
  const authority = PublicKey.unique()
  const expectedName = 'Preflight BTC/USD ≥ $110000 2026-12-07T17:30'
  const market = { address, authority, expectedName, symbol: 'BTC / USD', rule: 'YES if BTC/USD ≥ $110,000 at close' }
  const valid = { ...account(expectedName), authority, yesMint: deriveYesMint(PROGRAM_ID, address), noMint: deriveNoMint(PROGRAM_ID, address) }
  expect(marketTradeTerms(address, valid, [market])).toMatchObject({ symbol: 'BTC / USD', rule: market.rule })
  expect(marketTradeTerms(address, { ...valid, authority: PublicKey.unique() }, [market])).toBeNull()
  expect(marketTradeTerms(address, { ...valid, ...account(expectedName, PublicKey.unique()) }, [market])).toBeNull()
  expect(marketTradeTerms(address, { ...valid, ...account(expectedName + ' extra') }, [market])).toBeNull()
  expect(marketTradeTerms(address, { ...valid, yesMint: valid.noMint }, [market])).toBeNull()
  expect(marketTradeTerms(address, { ...valid, noMint: valid.yesMint }, [market])).toBeNull()
  expect(marketTradeTerms(PublicKey.unique(), valid, [market])).toBeNull()
  expect(marketTradeTerms(address, { ...valid, ...account('Preflight SOL/USD ≥ $200') }, [])).toBeNull()
})

it('does not decode a live-trade account from a different owner', async () => {
  const { readMarketAccount } = await import('./pmAmm')
  const wrongOwner = { owner: PublicKey.unique(), executable: false, data: Buffer.alloc(1) }
  const connection = { getAccountInfo: async () => wrongOwner } as unknown as Connection
  await expect(readMarketAccount(connection, DEMO_MARKET_PDA)).resolves.toBeNull()
})
