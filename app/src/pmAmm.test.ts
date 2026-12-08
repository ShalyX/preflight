import { describe, expect, it } from 'vitest'
import { PublicKey, type Connection } from '@solana/web3.js'
import { BN } from '@anchor-lang/core'
import { deriveMarketPda, deriveMarketVault, deriveNoMint, deriveYesMint } from '@pm-amm/sdk'
import { DEMO_MARKET_PDA, isVerifiedPreflightMarket, marketTradeTerms, PROGRAM_ID, selectedMarketAddress, TRADABLE_MARKETS, USDC_MINT } from './pmAmm'

it('selects exactly one canonical devnet market address, without silent fallback', () => {
  const key = PublicKey.unique().toBase58()
  expect(selectedMarketAddress('')).toBeNull()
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
  const marketId = new BN(37)
  const address = deriveMarketPda(PROGRAM_ID, marketId)
  const authority = PublicKey.unique()
  const expectedName = 'Preflight BTC/USD ≥ $110000 2026-12-07T17:30'
  const market = { address, authority, expectedName, title: 'Example', label: 'Example issue', sourceUrl: 'https://example.com', rule: 'Example condition' }
  const valid = { ...account(expectedName), authority, marketId, vault: deriveMarketVault(PROGRAM_ID, address), yesMint: deriveYesMint(PROGRAM_ID, address), noMint: deriveNoMint(PROGRAM_ID, address) }
  expect(marketTradeTerms(address, valid, [market])).toEqual(market)
  expect(marketTradeTerms(address, { ...valid, marketId: new BN(38) }, [market])).toBeNull()
  expect(marketTradeTerms(address, { ...valid, vault: PublicKey.unique() }, [market])).toBeNull()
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

it('keeps three independently created markets and their specific conditions in the catalog', () => {
  const expected = [
    ['3dvdFQWxdGscAx2YTFTXDJWcxXPyy62cAqC8P4pCfKXL', /above \$75.*Coinbase/i],
    ['PWb2FV14mJAF9YnKkmpNHfko19vCAgh8eyqVDi8fodK', /upper bound.*3\.75%/i],
    ['DU7dWxdYWsy91jXpRRW3sZE2hH2TQV1uXkthRAHXwjjg', /Super Bowl LXI.*overtime/i],
  ] as const
  for (const [address, rule] of expected) {
    expect(TRADABLE_MARKETS.find((market) => market.address.toBase58() === address)?.rule).toMatch(rule)
  }
  expect(new Set(TRADABLE_MARKETS.map((market) => market.address.toBase58())).size).toBe(TRADABLE_MARKETS.length)
})
