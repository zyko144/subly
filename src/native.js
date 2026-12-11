// Version App Store / Play Store (Capacitor).
// Sur le site web, rien de tout ça ne s'active : isNative est faux et chaque fonction ne fait rien.
import { Capacitor, registerPlugin } from '@capacitor/core'
import { getState, setState, dkey, addDays } from './store'

export const isNative = Capacitor.isNativePlatform()
export const platform = Capacitor.getPlatform() // 'ios' | 'android' | 'web'

// Dans l'appli native, les fichiers sont dans le téléphone : les appels /api partent vers le site en ligne
export const API = isNative ? 'https://getgrind.vercel.app' : ''

// Plugin maison (Swift / Kotlin, dans ios/App/App et android/app) : détection de la salle même appli fermée
const GymFence = registerPlugin('GymFence')

/* ---------- Pas (Santé sur iPhone, Health Connect sur Android) ---------- */
let Health = null
const health = async () => (Health ||= (await import('@capgo/capacitor-health')).Health)

export async function stepsAvailable() {
  if (!isNative) return false
  try { return (await (await health()).isAvailable()).available } catch { return false }
}

// Demande l'accès aux pas (popup système une seule fois)
export async function enableSteps() {
  if (!isNative) return false
  try {
    const H = await health()
    if (!(await H.isAvailable()).available) return false
    await H.requestAuthorization({ read: ['steps', 'distance', 'calories'] })
    setState((st) => ({ ...st, native: { ...st.native, steps: true } }))
    await syncSteps()
    return true
  } catch { return false }
}

// Récupère les pas des 7 derniers jours et les range dans s.steps (comme avant sur le web)
export async function syncSteps() {
  if (!isNative || !getState().native?.steps) return
  try {
    const H = await health()
    const start = addDays(new Date(new Date().setHours(0, 0, 0, 0)), -6)
    const { samples } = await H.queryAggregated({ dataType: 'steps', startDate: start.toISOString(), endDate: new Date().toISOString(), bucket: 'day', aggregation: 'sum' })
    const byDay = {}
    for (const x of samples || []) byDay[dkey(new Date(x.startDate))] = Math.round(x.value || 0)
    setState((st) => ({ ...st, steps: { ...st.steps, ...byDay } }))
  } catch { /* accès refusé ou pas de données */ }
}

/* ---------- Salle : détection en arrière-plan ---------- */
// À appeler quand la salle change (ou au lancement) : le téléphone surveille la zone tout seul
export async function watchGym(gym) {
  if (!isNative) return false
  try {
    if (!gym) { await GymFence.stop(); return true }
    if (platform === 'ios') await nativeNotifPermission() // la notif d'arrivée est envoyée par iOS
    const r = await GymFence.start({ lat: gym.lat, lng: gym.lng, radius: Math.max(100, gym.radius || 150), name: gym.name || 'ta salle' })
    setState((st) => ({ ...st, native: { ...st.native, fence: r.granted ? 'always' : 'limited' } }))
    return r.granted
  } catch { return false }
}

// Le natif retient « arrivé à la salle » (même si l'appli était fermée) : on le récupère à l'ouverture
export async function consumeArrival() {
  if (!isNative) return false
  try { const r = await GymFence.consumeArrival(); return !!r.arrived } catch { return false }
}

// On dit au natif que la séance du jour est validée : plus de notif « t'es à la salle » aujourd'hui
export async function markDoneToday() {
  if (!isNative) return
  try { await GymFence.setDoneDay({ day: dkey() }) } catch { /* ignore */ }
}

/* ---------- Notifications locales (pas besoin de serveur en natif) ---------- */
let LN = null
const ln = async () => (LN ||= (await import('@capacitor/local-notifications')).LocalNotifications)

export async function nativeNotifPermission() {
  if (!isNative) return false
  try { const L = await ln(); const p = await L.requestPermissions(); return p.display === 'granted' } catch { return false }
}

const TIMER_ID = 9001
export async function nativeTimer(seconds) {
  if (!isNative) return
  try { const L = await ln(); await L.cancel({ notifications: [{ id: TIMER_ID }] }); await L.schedule({ notifications: [{ id: TIMER_ID, title: 'Repos terminé ⏱️', body: 'Série suivante, go 💪', schedule: { at: new Date(Date.now() + seconds * 1000), allowWhileIdle: true } }] }) } catch { /* ignore */ }
}
export async function nativeTimerCancel() {
  if (!isNative) return
  try { await (await ln()).cancel({ notifications: [{ id: TIMER_ID }] }) } catch { /* ignore */ }
}

// Rappel « T'es allé à la salle ? » : une notif par jour de séance, à l'heure de salle + durée
const REMIND_IDS = [1, 2, 3, 4, 5, 6, 7, ...Array.from({ length: 14 }, (_, i) => 101 + i)] // 1-7 : anciens rappels hebdo ; 101-114 : les 14 prochains jours
export async function nativeReminders(s, time) {
  if (!isNative) return
  try {
    const L = await ln()
    await L.cancel({ notifications: REMIND_IDS.map((id) => ({ id })) })
    if (!s.push?.enabled || s.push.reminder === false || s.pause?.on) return
    const [hour, minute] = time.split(':').map(Number)
    const list = []
    for (let i = 0; i < 14; i++) {
      const at = addDays(new Date(), i); at.setHours(hour, minute, 0, 0)
      const label = s.weekTemplate?.[at.getDay()]
      // Pas de rappel si la séance de ce jour est déjà validée
      if (!label || label === 'rest' || at <= new Date() || s.done?.[dkey(at)]) continue
      list.push({ id: 101 + i, title: 'T\'es allé à la salle ? 🔥', body: `${label} prévu aujourd'hui. Valide ta séance pour garder ta série.`, schedule: { at, allowWhileIdle: true } })
    }
    if (list.length) await L.schedule({ notifications: list })
  } catch { /* ignore */ }
}

