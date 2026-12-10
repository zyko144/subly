import { setState } from './store'
import { isNative, nativeNotifPermission, nativeReminders, nativeTimer, nativeTimerCancel } from './native'

// Notifications « T'es allé à la salle ? » (Web Push + Supabase)
const FN = 'https://cscjcaypqmhbetrzgojb.supabase.co/functions/v1/grind-push'
const VAPID = 'BE-Ne8DrrC9BbHuNlqS8SIkBFcrVQTRmGI3x6R0oq7bD2YIhEool0_GhCOKYDWE5F1vbhHLTKVw0SS6tjRF7-YA'

export const isIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent)
export const isInstalled = () => window.matchMedia?.('(display-mode: standalone)').matches || navigator.standalone === true
export const pushSupported = () => isNative || 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window
// Sur iPhone, Apple n'autorise les notifs que si Grind est ajouté à l'écran d'accueil
export const needsInstall = () => !isNative && isIOS() && !isInstalled()

export function registerSW() {
  if (isNative || !('serviceWorker' in navigator) || (location.protocol !== 'https:' && location.hostname !== 'localhost')) return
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

export async function enablePush(s, { reminder = true } = {}) {
  if (isNative) {
    if (!(await nativeNotifPermission())) return { ok: false, error: 'Notifs refusées dans les réglages' }
    const push = { enabled: true, endpoint: 'native', reminder }
    setState((st) => ({ ...st, push }))
    await nativeReminders({ ...s, push }, notifyTime(s.profile))
    return { ok: true }
  }
  if (!pushSupported()) return { ok: false, error: needsInstall() ? 'install' : 'Ton navigateur ne gère pas les notifs' }
  const perm = await Notification.requestPermission()
  if (perm !== 'granted') return { ok: false, error: 'Notifs refusées dans les réglages' }
  const reg = await navigator.serviceWorker.register('/sw.js')
  await navigator.serviceWorker.ready
  const sub = (await reg.pushManager.getSubscription()) || (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(VAPID) }))
  const j = await post({ action: 'subscribe', subscription: sub.toJSON(), time: notifyTime(s.profile), program: programFor(s), reminder, tz: Intl.DateTimeFormat().resolvedOptions().timeZone })
  if (!j.ok) return { ok: false, error: j.error || 'Erreur serveur' }
  setState((st) => ({ ...st, push: { enabled: true, endpoint: sub.endpoint, reminder } }))
  return { ok: true }
}

export async function disablePush(s) {
  if (isNative) { await nativeReminders({ ...s, push: { enabled: false } }, '0:0'); await nativeTimerCancel(); setState((st) => ({ ...st, push: { enabled: false, endpoint: null, reminder: false } })); return }
  try {
    const reg = await navigator.serviceWorker.getRegistration()
    const sub = await reg?.pushManager.getSubscription()
    if (s.push?.endpoint) await post({ action: 'unsubscribe', endpoint: s.push.endpoint })
    await sub?.unsubscribe()
  } catch { /* ignore */ }
  setState((st) => ({ ...st, push: { enabled: false, endpoint: null, reminder: false } }))
}

export async function testPush(s) {
  if (isNative) { const { LocalNotifications: L } = await import('@capacitor/local-notifications'); await L.schedule({ notifications: [{ id: 9002, title: 'Grind 🔥', body: 'Les notifs marchent !', schedule: { at: new Date(Date.now() + 3000) } }] }); return { ok: true } }
  if (!s.push?.endpoint) return { ok: false }
  return post({ action: 'test', endpoint: s.push.endpoint })
}

// Quand l'heure ou le programme changent, on met le serveur à jour
export async function syncPush(s) {
  if (isNative) return nativeReminders(s, notifyTime(s.profile))
  if (!s.push?.enabled || !pushSupported()) return
  try {
    const reg = await navigator.serviceWorker.getRegistration()
    const sub = await reg?.pushManager.getSubscription()
    if (!sub) return
    await post({ action: 'subscribe', subscription: sub.toJSON(), time: notifyTime(s.profile), program: programFor(s), reminder: s.push.reminder !== false, tz: Intl.DateTimeFormat().resolvedOptions().timeZone })
  } catch { /* hors ligne */ }
}

// En pause : aucun jour de séance pour le serveur, donc pas de rappel
const programFor = (s) => (s.pause?.on ? {} : s.weekTemplate)

// Rappel « T'es allé à la salle ? » on/off (l'abonnement reste pour le chrono)
export async function setReminder(s, on) {
  if (!s.push?.enabled) return enablePush(s, { reminder: on })
  setState((st) => ({ ...st, push: { ...st.push, reminder: on } }))
  await syncPush({ ...s, push: { ...s.push, reminder: on } })
  return { ok: true }
}

// Chrono de repos : le serveur envoie « Repos terminé » à la fin (vibre même écran verrouillé)
export async function startTimerPush(s, seconds) {
  if (isNative) { if (s.push?.enabled) await nativeTimer(seconds + 2); return !!s.push?.enabled }
  if (!s.push?.enabled || !s.push.endpoint) return false
  try { return (await post({ action: 'timer', endpoint: s.push.endpoint, seconds })).ok } catch { return false }
}
export async function cancelTimerPush(s) {
  if (isNative) return nativeTimerCancel()
  if (!s.push?.endpoint) return
  try { await post({ action: 'timer_cancel', endpoint: s.push.endpoint }) } catch { /* ignore */ }
}
