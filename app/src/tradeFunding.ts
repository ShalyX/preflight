import { formatRawBalance, type DevnetBalances } from './walletFunding'

export function tradeFundingCheck(balances: DevnetBalances | null, spendMicro: number) {
  if (!Number.isSafeInteger(spendMicro) || spendMicro <= 0) return { status: 'unavailable' } as const
  const sol = balances?.sol
  const musdc = balances?.musdc
  const solEmpty = sol?.status === 'ready' && sol.raw === 0n
  const spend = BigInt(spendMicro)
  const musdcMissing = musdc?.status === 'ready' && musdc.raw < spend ? spend - musdc.raw : 0n
  if (solEmpty || musdcMissing > 0n) return { status: 'short', musdcMissing, solEmpty } as const
  if (sol?.status !== 'ready' || musdc?.status !== 'ready') return { status: 'unavailable' } as const
  return { status: 'ready' } as const
}

export function fundingNotice(check: ReturnType<typeof tradeFundingCheck>) {
  if (check.status === 'unavailable') return 'Could not verify both devnet balances. Refresh balances before signing.'
  if (check.status === 'ready') return ''
  const messages = []
  if (check.musdcMissing > 0n) messages.push(`Add ${formatRawBalance(check.musdcMissing, 6)} mUSDC for this order.`)
  if (check.solEmpty) messages.push('Add devnet SOL for network fees and any token account setup.')
  return messages.join(' ')
}

export function maxTradeAmount(balances: DevnetBalances | null): string | null {
  const available = balances?.musdc
  if (available?.status !== 'ready') return null
  const cents = available.raw / 10_000n
  if (cents < 1n) return null
  return formatRawBalance(cents > 100_000n ? 100_000n : cents, 2)
}
