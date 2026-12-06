import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Buffer } from 'buffer'
import '@solana/wallet-adapter-react-ui/styles.css'
import './index.css'
import SolanaProviders from './SolanaProviders.tsx'

Object.assign(globalThis, { Buffer })

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <SolanaProviders />
  </StrictMode>,
)