import { useEffect, useState, useCallback } from 'react'

const KEY = 'grind-v2'
const OLD_KEYS = ['grind-v1']

export const pad = (n) => String(n).padStart(2, '0')
export const dkey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const parseKey = (k) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d) }
export const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x }

// Séances proposées au questionnaire (on peut en cocher plusieurs et ajouter les siennes)
export const SESSION_CHOICES = ['Pecs épaules triceps', 'Dos biceps', 'Jambes', 'Pecs épaules', 'Pecs biceps', 'Dos triceps', 'Pecs épaules biceps', 'Dos', 'Épaules', 'Bras', 'Haut du corps', 'Bas du corps', 'Full body', 'Abdos', 'Cardio']
export const DEFAULT_SESSIONS = ['Pecs épaules triceps', 'Dos biceps', 'Jambes', 'Haut du corps']
export const sessionsOf = (s) => (s.profile.sessions?.length ? s.profile.sessions : DEFAULT_SESSIONS)

export const GOALS = {
  lose: { label: 'Perdre du gras', emoji: '🔥', kcal: -450 },
  muscle: { label: 'Prendre du muscle', emoji: '💪', kcal: 300 },
  fit: { label: 'Être en forme', emoji: '⚡', kcal: 0 },
  strength: { label: 'Devenir plus fort', emoji: '🏋️', kcal: 150 },
}
export const LEVELS = { beginner: 'Débutant', inter: 'Intermédiaire', advanced: 'Confirmé' }

/* ---------- Plan perso calculé depuis le profil ---------- */
export function calcPlan(p) {
  const w = p.weight || 75, h = p.height || 175, a = p.age || 25
  // Mifflin-St Jeor
  const bmr = Math.round(10 * w + 6.25 * h - 5 * a + (p.sex === 'f' ? -161 : 5))
  const activity = 1.2 + Math.min(p.freq || 3, 6) * 0.075 // 0 séance → 1.2, 6 → 1.65
  const tdee = Math.round(bmr * activity)
  const kcal = Math.round((tdee + (GOALS[p.goal]?.kcal || 0)) / 10) * 10
  const protein = Math.round(w * (p.goal === 'muscle' || p.goal === 'strength' ? 2 : p.goal === 'lose' ? 2.2 : 1.6))
  const fat = Math.round((kcal * 0.27) / 9)
  const carbs = Math.max(0, Math.round((kcal - protein * 4 - fat * 9) / 4))
  const water = Math.round((w * 0.035 + (p.freq || 3) * 0.08) * 10) / 10
  const steps = p.goal === 'lose' ? 10000 : p.goal === 'fit' ? 9000 : 8000
  const bmi = Math.round((w / (h / 100) ** 2) * 10) / 10
  return { bmr, tdee, kcal, protein, fat, carbs, water, steps, bmi }
}

// Programme : les séances choisies tournent sur les jours choisis
export function programFor(freq, days, sessions = DEFAULT_SESSIONS) {
  const list = sessions.length ? sessions : DEFAULT_SESSIONS
  const chosen = (days?.length ? days : [1, 3, 5, 2, 4, 6].slice(0, freq)).slice().sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7))
  const t = { 0: 'rest', 1: 'rest', 2: 'rest', 3: 'rest', 4: 'rest', 5: 'rest', 6: 'rest' }
  chosen.forEach((d, i) => { t[d] = list[i % list.length] })
  return t
}

