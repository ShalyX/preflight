import { Connection, PublicKey } from '@solana/web3.js'
import { expect, it } from 'vitest'
import { createPmAmmClient, DEMO_MARKET_PDA, RPC_URL } from './pmAmm'
import { assertSwapSolBudget } from './swapSolBudget'

// This optional live check assembles the production SDK transaction but never signs or sends it.
// Run with PREFLIGHT_LIVE_READ_TEST=1 pnpm test src/swapSolBudget.devnet.test.ts.
it.skipIf(process.env.PREFLIGHT_LIVE_READ_TEST !== '1')('checks a real unsigned SDK swap before asking for a signature', async () => {
  const connection = new Connection(RPC_URL, 'confirmed')
  const publicKey = new PublicKey('HePRT4aRbjtpk1sS1d2Xfzf9jkrgsgwJ1G2MkpU91X84')
  const passed = new Error('Live budget checked; not signing or sending the test transaction')
  const client = createPmAmmClient(connection, {
    publicKey,
    signAllTransactions: async () => { throw new Error('Unexpected batch signing request') },
    signTransaction: async (tx) => {
      await assertSwapSolBudget(connection, tx, publicKey)
      throw passed
    },
  })
  await expect(client.send.swap(DEMO_MARKET_PDA, 'usdcToYes', 5_000_000, 1)).rejects.toBe(passed)
}, 40_000)
