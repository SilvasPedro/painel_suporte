import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { initButtonGloss } from './utils/buttonGloss.js'
import { initPerfMonitor } from './utils/perfMonitor.js'
import { applyDepth, readSavedDepth } from './utils/depthMode.js'
import { applySeason } from './utils/seasonMode.js'
import { applyFont, readSavedFont } from './utils/fontMode.js'
import '@fontsource-variable/montserrat'
import '@fontsource-variable/inter'
import '@fontsource-variable/nunito'
import { registerMessagingServiceWorker } from './services/browserNotifications.js'

applyDepth(readSavedDepth()) // evita piscar em 3D antes do React montar
applySeason()
applyFont(readSavedFont()) // evita piscar na fonte padrão antes do React montar
initButtonGloss()
initPerfMonitor()

// PWA: registra o service worker (cache dos arquivos estáticos, página offline e push) assim que a página carrega
if ('serviceWorker' in navigator) window.addEventListener('load', () => { void registerMessagingServiceWorker() })

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
