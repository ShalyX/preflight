import { PublicKey } from '@solana/web3.js'
import { expect, it } from 'vitest'
import { DEMO_MARKET_PDA } from './pmAmm'
import { loadPositions } from './positions'

it.skipIf(process.env.PREFLIGHT_LIVE_READ_TEST !== '1')('reads the real YES holdings from the documented browser swaps on devnet', async () => {
  const current = await loadPositions(new PublicKey('HePRT4aRbjtpk1sS1d2Xfzf9jkrgsgwJ1G2MkpU91X84'), DEMO_MARKET_PDA)
  expect(current.positions.find((p) => p.address === DEMO_MARKET_PDA.toBase58())).toMatchObject({ yes: 8_998_005n, no: 0n })
  const archive = await loadPositions(new PublicKey('hP88XCL3Aj9KPUrpMRhCxvZfXzPcxmFB6CnHQJ63xaX'), null)
  expect(archive.positions.find((p) => p.address === '3dRb5wd4ifJns12N5TAWQJnb9dGa6F8SftmfZqPDc962')).toMatchObject({ yes: 17_541_999n, no: 0n })
}, 32_000)
