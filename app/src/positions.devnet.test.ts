import { PublicKey } from '@solana/web3.js'
import { expect, it } from 'vitest'

import { loadPositions } from './positions'

it.skipIf(process.env.PREFLIGHT_LIVE_READ_TEST !== '1')('reads the real YES holdings from the documented browser swaps on devnet', async () => {
  const current = await loadPositions(new PublicKey('HePRT4aRbjtpk1sS1d2Xfzf9jkrgsgwJ1G2MkpU91X84'))
  expect(current.checkedCount).toBe(current.totalCount)
  expect(current.positions.find((p) => p.address === 'GRe16PTzXSzFU8nWX3k1CJgR59H6frjTwwrTsBqk7tM7')).toMatchObject({ yes: 8_998_005n, no: 0n })
  const archive = await loadPositions(new PublicKey('hP88XCL3Aj9KPUrpMRhCxvZfXzPcxmFB6CnHQJ63xaX'))
  expect(archive.positions.find((p) => p.address === '3dRb5wd4ifJns12N5TAWQJnb9dGa6F8SftmfZqPDc962')).toMatchObject({ yes: 17_541_999n, no: 0n })
}, 32_000)
