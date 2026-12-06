export type TradeQuote = { amountInMicro: number; output: number; minOutputMicro: number }

export function reviewRefresh(reviewed: TradeQuote, fresh: TradeQuote): number | 'reconfirm' | null {
  if (!Number.isSafeInteger(reviewed.amountInMicro) || reviewed.amountInMicro <= 0 || fresh.amountInMicro !== reviewed.amountInMicro ||
      !Number.isSafeInteger(reviewed.minOutputMicro) || reviewed.minOutputMicro <= 0 ||
      !Number.isFinite(reviewed.output) || reviewed.minOutputMicro > reviewed.output ||
      !Number.isFinite(fresh.output) || fresh.output <= 0 ||
      !Number.isSafeInteger(fresh.minOutputMicro) || fresh.minOutputMicro <= 0 || fresh.minOutputMicro > fresh.output) return null
  return fresh.output < reviewed.minOutputMicro ? 'reconfirm' : reviewed.minOutputMicro
}

type TokenBalance = { mint: string; owner?: string; uiTokenAmount: { amount: string; decimals: number } }
type ReceiptMeta = { err: unknown; preTokenBalances?: TokenBalance[] | null; postTokenBalances?: TokenBalance[] | null }
type ParsedReceipt = { transaction: { signatures: string[] }; meta?: ReceiptMeta | null }

export function confirmedReceiptFill(receipt: ParsedReceipt | null, signature: string, owner: string, collateral: string, outcome: string) {
  if (!signature || receipt?.transaction.signatures[0] !== signature) return null
  return readFill(receipt.meta, owner, collateral, outcome)
}

export function readFill(meta: ReceiptMeta | null | undefined, owner: string, collateral: string, outcome: string) {
  if (!meta || meta.err !== null || !meta.preTokenBalances || !meta.postTokenBalances || collateral === outcome) return null
  const sum = (balances: TokenBalance[], mint: string) => balances.reduce((total, entry) => {
    if (entry.mint !== mint || entry.owner !== owner) return total
    if (entry.uiTokenAmount.decimals !== 6 || !/^\d+$/.test(entry.uiTokenAmount.amount)) throw new Error('Invalid token amount')
    return total + BigInt(entry.uiTokenAmount.amount)
  }, 0n)
  try {
    const spent = sum(meta.preTokenBalances, collateral) - sum(meta.postTokenBalances, collateral)
    const received = sum(meta.postTokenBalances, outcome) - sum(meta.preTokenBalances, outcome)
    if (spent <= 0n || received <= 0n) return null
    const format = (amount: bigint) => `${amount / 1_000_000n}.${String(amount % 1_000_000n).padStart(6, '0')}`
    return { spent: format(spent), received: format(received) }
  } catch {
    return null
  }
}