const defaults = () => ({
  onboarded: false,
  profile: { name: '', sex: 'm', age: 25, height: 178, weight: 78, targetWeight: 74, goal: 'muscle', level: 'inter', freq: 4, duration: 60, days: [1, 2, 4, 5], sessions: DEFAULT_SESSIONS, gymTime: '18:00' },
  goals: { steps: 10000, kcal: 500, minutes: 45, sessionsPerWeek: 4, water: 2.8, kcalFood: 2600, protein: 156 },
  steps: {}, plan: {}, done: {}, workouts: [], water: {}, weights: [],
  gym: null,
  weekTemplate: { 1: 'Pecs épaules triceps', 2: 'Dos biceps', 3: 'rest', 4: 'Jambes', 5: 'Haut du corps', 6: 'rest', 0: 'rest' },
  dismissed: {}, demo: false,
  push: { enabled: false, endpoint: null, reminder: false },
  pause: { on: false, until: null },
  chats: [], chatId: null,
  timer: { endAt: null, total: 90, left: null, last: 90 },
  member: { id: null, code: null, invites: 0, premiumUntil: null, referred: false },
  coachUse: { day: '', n: 0 },
  theme: 'orange',
  paywall: null, coachAsk: null,
  why: { text: '', photo: null },
  live: { n: 0, at: 0 }, music: null,
  native: { steps: false, fence: null },
  weather: null, bagReady: null, deal: null, photos: [], photoSkip: null, coachMem: [], backup: null, backupAck: null, lifts: {}, liftLast: null,
})

function load() {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) { const d = defaults(), p = JSON.parse(raw); p.plan = Object.fromEntries(Object.entries(p.plan || {}).filter(([, v]) => v && (v.type !== 'rest' || v.user))); if (p.chat?.length && !p.chats?.length) { const id = 'c' + Date.now(); p.chats = [{ id, title: (p.chat.find((m) => m.role === 'user')?.content || 'Conversation').slice(0, 60), updatedAt: Date.now(), messages: p.chat }]; p.chatId = id } delete p.chat; return { ...d, ...p, profile: { ...d.profile, ...p.profile }, goals: { ...d.goals, ...p.goals }, push: { ...d.push, ...p.push }, pause: { ...d.pause, ...p.pause }, timer: { ...d.timer, ...p.timer }, member: { ...d.member, ...p.member }, native: { ...d.native, ...p.native }, paywall: null, wrappedOpen: null, act: null } }
  } catch { /* stockage indisponible */ }
  // Nouveau départ à zéro : on ne garde de l'ancienne version que l'abonnement aux notifs
  const fresh = defaults()
  try {
    for (const k of OLD_KEYS) {
      const old = localStorage.getItem(k)
      if (old) { const o = JSON.parse(old); if (o.push?.enabled) fresh.push = o.push; localStorage.removeItem(k) }
    }
    localStorage.setItem(KEY, JSON.stringify(fresh))
  } catch { /* ignore */ }
  return fresh
}

let state = load()
const subs = new Set()

export const getState = () => state

export function setState(fn) {
  state = typeof fn === 'function' ? fn(state) : { ...state, ...fn }
  try { localStorage.setItem(KEY, JSON.stringify(state)) } catch { /* ignore */ }
  subs.forEach((f) => f(state))
}
export function resetAll() {
  setState({ ...defaults(), push: state.push })
}

export function useStore() {
  const [s, set] = useState(state)
  useEffect(() => { subs.add(set); return () => subs.delete(set) }, [])
  return [s, useCallback(setState, [])]
}

// Appliquer le profil du questionnaire : objectifs + programme + calendrier
export function applyProfile(profile) {
  const plan = calcPlan(profile)
  const t = programFor(profile.freq, profile.days, profile.sessions)
  setState((s) => {
    const p = { ...s.plan }
    for (let i = 0; i < 8 * 7; i++) {
      const d = addDays(new Date(), i), k = dkey(d)
      if (s.done[k] || p[k]?.type === 'pause' || p[k]?.user) continue
      if (t[d.getDay()] === 'rest') { if (!p[k]?.user) delete p[k] } else p[k] = { type: 'workout', label: t[d.getDay()] }
    }
    const weights = [...s.weights.filter((w) => w.date !== dkey()), { date: dkey(), kg: profile.weight }].sort((a, b) => a.date.localeCompare(b.date))
    return {
      ...s, onboarded: true, profile, weekTemplate: t, plan: p, weights,
      goals: { ...s.goals, steps: plan.steps, sessionsPerWeek: profile.freq, minutes: Math.max(30, Math.round(profile.duration * 0.6)), water: plan.water, kcalFood: plan.kcal, protein: plan.protein },
    }
  })
}

