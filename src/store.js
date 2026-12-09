import { useEffect, useState, useCallback } from 'react'

const KEY = 'grind-v1'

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
  profile: { name: '', sex: 'm', age: 25, height: 178, weight: 78, targetWeight: 74, goal: 'muscle', level: 'inter', freq: 4, duration: 60, days: [1, 2, 4, 5], sessions: DEFAULT_SESSIONS },
  goals: { steps: 10000, kcal: 500, minutes: 45, sessionsPerWeek: 4, water: 2.8, kcalFood: 2600, protein: 156 },
  steps: {}, plan: {}, done: {}, workouts: [], water: {}, weights: [],
  gym: null,
  weekTemplate: { 1: 'Pecs épaules triceps', 2: 'Dos biceps', 3: 'rest', 4: 'Jambes', 5: 'Haut du corps', 6: 'rest', 0: 'rest' },
  dismissed: {}, demo: false,
  sync: { token: '', connected: false, lastPull: 0, lastUpdate: null, todayFromHealth: false },
})

// Données de démo pour voir l'appli vivante
export function seedDemo(s) {
  const today = new Date()
  const steps = {}, done = {}, plan = {}, workouts = [], water = {}, weights = []
  const labels = DEFAULT_SESSIONS
  for (let i = 1; i < 340; i++) {
    const d = addDays(today, -i), k = dkey(d)
    steps[k] = Math.round(4500 + Math.random() * 9000)
    if (i < 30) water[k] = Math.round((1.4 + Math.random() * 1.6) * 4) / 4
    if (i % 4 === 0 && i < 120) weights.push({ date: k, kg: Math.round((s.profile.weight + 3.5 * (i / 120) + (Math.random() - 0.5) * 0.8) * 10) / 10 })
    const dow = d.getDay()
    if ([1, 2, 4, 5].includes(dow) && Math.random() > 0.18) {
      const label = labels[[1, 2, 4, 5].indexOf(dow)]
      done[k] = { label, note: '', time: `${17 + Math.floor(Math.random() * 3)}:${pad(Math.floor(Math.random() * 60))}`, source: Math.random() > 0.3 ? 'gps' : 'manuel' }
    } else if (dow === 0 || dow === 6 || dow === 3) plan[k] = { type: 'rest' }
  }
  steps[dkey(today)] = 6842
  water[dkey(today)] = 1.25
  weights.unshift({ date: dkey(today), kg: s.profile.weight })
  for (let i = 0; i < 21; i++) {
    const d = addDays(today, i), k = dkey(d), t = s.weekTemplate[d.getDay()]
    plan[k] = t === 'rest' ? { type: 'rest' } : { type: 'workout', label: t }
  }
  if (plan[dkey(today)].type === 'rest') plan[dkey(today)] = { type: 'workout', label: 'Haut du corps' }
  return { ...s, steps, done, plan, workouts, water, weights: weights.reverse(), demo: true, gym: s.gym || { name: 'Basic-Fit Centre', lat: 48.8566, lng: 2.3522, radius: 120 } }
}

function load() {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) { const d = defaults(), p = JSON.parse(raw); return { ...d, ...p, profile: { ...d.profile, ...p.profile }, goals: { ...d.goals, ...p.goals }, sync: { ...d.sync, ...p.sync } } }
  } catch { /* stockage indisponible */ }
  const seeded = seedDemo(defaults())
  try { localStorage.setItem(KEY, JSON.stringify(seeded)) } catch { /* ignore */ }
  return seeded
}

let state = load()
const subs = new Set()

export function setState(fn) {
  state = typeof fn === 'function' ? fn(state) : { ...state, ...fn }
  try { localStorage.setItem(KEY, JSON.stringify(state)) } catch { /* ignore */ }
  subs.forEach((f) => f(state))
}
export function resetAll(demo) {
  const d = defaults()
  setState(demo ? { ...seedDemo(d), onboarded: true, profile: { ...d.profile, name: state.profile.name }, sync: state.sync } : { ...d, sync: state.sync })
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
      if (s.done[k]) continue
      p[k] = t[d.getDay()] === 'rest' ? { type: 'rest' } : { type: 'workout', label: t[d.getDay()] }
    }
    const weights = [...s.weights.filter((w) => w.date !== dkey()), { date: dkey(), kg: profile.weight }].sort((a, b) => a.date.localeCompare(b.date))
    return {
      ...s, onboarded: true, profile, weekTemplate: t, plan: p, weights,
      goals: { ...s.goals, steps: plan.steps, sessionsPerWeek: profile.freq, minutes: Math.max(30, Math.round(profile.duration * 0.6)), water: plan.water, kcalFood: plan.kcal, protein: plan.protein },
    }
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
    else if (!(s.plan[k]?.type === 'rest' || (!s.plan[k] && s.weekTemplate[d.getDay()] === 'rest'))) break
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
  const maxSteps = Math.max(0, ...Object.values(s.steps))
  const gps = Object.values(s.done).filter((d) => d.source === 'gps').length
  const kinds = new Set(Object.values(s.done).map((d) => d.label)).size
  const waterDays = Object.values(s.water).filter((l) => l >= s.goals.water).length
  return [
    { id: 'first', icon: 'target', name: 'Première séance', desc: '1 séance faite', got: total >= 1, p: Math.min(total, 1) / 1 },
    { id: 's10', icon: 'ten', name: 'Régulier', desc: '10 séances', got: total >= 10, p: Math.min(total / 10, 1) },
    { id: 's50', icon: 'medal', name: 'Habitué', desc: '50 séances', got: total >= 50, p: Math.min(total / 50, 1) },
    { id: 's100', icon: 'crown', name: 'Centurion', desc: '100 séances', got: total >= 100, p: Math.min(total / 100, 1) },
    { id: 'st7', icon: 'flame', name: 'En feu', desc: 'Série de 7 jours', got: st >= 7, p: Math.min(st / 7, 1) },
    { id: 'st30', icon: 'comet', name: 'Inarrêtable', desc: 'Série de 30 jours', got: st >= 30, p: Math.min(st / 30, 1) },
    { id: 'k10', icon: 'shoe', name: '10 000 pas', desc: 'En une journée', got: maxSteps >= 10000, p: Math.min(maxSteps / 10000, 1) },
    { id: 'k20', icon: 'rocket', name: 'Marathonien', desc: '20 000 pas en un jour', got: maxSteps >= 20000, p: Math.min(maxSteps / 20000, 1) },
    { id: 'gps', icon: 'pin', name: 'Pilier de salle', desc: '20 arrivées détectées', got: gps >= 20, p: Math.min(gps / 20, 1) },
    { id: 'var', icon: 'weight', name: 'Complet', desc: '4 séances différentes', got: kinds >= 4, p: Math.min(kinds / 4, 1) },
    { id: 'h2o', icon: 'drop', name: 'Hydraté', desc: 'Objectif eau 7 jours', got: waterDays >= 7, p: Math.min(waterDays / 7, 1) },
  ]
}
