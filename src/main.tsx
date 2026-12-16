import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './app/App'
import { catalogue } from './content'
import './styles/index.css'
import { applyStoredTheme } from './views/theme'

applyStoredTheme()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {/* Behavioural is local-only: it never shows on the deployed site (ADR-0002). */}
    <App catalogue={catalogue} showBehavioural={__BEHAVIOURAL__} />
  </StrictMode>,
)
