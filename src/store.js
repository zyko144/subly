import { useEffect, useState, useCallback } from 'react'

const KEY = 'ignite-v1'

export const pad = (n) => String(n).padStart(2, '0')
export const dkey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const parseKey = (k) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d) }
export const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x }

export const SESSION_TYPES = ['Push', 'Pull', 'Legs', 'Haut du corps', 'Bas du corps', 'Full body', 'Cardio', 'Autre']

const defaults = () => ({
  profile: { name: 'Ath', weight: 75 },
  goals: { steps: 10000, kcal: 500, minutes: 45, sessionsPerWeek: 4 },
  steps: {},          // { 'YYYY-MM-DD': number }
  plan: {},           // { date: { type: 'workout'|'rest', label } }
  done: {},           // { date: { label, note, time, source: 'gps'|'manuel' } }
  workouts: [],       // [{ id, date, name, exercises: [{ name, sets: [{ reps, kg }] }] }]
  gym: null,          // { name, lat, lng, radius }
  weekTemplate: { 1: 'Push', 2: 'Pull', 3: 'rest', 4: 'Legs', 5: 'Full body', 6: 'rest', 0: 'rest' },
  dismissed: {},      // { date: true } popup salle ignoré
  demo: false,
})

// Données de démo pour voir l'appli vivante dès le premier lancement
export function seedDemo(s) {
  const today = new Date()
  const steps = {}, done = {}, plan = {}, workouts = []
  const labels = ['Push', 'Pull', 'Legs', 'Full body']
  for (let i = 1; i < 340; i++) {
    const d = addDays(today, -i), k = dkey(d)
    steps[k] = Math.round(4500 + Math.random() * 9000)
    const dow = d.getDay()
    if ([1, 2, 4, 5].includes(dow) && Math.random() > 0.18) {
      const label = labels[[1, 2, 4, 5].indexOf(dow)]
      done[k] = { label, note: '', time: `${17 + Math.floor(Math.random() * 3)}:${pad(Math.floor(Math.random() * 60))}`, source: Math.random() > 0.3 ? 'gps' : 'manuel' }
      if (i < 40) workouts.push({
        id: k, date: k, name: label,
        exercises: label === 'Push'
          ? [{ name: 'Développé couché', sets: [{ reps: 8, kg: 70 }, { reps: 8, kg: 70 }, { reps: 6, kg: 75 }] }, { name: 'Dips', sets: [{ reps: 12, kg: 0 }, { reps: 10, kg: 0 }] }]
          : label === 'Legs'
            ? [{ name: 'Squat', sets: [{ reps: 6, kg: 100 }, { reps: 6, kg: 100 }, { reps: 5, kg: 105 }] }, { name: 'Leg press', sets: [{ reps: 12, kg: 180 }] }]
            : [{ name: 'Tractions', sets: [{ reps: 8, kg: 0 }, { reps: 7, kg: 0 }] }, { name: 'Rowing barre', sets: [{ reps: 10, kg: 60 }, { reps: 10, kg: 60 }] }],
      })
    } else if (dow === 0 || dow === 6 || dow === 3) {
      plan[k] = { type: 'rest' }
    }
  }
  steps[dkey(today)] = 6842
  for (let i = 0; i < 21; i++) {
    const d = addDays(today, i), k = dkey(d), t = s.weekTemplate[d.getDay()]
    if (i === 0) continue
    plan[k] = t === 'rest' ? { type: 'rest' } : { type: 'workout', label: t }
  }
  plan[dkey(today)] = { type: 'workout', label: s.weekTemplate[today.getDay()] === 'rest' ? 'Full body' : s.weekTemplate[today.getDay()] }
  return {
    ...s, steps, done, plan, workouts, demo: true,
    gym: s.gym || { name: 'Basic-Fit Centre', lat: 48.8566, lng: 2.3522, radius: 120 },
  }
}

function load() {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return { ...defaults(), ...JSON.parse(raw) }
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
  setState(demo ? seedDemo(defaults()) : defaults())
}

export function useStore() {
  const [s, set] = useState(state)
  useEffect(() => { subs.add(set); return () => subs.delete(set) }, [])
  return [s, useCallback(setState, [])]
}

// Statistiques dérivées
export function activity(s, k = dkey()) {
  const steps = s.steps[k] || 0
  const wo = s.done[k] ? 45 : 0
  const kcal = Math.round(steps * 0.04 + (s.done[k] ? 320 : 0))
  const minutes = Math.round(steps / 110 + wo)
  return { steps, kcal, minutes, km: (steps * 0.00075).toFixed(1) }
}

export function streak(s) {
  // jours consécutifs "dans le plan" : séance faite ou repos planifié, sans trou
  let n = 0, d = new Date()
  if (!s.done[dkey(d)]) d = addDays(d, -1)
  for (;;) {
    const k = dkey(d)
    if (s.done[k]) n++
    else if (s.plan[k]?.type === 'rest' || s.weekTemplate[d.getDay()] === 'rest') { /* le repos ne casse pas la série */ }
    else break
    d = addDays(d, -1)
    if (n > 999) break
  }
  return n
}

export function countDone(s, from, to) {
  return Object.keys(s.done).filter((k) => k >= from && k <= to).length
}