// Le programme se prolonge tout seul : la semaine type remplit les jours après le dernier jour planifié (8 semaines d'avance)
export function extendPlan() {
  const s = getState()
  if (!s.onboarded || s.pause?.on) return
  const last = Object.keys(s.plan).sort().pop() || ''
  if (last >= dkey(addDays(new Date(), 4 * 7))) return
  setState((st) => {
    const plan = { ...st.plan }
    for (let i = 0; i < 8 * 7; i++) {
      const d = addDays(new Date(), i), k = dkey(d), t = st.weekTemplate[d.getDay()]
      if (k > last && !st.done[k] && !plan[k] && t && t !== 'rest') plan[k] = { type: 'workout', label: t }
    }
    return { ...st, plan }
  })
}

/* ---------- Stats dérivées ---------- */
export function activity(s, k = dkey()) {
  const steps = s.steps[k] || 0
  const wo = s.done[k] ? (s.profile.duration || 45) : 0
  const kcal = Math.round(steps * 0.04 * ((s.profile.weight || 75) / 75) + (s.done[k] ? 320 : 0))
  const minutes = Math.round(steps / 110 + wo * 0.7)
  return { steps, kcal, minutes, km: (steps * 0.00075).toFixed(1) }
}

export function streak(s) {
  let n = 0, d = new Date()
  if (!s.done[dkey(d)]) d = addDays(d, -1)
  for (let guard = 0; guard < 1000; guard++) {
    const k = dkey(d)
    if (s.done[k]) n++
    else if (!(s.plan[k]?.type === 'rest' || s.plan[k]?.type === 'pause' || (!s.plan[k] && s.weekTemplate[d.getDay()] === 'rest'))) break
    d = addDays(d, -1)
  }
  return n
}

export function countDone(s, from, to) {
  return Object.keys(s.done).filter((k) => k >= from && k <= to).length
}

/* ---------- Succès ---------- */
export function badges(s) {
  const total = Object.keys(s.done).length
  const st = streak(s)
  const gps = Object.values(s.done).filter((d) => d.source === 'gps').length
  const kinds = new Set(Object.values(s.done).map((d) => d.label)).size
  return [
    { id: 'first', icon: 'target', name: 'Première séance', desc: '1 séance faite', got: total >= 1, p: Math.min(total, 1) / 1 },
    { id: 's10', icon: 'ten', name: 'Régulier', desc: '10 séances', got: total >= 10, p: Math.min(total / 10, 1) },
    { id: 's50', icon: 'medal', name: 'Habitué', desc: '50 séances', got: total >= 50, p: Math.min(total / 50, 1) },
    { id: 's100', icon: 'crown', name: 'Centurion', desc: '100 séances', got: total >= 100, p: Math.min(total / 100, 1) },
    { id: 'st7', icon: 'flame', name: 'En feu', desc: 'Série de 7 jours', got: st >= 7, p: Math.min(st / 7, 1) },
    { id: 'st30', icon: 'comet', name: 'Inarrêtable', desc: 'Série de 30 jours', got: st >= 30, p: Math.min(st / 30, 1) },
    { id: 'gps', icon: 'pin', name: 'Pilier de salle', desc: '20 arrivées détectées', got: gps >= 20, p: Math.min(gps / 20, 1) },
    { id: 'var', icon: 'weight', name: 'Complet', desc: '4 séances différentes', got: kinds >= 4, p: Math.min(kinds / 4, 1) },
  ]
}

/* ---------- Mode pause ---------- */
export function startPause(until) {
  const end = until ? parseKey(until) : addDays(new Date(), 60)
  setState((s) => {
    const plan = { ...s.plan }
    for (let d = new Date(); dkey(d) <= dkey(end); d = addDays(d, 1)) { const k = dkey(d); if (!s.done[k]) plan[k] = { type: 'pause' } }
    return { ...s, plan, pause: { on: true, until: until || null } }
  })
}
export function endPause() {
  setState((s) => {
    const plan = { ...s.plan }
    for (let i = 0; i < 70; i++) {
      const d = addDays(new Date(), i), k = dkey(d)
      if (plan[k]?.type === 'pause') { const t = s.weekTemplate[d.getDay()]; if (t === 'rest') delete plan[k]; else plan[k] = { type: 'workout', label: t } }
    }
    return { ...s, plan, pause: { on: false, until: null } }
  })
}

