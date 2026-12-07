import { describe, expect, it } from 'vitest'
import { maxTradeAmount, tradeFundingCheck } from './tradeFunding'
import type { DevnetBalances } from './walletFunding'

const balances = (sol: bigint, musdc: bigint): DevnetBalances => ({ sol: { status: 'ready', raw: sol }, musdc: { status: 'ready', raw: musdc } })

describe('trade funding', () => {
  it('reports the exact missing mock collateral with no rounding', () => {
    expect(tradeFundingCheck(balances(2_000_000n, 1_005_001n), 5_000_000)).toEqual({ status: 'short', musdcMissing: 3_994_999n, solEmpty: false })
  })
  it('distinguishes a zero SOL balance from an unavailable lookup', () => {
    expect(tradeFundingCheck(balances(0n, 5_000_000n), 5_000_000)).toEqual({ status: 'short', musdcMissing: 0n, solEmpty: true })
    expect(tradeFundingCheck({ ...balances(0n, 5_000_000n), sol: { status: 'error' } }, 5_000_000)).toEqual({ status: 'unavailable' })
  })
  it('accepts the exact input at the balance boundary', () => {
    expect(tradeFundingCheck(balances(2_000_000n, 5_000_000n), 5_000_000)).toEqual({ status: 'ready' })
    expect(tradeFundingCheck(null, 5_000_000)).toEqual({ status: 'unavailable' })
  })
  it('floors Max to spend precision and never exceeds the order cap', () => {
    expect(maxTradeAmount(balances(1n, 7_999_999n))).toBe('7.99')
    expect(maxTradeAmount(balances(1n, 10_000_000_000n))).toBe('1000')
    expect(maxTradeAmount(balances(1n, 9_999n))).toBeNull()
    expect(maxTradeAmount(null)).toBeNull()
  })
})
