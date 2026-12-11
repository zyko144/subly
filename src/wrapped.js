// Bilan de l'année (façon Wrapped) calculé à partir des données de l'appli
import { parseKey, addDays, dkey } from './store'
import { score, exoInfo } from './lifts'

export const MONTHS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.']
export const MONTHS_FULL = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre']
const DAYS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi']

// Le Wrapped se débloque en décembre (jusqu'à mi-janvier pour l'année d'avant)
export function wrappedYear(now = new Date()) {
  if (now.getMonth() === 11) return now.getFullYear()
  if (now.getMonth() === 0 && now.getDate() <= 15) return now.getFullYear() - 1
  return null
}

export function yearStats(s, year) {
  const y = String(year)
  const days = Object.keys(s.done || {}).filter((k) => k.startsWith(y)).sort()
  const sessions = days.length
  const byMonth = Array(12).fill(0), byDay = Array(7).fill(0), labels = {}
  let hours = 0, hourN = 0
  for (const k of days) {
    const d = parseKey(k)
    byMonth[d.getMonth()]++; byDay[d.getDay()]++
    const l = s.done[k].label || 'Séance'; labels[l] = (labels[l] || 0) + 1
    const t = s.done[k].time
    if (t) { const [h, m] = t.split(':').map(Number); hours += h + m / 60; hourN++ }
  }
  // Plus longue série (jours de séance ou de repos prévus d'affilée, comme la série de l'appli)
  let bestStreak = 0, cur = 0, streakEnd = null
  const set = new Set(days)
  for (let d = new Date(year, 0, 1); d.getFullYear() === year && d <= new Date(); d = addDays(d, 1)) {
    const k = dkey(d)
    const rest = s.plan?.[k]?.type === 'rest' || s.plan?.[k]?.type === 'pause'
    if (set.has(k)) { cur++; if (cur > bestStreak) { bestStreak = cur; streakEnd = k } }
    else if (!rest) cur = 0
  }
  const topMonth = byMonth.indexOf(Math.max(...byMonth))
  const topDay = byDay.indexOf(Math.max(...byDay))
  const fav = Object.entries(labels).sort((a, b) => b[1] - a[1])[0] || null
  const avgHour = hourN ? hours / hourN : null

  // Charges
  let tonnage = 0, sets = 0, prs = 0, reps = 0
  const growth = []
  for (const [name, h] of Object.entries(s.lifts || {})) {
    const ds = Object.keys(h).filter((k) => k.startsWith(y) && h[k]?.length).sort()
    for (const k of ds) for (const st of h[k]) { tonnage += (st.kg || 0) * st.r; sets++; reps += st.r; if (st.pr) prs++ }
    if (ds.length >= 2) {
      const a = Math.max(...h[ds[0]].map(score)), b = Math.max(...h[ds.at(-1)].map(score))
      const first = h[ds[0]].reduce((m, x) => (score(x) > score(m) ? x : m)), last = h[ds.at(-1)].reduce((m, x) => (score(x) > score(m) ? x : m))
      if (a > 0) growth.push({ name, pct: Math.round(((b - a) / a) * 100), first, last, muscle: exoInfo(name)?.muscle })
    }
  }
  growth.sort((a, b) => b.pct - a.pct)

  // Pas
  let steps = 0
  for (const [k, v] of Object.entries(s.steps || {})) if (k.startsWith(y)) steps += v || 0

  const minutes = sessions * (s.profile?.duration || 60)
  const weeksActive = new Set(days.map((k) => { const d = parseKey(k); const m = addDays(d, -((d.getDay() + 6) % 7)); return dkey(m) })).size

  // Le profil de l'année
  const persona = avgHour != null && avgHour < 9 ? { e: '🌅', t: 'Le lève-tôt', d: 'La salle avant tout le monde.' }
    : avgHour != null && avgHour >= 20 ? { e: '🌙', t: 'Le guerrier de nuit', d: 'Quand les autres dorment, toi tu pousses.' }
    : bestStreak >= 21 ? { e: '🔥', t: 'L\'inarrêtable', d: 'Une série que personne ne casse.' }
    : weeksActive >= 40 ? { e: '🧱', t: 'Le régulier', d: 'Semaine après semaine, sans lâcher.' }
    : prs >= 20 ? { e: '🏆', t: 'Le chasseur de records', d: 'Toujours un kilo de plus.' }
    : { e: '💪', t: 'Le déterminé', d: 'T\'avais pas envie. T\'y es allé quand même.' }

  return {
    year, sessions, minutes, byMonth, topMonth, byDay, topDay: DAYS[topDay], topDayN: byDay[topDay], fav, avgHour,
    bestStreak, streakEnd, tonnage, sets, reps, prs, growth: growth.slice(0, 3), steps, weeksActive, persona,
  }
}

// Comparaisons fun pour le tonnage
export function tonFun(kg) {
  const t = kg / 1000
  if (t >= 150) return { e: '🐋', n: Math.round(kg / 150000 * 10) / 10, w: 'baleines bleues' }
  if (t >= 6) return { e: '🐘', n: Math.round(kg / 6000), w: 'éléphants' }
  if (t >= 1.2) return { e: '🚗', n: Math.round(kg / 1200), w: 'voitures' }
  return { e: '🐻', n: Math.max(1, Math.round(kg / 400)), w: 'ours' }
}