/* ---------- Séance ratée à décaler ---------- */
export function missedSession(s) {
  if (s.pause?.on) return null
  for (let i = 1; i <= 3; i++) {
    const k = dkey(addDays(new Date(), -i)), p = s.plan[k]
    if (p?.type === 'workout' && !s.done[k] && !p.skipped) return { k, label: p.label, ago: i }
  }
  return null
}
export function freeDay(s) {
  for (let i = 0; i < 7; i++) {
    const k = dkey(addDays(new Date(), i)), p = s.plan[k]
    if (!s.done[k] && (!p || p.type === 'rest')) return { k, i }
  }
  return null
}
export function moveMissed(s, missed, target) {
  setState((st) => ({ ...st, plan: { ...st.plan, [missed.k]: { ...st.plan[missed.k], skipped: true, movedTo: target.k }, [target.k]: { type: 'workout', label: missed.label } } }))
}
export function skipMissed(missed) {
  setState((st) => ({ ...st, plan: { ...st.plan, [missed.k]: { ...st.plan[missed.k], skipped: true } } }))
}

// Jour de repos déclaré par l'utilisateur (bleu + lune)
export function markRest(k) {
  setState((st) => { const d = { ...st.done }; delete d[k]; return { ...st, done: d, plan: { ...st.plan, [k]: { type: 'rest', user: true } } } })
}

/* ---------- Grind+ (premium) ---------- */
export const FREE_COACH = 3 // messages offerts par jour au coach
export const PRICES = { month: '3,99 €', year: '29,99 €', yearPerMonth: '2,50 €' }
export function isPremium(s) { return !!(s.member?.premiumUntil && new Date(s.member.premiumUntil) > new Date()) }
export function coachLeft(s) { if (isPremium(s)) return Infinity; const u = s.coachUse || {}; return Math.max(0, FREE_COACH - (u.day === dkey() ? u.n : 0)) }
export function spendCoach() { setState((st) => { const u = st.coachUse || {}; const n = u.day === dkey() ? u.n + 1 : 1; return { ...st, coachUse: { day: dkey(), n } } }) }
export function refundCoach() { setState((st) => { const u = st.coachUse || {}; return u.day === dkey() && u.n > 0 ? { ...st, coachUse: { day: u.day, n: u.n - 1 } } : st }) }
export function openPaywall(why = 'general') { setState((st) => ({ ...st, paywall: why })) }
// Joker de série : 2 par mois, réservé à Grind+. Le jour raté devient un repos (la série tient)
export function jokersLeft(s) { const m = dkey().slice(0, 7); return Math.max(0, 2 - Object.entries(s.plan).filter(([k, v]) => v?.joker && (typeof v.joker === 'string' ? v.joker : k).slice(0, 7) === m).length) }
export function spendJoker(k) { setState((st) => ({ ...st, plan: { ...st.plan, [k]: { type: 'rest', user: true, joker: dkey() } } })) }
export const THEMES = {
  orange: { name: 'Orange', o1: '#ff5e00', o2: '#ff8a1f', o3: '#ffb547' },
  rouge: { name: 'Rouge', o1: '#e8202a', o2: '#ff4d4d', o3: '#ff8a80' },
  violet: { name: 'Violet', o1: '#7c3aed', o2: '#9b6bff', o3: '#c4a8ff' },
  bleu: { name: 'Bleu', o1: '#1d6bff', o2: '#4d8dff', o3: '#8fb6ff' },
  vert: { name: 'Vert', o1: '#12b76a', o2: '#32d583', o3: '#7ee2b0' },
  or: { name: 'Or', o1: '#c99400', o2: '#e5b52e', o3: '#f5d77a' },
}
