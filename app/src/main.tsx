import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Buffer } from 'buffer'
import '@solana/wallet-adapter-react-ui/styles.css'
import './index.css'
// SPL Token can read Buffer during module evaluation, before React mounts.
Object.assign(globalThis, { Buffer })

const root = createRoot(document.getElementById('root')!)
void import('./SolanaProviders.tsx').then(({ default: SolanaProviders }) => {
  root.render(<StrictMode><SolanaProviders /></StrictMode>)
}).catch((error: unknown) => {
  console.error('Preflight startup failed', error)
  root.render(<main className="page-content"><h1>Preflight could not load.</h1><p>Refresh the page to try again.</p></main>)
})