// Polices (alphabet latin seulement, servies par l'appli elle-même)
import '@fontsource/inter/latin-400.css'
import '@fontsource/inter/latin-500.css'
import '@fontsource/inter/latin-600.css'
import '@fontsource/space-grotesk/latin-500.css'
import '@fontsource/space-grotesk/latin-600.css'
import '@fontsource/space-grotesk/latin-700.css'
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

// Sur iPhone (appli sur l'écran d'accueil), la zone "fixe" s'arrête avant le bas de l'écran.
// On mesure l'écart réel avec une sonde et on pousse la barre de nav tout en bas.
const fitBottom = () => {
  const p = document.createElement('div')
  p.style.cssText = 'position:fixed;top:0;bottom:0;left:0;width:1px;visibility:hidden;pointer-events:none'
  document.body.appendChild(p)
  const h = p.getBoundingClientRect().height
  p.remove()
  const portrait = screen.height > screen.width
  const full = portrait ? screen.height : screen.width
  const standalone = window.navigator.standalone === true
  const gap = standalone ? Math.max(0, Math.min(90, Math.round(full - h))) : 0
  if (!document.documentElement.classList.contains('kb')) document.documentElement.style.setProperty('--gap', `${gap}px`)
}
fitBottom()
setTimeout(fitBottom, 500)
addEventListener('resize', fitBottom)
addEventListener('orientationchange', () => setTimeout(fitBottom, 300))
