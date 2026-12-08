import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, expect, it, vi } from 'vitest'
import App from './App'

vi.mock('@solana/wallet-adapter-react', () => ({
  useConnection: () => ({ connection: {} }),
  useWallet: () => ({ connected: false, publicKey: null }),
}))
vi.mock('@solana/wallet-adapter-react-ui', () => ({ useWalletModal: () => ({ setVisible: vi.fn() }) }))

afterEach(() => vi.unstubAllGlobals())

function renderPage(hash: string) {
  vi.stubGlobal('window', { location: { hash, search: '' } })
  return renderToStaticMarkup(<App />)
}

it('shows an archived, noninteractive quote on the landing and lets visitors browse without a wallet', () => {
  const html = renderPage('#home')
  expect(html).toMatch(/<h1[^>]*>Know your price <em>before you sign\.<\/em><\/h1>/)
  expect(html).toContain('58.7¢')
  expect(html).toContain('61.4¢')
  expect(html).toContain('5 mUSDC')
  expect(html).toContain('8.14 YES')
  expect(html).toContain('Archived devnet quote · Not a fill')
  expect(html).toMatch(/href="#markets">Explore markets/)
  expect(html).toMatch(/<div hidden="">\s*<div class="wallet-funding">/)
})

it('keeps wallet funding on Markets and does not show the archived example there', () => {
  const html = renderPage('#markets')
  expect(html).toContain('Connect wallet')
  expect(html).toContain('Claim faucet')
  expect(html).not.toMatch(/<div hidden="">\s*<div class="wallet-funding">/)
  expect(html).not.toContain('Archived devnet quote')
})

it('explains the review sequence and ends with a direct path to devnet markets', () => {
  const html = renderPage('#how-it-works')
  expect(html).toContain('Read the order, not just the odds.')
  expect(html).toContain('Price at your size')
  expect(html).toContain('Minimum shares')
  expect(html).toContain('How it resolves')
  expect(html).toContain('manual resolution')
  expect(html).toMatch(/href="#markets">Open devnet markets/)
  expect(html).toMatch(/<div hidden="">\s*<div class="wallet-funding">/)
})

it('distinguishes a disconnected wallet from an empty positions ledger', () => {
  const html = renderPage('#positions')
  expect(html).toContain('My positions')
  expect(html).toContain('Wallet not connected')
  expect(html).toContain('Connect a devnet wallet')
  expect(html).not.toContain('No positions in the tracked markets')
})
