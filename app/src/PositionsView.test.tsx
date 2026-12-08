import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import { PositionsLedger } from './PositionsView'

const owner = 'HePRT4aRbjtpk1sS1d2Xfzf9jkrgsgwJ1G2MkpU91X84'
const props = { owner, statusId: 'position-status', refresh: () => {} }

it('separates complete and partial empty reads from an RPC error', () => {
  const partial = { positions: [], checkedCount: 2, totalCount: 3, checkedAt: 2000 }
  const incomplete = renderToStaticMarkup(<PositionsLedger {...props} state={{ status: 'ready', snapshot: partial }} />)
  expect(incomplete).toContain('Partial read. Read 2 of 3 tracked markets')
  expect(incomplete).toContain('No positions found in the markets we could read')
  const complete = renderToStaticMarkup(<PositionsLedger {...props} state={{ status: 'ready', snapshot: { ...partial, checkedCount: 3 } }} />)
  expect(complete).toContain('No positions in the tracked markets')
  const failed = renderToStaticMarkup(<PositionsLedger {...props} state={{ status: 'error' }} />)
  expect(failed).toContain('role="alert"')
  expect(failed).not.toContain('No positions')
})

it('renders a tracked holding regardless of market close, without implying a payout', () => {
  const address = 'GRe16PTzXSzFU8nWX3k1CJgR59H6frjTwwrTsBqk7tM7'
  const snapshot = { checkedCount: 1, totalCount: 1, checkedAt: 2000, positions: [{ address, name: 'Sample holding', yesMint: 'yes', noMint: 'no', endTs: 1, resolved: false, yes: 8_998_005n, no: 0n }] }
  const html = renderToStaticMarkup(<PositionsLedger {...props} state={{ status: 'ready', snapshot }} />)
  expect(html).toContain('1 holding')
  expect(html).toContain('CLOSED · AWAITING RESOLUTION')
  expect(html).toContain('8.998005')
  expect(html).toContain(`<dt>NO shares</dt><dd>0</dd>`)
  expect(html).toContain(`/address/${address}?cluster=devnet`)
  expect(html).not.toContain('payout')
})
