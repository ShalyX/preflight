import { describe, expect, it } from 'vitest'
import { ASSOCIATED_TOKEN_PROGRAM_ID, TOKEN_PROGRAM_ID } from '@solana/spl-token'
import { PublicKey, Transaction, TransactionInstruction } from '@solana/web3.js'
import { assertSwapSolBudget } from './swapSolBudget'

const payer = PublicKey.unique()
const ata = PublicKey.unique()
const createAta = () => new TransactionInstruction({ programId: ASSOCIATED_TOKEN_PROGRAM_ID, keys: [
  { pubkey: payer, isSigner: true, isWritable: true }, { pubkey: ata, isSigner: false, isWritable: true },
  { pubkey: PublicKey.unique(), isSigner: false, isWritable: false }, { pubkey: PublicKey.unique(), isSigner: false, isWritable: false },
  { pubkey: PublicKey.default, isSigner: false, isWritable: false }, { pubkey: TOKEN_PROGRAM_ID, isSigner: false, isWritable: false },
], data: Buffer.from([1]) })
const tx = (...ixs: TransactionInstruction[]) => new Transaction({ feePayer: payer, recentBlockhash: PublicKey.default.toBase58() }).add(...ixs)
const connection = (lamports: number, exists = false, fee: number | null = 5000, payerRent = 0) => ({
  getFeeForMessage: async () => ({ context: { slot: 1 }, value: fee }),
  getMinimumBalanceForRentExemption: async (size: number) => size === 0 ? payerRent : 2_039_280,
  getMultipleAccountsInfo: async (keys: PublicKey[]) => keys.map((key) => key.equals(payer) ? { data: Buffer.alloc(0), executable: false, lamports, owner: PublicKey.default } : exists ? { data: Buffer.alloc(165), executable: false, lamports: 2_039_280, owner: TOKEN_PROGRAM_ID } : null),
})

describe('unsigned swap SOL budget', () => {
  it('blocks a positive balance below the exact network fee', async () => {
    await expect(assertSwapSolBudget(connection(1, true), tx(createAta()), payer)).rejects.toThrow('0.000004999')
  })
  it('blocks a balance covering fees but not token account rent', async () => {
    await expect(assertSwapSolBudget(connection(5000), tx(createAta()), payer)).rejects.toThrow('0.00203928')
  })
  it('does not charge rent for existing accounts or count the same address twice', async () => {
    await expect(assertSwapSolBudget(connection(5000, true), tx(createAta()), payer)).resolves.toBeUndefined()
    await expect(assertSwapSolBudget(connection(2_044_280), tx(createAta(), createAta()), payer)).resolves.toBeUndefined()
  })
  it('blocks spending into the fee payer’s rent reserve', async () => {
    await expect(assertSwapSolBudget(connection(890_880, true, 5000, 890_880), tx(createAta()), payer)).rejects.toThrow('0.000005')
  })
  it('keeps the payer rent reserve after both fee and token account setup', async () => {
    await expect(assertSwapSolBudget(connection(2_044_280, false, 5000, 890_880), tx(createAta()), payer)).rejects.toThrow('0.00089088')
    await expect(assertSwapSolBudget(connection(2_935_160, false, 5000, 890_880), tx(createAta()), payer)).resolves.toBeUndefined()
  })
  it('fails closed when the fee is unavailable', async () => {
    await expect(assertSwapSolBudget(connection(5_000_000, true, null), tx(createAta()), payer)).rejects.toThrow('network fee')
  })
})
