import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@solana/wallet-adapter-react-ui/styles.css'
import './index.css'
import SolanaProviders from './SolanaProviders.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <SolanaProviders />
  </StrictMode>,
)