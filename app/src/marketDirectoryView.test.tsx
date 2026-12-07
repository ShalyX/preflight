import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import MarketDirectory from './MarketDirectory.tsx'

it('identifies the directory as browse-only and announces the initial devnet read', () => {
  const html = renderToStaticMarkup(<MarketDirectory />)

  expect(html).toContain('More devnet markets')
  expect(html).toContain('Read-only')
  expect(html).toContain('Resolution rules and oracle sources are unverified.')
  expect(html).toContain('role="status">Reading pm-AMM accounts from Solana devnet…')
  expect(html).not.toContain('<li')
})
