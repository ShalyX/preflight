import { ACCOUNT_SIZE, ASSOCIATED_TOKEN_PROGRAM_ID, TOKEN_PROGRAM_ID } from '@solana/spl-token'
import { SystemProgram } from '@solana/web3.js'
import type { Connection, PublicKey, Transaction } from '@solana/web3.js'
import { formatRawBalance } from './walletFunding'

type BudgetConnection = Pick<Connection, 'getFeeForMessage' | 'getMultipleAccountsInfo' | 'getMinimumBalanceForRentExemption'>

const lamports = (value: number | null, label: string) => {
  if (value === null || !Number.isSafeInteger(value) || value < 0) throw new Error(`Could not verify ${label} from devnet. Try again before signing.`)
  return BigInt(value)
}

/** Pre-sign check of the exact legacy transaction assembled by the pm-AMM SDK. */
export async function assertSwapSolBudget(connection: BudgetConnection, transaction: Transaction, wallet: PublicKey) {
  if (!transaction.feePayer?.equals(wallet) || typeof transaction.compileMessage !== 'function') {
    throw new Error('Unexpected swap fee payer or transaction format. Nothing was signed.')
  }
  const targets = new Map<string, PublicKey>()
  for (const instruction of transaction.instructions) {
    if (!instruction.programId.equals(ASSOCIATED_TOKEN_PROGRAM_ID)) continue
    const payer = instruction.keys[0]?.pubkey
    const address = instruction.keys[1]?.pubkey
    const isCreates = instruction.data.length === 0 || (instruction.data.length === 1 && [0, 1].includes(instruction.data[0]))
    if (!payer?.equals(wallet) || !address || !isCreates || !instruction.keys[5]?.pubkey.equals(TOKEN_PROGRAM_ID)) {
      throw new Error('Unexpected token account setup. Nothing was signed.')
    }
    targets.set(address.toBase58(), address)
  }
  const accountsToCheck = [...targets.values()]
  const [fee, [payerAccount, ...accounts]] = await Promise.all([
    connection.getFeeForMessage(transaction.compileMessage(), 'confirmed'),
    connection.getMultipleAccountsInfo([wallet, ...accountsToCheck], 'confirmed'),
  ])
  if (accounts.length !== accountsToCheck.length) throw new Error('Could not verify token account setup costs. Nothing was signed.')
  if (!payerAccount?.owner.equals(SystemProgram.programId) || payerAccount.executable) {
    throw new Error('Could not verify the devnet SOL fee payer. Nothing was signed.')
  }
  const missing = accounts.filter((account) => account === null).length
  const [payerReserve, tokenRent] = await Promise.all([
    connection.getMinimumBalanceForRentExemption(payerAccount.data.length, 'confirmed'),
    missing ? connection.getMinimumBalanceForRentExemption(ACCOUNT_SIZE, 'confirmed') : 0,
  ])
  const rent = lamports(tokenRent, 'token account rent') * BigInt(missing)
  // Do not offer a swap that would spend the SOL necessary to keep the payer rent-exempt.
  const needed = lamports(fee.value, 'the network fee') + rent + lamports(payerReserve, 'the wallet rent reserve')
  const balance = lamports(payerAccount.lamports, 'the wallet SOL balance')
  if (balance < needed) throw new Error(`Add ${formatRawBalance(needed - balance, 9)} devnet SOL to cover this swap’s network fee${rent ? ' and token account setup' : ''} while keeping your wallet rent-exempt. Nothing was signed.`)
}
