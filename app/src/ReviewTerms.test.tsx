import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import { ReviewTerms } from './ReviewTerms'

it('separates the market headline from the effective price and highlights the minimum before signing', () => {
  const html = renderToStaticMarkup(<ReviewTerms side="yes" headline={58.7} quote={{ amountInMicro: 5_000_000, output: 8_140_000, minOutputMicro: 8_058_600 }} />)
  const [defaultView, disclosure] = html.split('<details')
  expect(defaultView).toContain('61.43¢')
  expect(defaultView).toContain('Minimum if filled')
  expect(defaultView).toContain('8.058600')
  expect(defaultView).not.toContain('headline price')
  expect(disclosure).toMatch(/^[^>]*>\s*<summary[^>]*>/)
  expect(disclosure.split('>')[0]).not.toContain('open')
  expect(disclosure).toContain('Trade details')
  expect(disclosure).toContain('YES headline price')
  expect(disclosure).toContain('58.70¢')
  expect(disclosure).toContain('Payout if YES resolves')
  expect(html).not.toContain('Actual fill')
})
