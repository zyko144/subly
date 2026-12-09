import { setState } from './store'

// Notifications « T'es allé à la salle ? » (Web Push + Supabase)
const FN = 'https://cscjcaypqmhbetrzgojb.supabase.co/functions/v1/grind-push'
const VAPID = 'BE-Ne8DrrC9BbHuNlqS8SIkBFcrVQTRmGI3x6R0oq7bD2YIhEool0_GhCOKYDWE5F1vbhHLTKVw0SS6tjRF7-YA'

export const isIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent)
export const isInstalled = () => window.matchMedia?.('(display-mode: standalone)').matches || navigator.standalone === true
export const pushSupported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window
// Sur iPhone, Apple n'autorise les notifs que si Grind est ajouté à l'écran d'accueil
export const needsInstall = () => isIOS() && !isInstalled()

export function registerSW() {
  if (!('serviceWorker' in navigator) || location.protocol !== 'https:') return
  navigator.serviceWorker.register('/sw.js').catch(() => {})
}

const b64 = (s) => { const p = '='.repeat((4 - (s.length % 4)) % 4); const r = atob((s + p).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(r, (c) => c.charCodeAt(0)) }

// Heure du rappel = heure de salle + durée de séance
export function notifyTime(profile) {
  const [h, m] = (profile.gymTime || '18:00').split(':').map(Number)
  const t = h * 60 + m + (profile.duration || 60)
  return `${String(Math.floor(t / 60) % 24).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`
}

async function post(body) {
  const r = await fetch(FN, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
  return r.json()
}

export async function enablePush(s) {
  if (!pushSupported()) return { ok: false, error: needsInstall() ? 'install' : 'Ton navigateur ne gère pas les notifs' }
  const perm = await Notification.requestPermission()
  if (perm !== 'granted') return { ok: false, error: 'Notifs refusées dans les réglages' }
  const reg = await navigator.serviceWorker.register('/sw.js')
  await navigator.serviceWorker.ready
  const sub = (await reg.pushManager.getSubscription()) || (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(VAPID) }))
  const j = await post({ action: 'subscribe', subscription: sub.toJSON(), time: notifyTime(s.profile), program: s.weekTemplate, tz: Intl.DateTimeFormat().resolvedOptions().timeZone })
  if (!j.ok) return { ok: false, error: j.error || 'Erreur serveur' }
  setState((st) => ({ ...st, push: { enabled: true, endpoint: sub.endpoint } }))
  return { ok: true }
}

export async function disablePush(s) {
  try {
    const reg = await navigator.serviceWorker.getRegistration()
    const sub = await reg?.pushManager.getSubscription()
    if (s.push?.endpoint) await post({ action: 'unsubscribe', endpoint: s.push.endpoint })
    await sub?.unsubscribe()
  } catch { /* ignore */ }
  setState((st) => ({ ...st, push: { enabled: false, endpoint: null } }))
}

export async function testPush(s) {
  if (!s.push?.endpoint) return { ok: false }
  return post({ action: 'test', endpoint: s.push.endpoint })
}

// Quand l'heure ou le programme changent, on met le serveur à jour
export async function syncPush(s) {
  if (!s.push?.enabled || !pushSupported()) return
  try {
    const reg = await navigator.serviceWorker.getRegistration()
    const sub = await reg?.pushManager.getSubscription()
    if (!sub) return
    await post({ action: 'subscribe', subscription: sub.toJSON(), time: notifyTime(s.profile), program: s.weekTemplate, tz: Intl.DateTimeFormat().resolvedOptions().timeZone })
  } catch { /* hors ligne */ }
}
