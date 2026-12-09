import { setState, dkey } from './store'

// Pas de l'appli Santé, envoyés par le Raccourci iPhone vers Supabase
export const STEPS_URL = 'https://cscjcaypqmhbetrzgojb.supabase.co/functions/v1/grind-steps'
export const SHORTCUT_NAME = 'Grind Pas'

export function newToken() {
  const b = crypto.getRandomValues(new Uint8Array(24))
  return btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

// Récupère les pas du serveur et les met dans l'appli (le serveur fait foi pour ces jours-là)
export async function pullSteps(token, days = 60) {
  if (!token) return { ok: false }
  try {
    const r = await fetch(`${STEPS_URL}?token=${encodeURIComponent(token)}&days=${days}`)
    const j = await r.json()
    if (!j.ok) return { ok: false, error: j.error }
    setState((s) => {
      const steps = { ...s.steps }
      j.days.forEach((d) => { steps[d.day] = d.steps })
      const last = j.days.at(-1)
      return {
        ...s, steps,
        sync: { ...s.sync, lastPull: Date.now(), connected: s.sync.connected || j.days.length > 0, lastUpdate: last ? last.updated_at : s.sync.lastUpdate, todayFromHealth: j.days.some((d) => d.day === dkey()) },
      }
    })
    return { ok: true, count: j.days.length }
  } catch {
    return { ok: false, error: 'Pas de connexion' }
  }
}

// Lance le Raccourci : iOS l'exécute puis revient sur l'appli
export function runShortcut() {
  location.href = `shortcuts://run-shortcut?name=${encodeURIComponent(SHORTCUT_NAME)}`
}

// Synchro auto : au lancement, au retour sur l'appli, et chaque minute quand elle est ouverte
export function startAutoSync(getToken) {
  const go = () => { const t = getToken(); if (t && document.visibilityState === 'visible') pullSteps(t) }
  go()
  const onVis = () => go()
  document.addEventListener('visibilitychange', onVis)
  const id = setInterval(go, 60000)
  return () => { document.removeEventListener('visibilitychange', onVis); clearInterval(id) }
}

export function ago(ts) {
  if (!ts) return 'jamais'
  const m = Math.round((Date.now() - new Date(ts).getTime()) / 60000)
  if (m < 1) return "à l'instant"
  if (m < 60) return `il y a ${m} min`
  const h = Math.round(m / 60)
  return h < 24 ? `il y a ${h} h` : `il y a ${Math.round(h / 24)} j`
}
