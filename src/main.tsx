import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

import '@fontsource-variable/bodoni-moda/opsz.css'
import '@fontsource-variable/bodoni-moda/opsz-italic.css'
import '@fontsource-variable/manrope/wght.css'
import './styles/tokens.css'
import './styles/global.css'
import './styles/cutouts.css'

import { App } from './App'
import { FlavourProvider } from './theme/FlavourContext'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <FlavourProvider>
      <App />
    </FlavourProvider>
  </StrictMode>,
)
