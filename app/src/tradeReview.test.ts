import { describe, expect, it } from 'vitest'
import { confirmedReceiptFill, reviewRefresh, readFill } from './tradeReview'

const reviewed = { amountInMicro: 5_000_000, output: 9_000_000, minOutputMicro: 8_910_000 }
describe('reviewed quote', () => {
  it('requires another review if the refreshed estimate falls below the accepted floor', () => {
    expect(reviewRefresh(reviewed, { ...reviewed, output: 8_909_999, minOutputMicro: 8_820_899 })).toBe('reconfirm')
  })
  it('keeps the exact reviewed on-chain floor when the fresh quote meets it', () => {
    expect(reviewRefresh(reviewed, { ...reviewed, output: 8_910_000, minOutputMicro: 8_820_900 })).toBe(8_910_000)
  })
  it('rejects a different input amount or a non-finite quote', () => {
    expect(reviewRefresh(reviewed, { ...reviewed, amountInMicro: 1 })).toBeNull()
    expect(reviewRefresh(reviewed, { ...reviewed, output: NaN })).toBeNull()
    expect(reviewRefresh({ ...reviewed, minOutputMicro: 0 }, reviewed)).toBeNull()
  })
})

const balance = (mint: string, amount: string, owner = 'wallet', decimals = 6) => ({ mint, owner, uiTokenAmount: { amount, decimals } })
describe('on-chain fill', () => {
  it('ignores a mismatched parsed receipt while leaving the confirmed signature untouched', () => {
    const receipt = { transaction: { signatures: ['other-swap'] }, meta: { err: null, preTokenBalances: [balance('mock', '15000000')], postTokenBalances: [balance('mock', '10000000'), balance('yes', '8548417')] } }
    const confirmedSignature = 'confirmed-swap'

    expect(confirmedReceiptFill(receipt, confirmedSignature, 'wallet', 'mock', 'yes')).toBeNull()
    expect(confirmedReceiptFill(receipt, 'other-swap', 'wallet', 'mock', 'yes')?.received).toBe('8.548417')
  })
  it('reads only the expected wallet and mints, including an already-held balance', () => {
    expect(readFill({ err: null, preTokenBalances: [balance('mock', '15000000'), balance('yes', '8993582')], postTokenBalances: [balance('mock', '10000000'), balance('yes', '17541999'), balance('yes', '999999999', 'other')] }, 'wallet', 'mock', 'yes')).toEqual({ spent: '5.000000', received: '8.548417' })
  })
  it('accepts a newly created output account, but not a failed transaction or missing debit', () => {
    const meta = { err: null, preTokenBalances: [balance('mock', '15000000')], postTokenBalances: [balance('mock', '10000000'), balance('yes', '8548417')] }
    expect(readFill(meta, 'wallet', 'mock', 'yes')?.received).toBe('8.548417')
    expect(readFill({ ...meta, err: 'failed' }, 'wallet', 'mock', 'yes')).toBeNull()
    expect(readFill({ ...meta, preTokenBalances: [] }, 'wallet', 'mock', 'yes')).toBeNull()
    expect(readFill(meta, 'someone else', 'mock', 'yes')).toBeNull()
  })
})
