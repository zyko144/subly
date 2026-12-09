import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { registerSW } from './push'

registerSW()

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

// Sur iPhone (appli sur l'écran d'accueil), la zone web s'arrête parfois avant le bas de l'écran.
// On mesure l'écart pour poser la barre de nav vraiment tout en bas.
const fitBottom = () => {
  const standalone = window.navigator.standalone || matchMedia('(display-mode: standalone)').matches
  const vh = window.visualViewport?.height || window.innerHeight
  const portrait = window.innerHeight > window.innerWidth
  const gap = standalone && portrait ? Math.max(0, Math.min(80, screen.height - vh)) : 0
  if (!document.documentElement.classList.contains('kb')) document.documentElement.style.setProperty('--gap', `${gap}px`)
}
fitBottom()
addEventListener('resize', fitBottom)
addEventListener('orientationchange', () => setTimeout(fitBottom, 300))
