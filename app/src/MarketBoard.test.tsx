import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { MarketBoard } from './MarketBoard'
import { boardAllowsTrade, marketClose } from './liveMarkets'
import { TRADABLE_MARKETS, selectedMarketAddress } from './pmAmm'

const idle = () => {}

describe('Market Board', () => {
  it('does not substitute demo rows when no live account qualifies', () => {
    const html = renderToStaticMarkup(<MarketBoard state={{ phase: 'ready', rows: [] }} selected={null} now={100} locked={false} select={idle} refresh={idle} />)
    expect(html).toContain('No open markets')
    expect(html).not.toContain('data-market-address')
    expect(html).not.toContain('Preview')
  })

  it('shows only open, verified rows and marks the selected market', () => {
    const [first, second] = TRADABLE_MARKETS
    const html = renderToStaticMarkup(<MarketBoard state={{ phase: 'ready', rows: [{ ...first, yesPrice: 54.2, close: 101 }, { ...second, yesPrice: 49, close: 100 }] }} selected={first.address} now={100} locked={false} select={idle} refresh={idle} />)
    expect(html.match(/data-market-address=/g)).toHaveLength(1)
    expect(html).toContain(first.address.toBase58())
    expect(html).toContain('aria-pressed="true"')
    expect(html).toContain('54.2¢')
    expect(html).toContain('1 open market')
    expect(html).toContain('Headline prices')
    expect(html).not.toContain(second.address.toBase58())
  })

  it('distinguishes a failed RPC read from a verified empty market board', () => {
    const html = renderToStaticMarkup(<MarketBoard state={{ phase: 'error' }} selected={null} now={100} locked={false} select={idle} refresh={idle} />)
    expect(html).toContain('Could not verify open markets')
    expect(html).not.toContain('No open markets')
  })

  it('never selects a demo account when the board opens without a deep link', () => {
    expect(selectedMarketAddress('')).toBeNull()
    expect(TRADABLE_MARKETS.length).toBeGreaterThan(1)
    expect(TRADABLE_MARKETS.every((market) => !market.expectedName.startsWith('Preflight '))).toBe(true)
  })

  it('withdraws a selected quote when the live board loses verification', () => {
    const [row] = TRADABLE_MARKETS
    const open = { ...row, close: 101, yesPrice: 50 }
    expect(boardAllowsTrade({ phase: 'ready', rows: [open] }, row.address, 101, 100)).toBe(true)
    expect(boardAllowsTrade({ phase: 'ready', rows: [open] }, row.address, 102, 100)).toBe(false)
    expect(boardAllowsTrade({ phase: 'ready', rows: [open] }, row.address, 101, 101)).toBe(false)
    expect(boardAllowsTrade({ phase: 'ready', rows: [] }, row.address, 101, 100)).toBe(false)
    expect(boardAllowsTrade({ phase: 'error' }, row.address, 101, 100)).toBe(false)
  })

  it('can show the exact on-chain close in the trade review', () => {
    expect(marketClose(1797019941, true)).toContain('20:12:21 UTC')
  })
})
