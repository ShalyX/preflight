import { describe, expect, it } from 'vitest'
import { getPage } from './navigation'

describe('Preflight page selection', () => {
  it('opens My Positions without losing a custom market in the URL', () => {
    expect(getPage('#positions', '?market=some-address')).toBe('positions')
  })
  it('shows the landing page and its explanation without the trading workspace', () => {
    expect(getPage('', '')).toBe('home')
    expect(getPage('#how-it-works', '')).toBe('home')
  })
  it('opens a dedicated markets page on GitHub Pages or a market deep link', () => {
    expect(getPage('#markets', '')).toBe('markets')
    expect(getPage('', '?market=some-address')).toBe('markets')
    expect(getPage('#home', '?market=some-address')).toBe('home')
  })
})
