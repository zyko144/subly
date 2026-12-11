// Séries notées : s.lifts = { "Développé couché": { "2026-12-11": [{ kg: 80, r: 8 }, …] } }
import { getState, setState, dkey, parseKey } from './store'
import { EXOS, MUSCLES } from './exercises'

export const isBodyweight = (x) => /poids du corps/i.test(x?.m || '')
export const exoInfo = (name) => {
  for (const m of MUSCLES) { const x = EXOS[m.id].find((e) => e.t === name); if (x) return { ...x, muscle: m } }
  return null
}

// Force estimée (Epley) : sert à comparer 80×8 et 85×5. Au poids du corps : les reps comptent.
export const score = (st) => (st.kg > 0 ? st.kg * (1 + st.r / 30) : st.r)
export const fmtKg = (n) => String(Math.round(n * 10) / 10).replace('.', ',')
export const fmtSet = (st) => (st.kg > 0 ? `${fmtKg(st.kg)} kg × ${st.r}` : `${st.r} reps`)
export const shortSet = (st) => (st.kg > 0 ? `${fmtKg(st.kg)}×${st.r}` : `${st.r} reps`)

export function days(s, name) {
  const h = s.lifts?.[name] || {}
  return Object.keys(h).filter((d) => h[d]?.length).sort().reverse().map((d) => ({ d, sets: h[d] }))
}
// Dernière séance avant aujourd'hui
export const lastTime = (s, name) => days(s, name).find((x) => x.d < dkey()) || null
export function best(s, name, before) {
  let b = null
  for (const { d, sets } of days(s, name)) {
    if (before && d >= before) continue
    for (const st of sets) if (!b || score(st) > b.e) b = { ...st, d, e: score(st) }
  }
  return b
}
// Exos travaillés (au moins une série), rangés par muscle
export function trained(s) {
  return Object.keys(s.lifts || {}).filter((n) => days(s, n).length)
}

export function addSet(name, st) {
  const k = dkey()
  const prev = best(getState(), name, k)
  const todayBest = best(getState(), name)
  const pr = !!prev && score(st) > prev.e && (!todayBest || score(st) > todayBest.e)
  setState((x) => {
    const h = { ...(x.lifts?.[name] || {}) }
    h[k] = [...(h[k] || []), { kg: st.kg, r: st.r, ...(pr ? { pr: true } : {}) }]
    return { ...x, lifts: { ...(x.lifts || {}), [name]: h } }
  })
  return { pr, first: !prev && !todayBest }
}
export function removeSet(name, i, k = dkey()) {
  setState((x) => {
    const h = { ...(x.lifts?.[name] || {}) }
    h[k] = (h[k] || []).filter((_, j) => j !== i)
    if (!h[k].length) delete h[k]
    return { ...x, lifts: { ...(x.lifts || {}), [name]: h } }
  })
}

// Bilan d'une journée : exos, séries, tonnage, records
export function dayStats(s, k = dkey()) {
  let exos = 0, sets = 0, tonnage = 0, prs = 0
  for (const n of Object.keys(s.lifts || {})) {
    const l = s.lifts[n][k]
    if (!l?.length) continue
    exos++; sets += l.length
    for (const st of l) { tonnage += (st.kg || 0) * st.r; if (st.pr) prs++ }
  }
  return { exos, sets, tonnage, prs }
}

export const dayLabel = (d) => parseKey(d).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' })
export const fmtTon = (kg) => (kg >= 1000 ? `${fmtKg(kg / 1000)} t` : `${Math.round(kg)} kg`)