/* ---------- Lancement ---------- */
// Au retour sur l'appli : pas à jour + arrivée à la salle détectée pendant que l'appli était fermée
export async function onResume(cb) {
  if (!isNative) return () => {}
  const { App } = await import('@capacitor/app')
  const h = await App.addListener('appStateChange', ({ isActive }) => isActive && cb())
  return () => h.remove()
}

/* ---------- Séance en cours : une notif (mise à jour à chaque série) avec des boutons ---------- */
// Elle s'affiche aussi sur l'Apple Watch / la montre Wear OS quand le téléphone est en veille
const SESSION_ID = 9100
let actionsReady = false
async function sessionActions(L) {
  if (actionsReady) return
  actionsReady = true
  try {
    await L.registerActionTypes({ types: [{ id: 'GRIND_SET', actions: [
      { id: 'again', title: '✓ Même série' },
      { id: 'rest', title: '⏱ Repos' },
    ] }] })
  } catch { /* ignore */ }
}
export async function sessionNotif(title, body) {
  if (!isNative) return
  try {
    const L = await ln()
    await sessionActions(L)
    await L.schedule({ notifications: [{ id: SESSION_ID, title, body, actionTypeId: 'GRIND_SET', ongoing: true, autoCancel: false, group: 'session', extra: { kind: 'session' } }] })
  } catch { /* ignore */ }
}
export async function sessionNotifEnd() {
  if (!isNative) return
  try { await (await ln()).cancel({ notifications: [{ id: SESSION_ID }] }) } catch { /* ignore */ }
}
// Les boutons de la notif (téléphone ou montre)
export async function onNotifAction(cb) {
  if (!isNative) return () => {}
  try {
    const L = await ln()
    await sessionActions(L)
    const h = await L.addListener('localNotificationActionPerformed', (e) => cb(e.actionId, e.notification))
    return () => h.remove()
  } catch { return () => {} }
}

/* ---------- Écrire les séances dans Santé (iPhone) / Health Connect (Android) ---------- */
export async function enableWorkoutWrite() {
  if (!isNative) return false
  try {
    let ok = false
    if (platform === 'ios') ok = (await GymFence.healthAuth()).granted
    else { const H = await health(); if (!(await H.isAvailable()).available) return false; await H.requestAuthorization({ read: ['steps', 'distance', 'calories'], write: ['workouts'] }); ok = true }
    setState((st) => ({ ...st, native: { ...st.native, workouts: ok } }))
    return ok
  } catch { return false }
}
// Une séance validée → une séance « Musculation » dans Santé (une seule fois par jour)
export async function saveWorkoutToHealth(s, k) {
  if (!isNative || !s.native?.workouts || s.native?.saved?.[k]) return
  const d = s.done?.[k]
  if (!d) return
  try {
    const min = Math.max(20, Math.min(180, s.profile?.duration || 60))
    let end = new Date()
    if (d.time && k === dkey()) { const [h, m] = d.time.split(':').map(Number); end = new Date(); end.setHours(h, m, 0, 0); if (d.source === 'manuel' || d.source === 'salle') end = new Date(Math.max(end.getTime(), Date.now() - 5 * 60e3)) }
    const start = new Date(end.getTime() - min * 60e3)
    const kcal = Math.round(min * 5.5 * ((s.profile?.weight || 75) / 75))
    const opts = { startDate: start.toISOString(), endDate: end.toISOString(), calories: kcal, title: `${d.label} · Grind` }
    if (platform === 'ios') await GymFence.saveWorkout(opts)
    else await (await health()).saveWorkout(opts)
    setState((st) => ({ ...st, native: { ...st.native, saved: { ...Object.fromEntries(Object.entries(st.native?.saved || {}).filter(([x]) => x >= dkey(addDays(new Date(), -14)))), [k]: true } } }))
  } catch { /* refusé ou indisponible */ }
}

/* ---------- Raccourcis (appui long sur l'icône) et Siri ---------- */
// iOS : le natif garde l'action demandée (raccourci ou Siri) → on la récupère à l'ouverture
// Android : les raccourcis ouvrent grind://action/<nom>
export async function consumeAction() {
  if (!isNative) return null
  try {
    if (platform === 'ios') return (await GymFence.consumeAction()).action || null
    const { App } = await import('@capacitor/app')
    const r = await App.getLaunchUrl()
    const a = r?.url?.match(/grind:\/\/action\/(\w+)/)?.[1]
    return a && a !== lastUrlAction ? (lastUrlAction = a) : null
  } catch { return null }
}
let lastUrlAction = null
export async function onActionUrl(cb) {
  if (!isNative) return () => {}
  const { App } = await import('@capacitor/app')
  const h = await App.addListener('appUrlOpen', ({ url }) => { const a = url?.match(/grind:\/\/action\/(\w+)/)?.[1]; if (a) cb(a) })
  return () => h.remove()
}
