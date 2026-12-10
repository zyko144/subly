// « Grind sent ta flemme arriver » : estime le risque que tu zappes ta séance aujourd'hui,
// à partir de tes habitudes (jours ratés, rythme récent), de la météo à l'heure de ta salle et de tes pas.
import { getState, setState, dkey, addDays, parseKey } from './store'
import { quietPosition } from './places'

const DAYS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi']

// Un jour était-il prévu en séance ? (plan du jour, sinon semaine type)
function wasPlanned(s, d) {
  const k = dkey(d), p = s.plan[k]
  if (p) return p.type === 'workout' || !!s.done[k]
  const t = s.weekTemplate?.[d.getDay()]
  return !!t && t !== 'rest'
}

// Météo à l'heure de la salle (Open-Meteo : gratuit, sans clé), gardée une demi-journée
export async function loadWeather() {
  const s = getState(), k = dkey()
  if (s.weather?.day === k && Date.now() - (s.weather.at || 0) < 6 * 3600e3) return s.weather
  const at = s.gym || (await quietPosition())
  if (!at) return null
  try {
    const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${at.lat.toFixed(2)}&longitude=${at.lng.toFixed(2)}&hourly=precipitation,temperature_2m&forecast_days=1&timezone=auto`)
    const j = await r.json()
    const h = Math.min(23, Number((s.profile.gymTime || '18:00').split(':')[0]) || 18)
    const w = { day: k, at: Date.now(), rain: j.hourly.precipitation[h] ?? 0, temp: Math.round(j.hourly.temperature_2m[h] ?? 15) }
    setState((st) => ({ ...st, weather: w }))
    return w
  } catch { return null }
}

// Risque de flemme aujourd'hui, de 0 à 100, avec les raisons en clair
export function flemmeRisk(s, now = new Date()) {
  const k = dkey(now), plan = s.plan[k]
  const planned = plan ? plan.type === 'workout' : wasPlanned(s, now)
  if (!planned || s.done[k] || s.pause?.on) return null
  const keys = Object.keys(s.done).sort()
  if (keys.length < 3) return null // pas assez d'historique pour te connaître
  const start = parseKey(keys[0])
  let score = 18
  const reasons = []

  // 1) Ce jour de la semaine : combien de fois tu l'as zappé (12 dernières semaines)
  let plannedSame = 0, missedSame = 0
  for (let w = 1; w <= 12; w++) {
    const d = addDays(now, -7 * w)
    if (d < start) break
    if (!wasPlanned(s, d)) continue
    plannedSame++
    if (!s.done[dkey(d)]) missedSame++
  }
  if (plannedSame >= 2) {
    const rate = missedSame / plannedSame
    score += Math.round(rate * 40)
    if (rate >= 0.4) reasons.push(`Le ${DAYS[now.getDay()]}, tu zappes ${Math.round(rate * 100)} % du temps`)
  }

  // 2) Ton rythme des 2 dernières semaines
  let p14 = 0, d14 = 0
  for (let i = 1; i <= 14; i++) { const d = addDays(now, -i); if (d < start) break; if (wasPlanned(s, d)) { p14++; if (s.done[dkey(d)]) d14++ } }
  if (p14 >= 3) {
    const ratio = d14 / p14
    if (ratio < 0.5) { score += 18; reasons.push(`T'as fait ${d14} séance${d14 > 1 ? 's' : ''} sur ${p14} ces 2 semaines`) }
    else if (ratio < 0.75) score += 8
    else score -= 8
  }

  // 3) Depuis quand t'y es pas allé
  const last = keys.filter((x) => x < k).pop()
  if (last) {
    const gap = Math.round((parseKey(k) - parseKey(last)) / 864e5)
    if (gap >= 5) { score += 15; reasons.push(`T'y es pas allé depuis ${gap} jours`) }
    else if (gap >= 3) score += 7
  }

  // 4) Météo à l'heure de ta salle
  const w = s.weather?.day === k ? s.weather : null
  if (w) {
    if (w.rain >= 0.3) { score += 10; reasons.push('Il va pleuvoir à ton heure de salle') }
    if (w.temp <= 4) { score += 7; reasons.push(`Il fera ${w.temp}°C`) }
  }

  // 5) Séance tard le soir, journée sans bouger (pas d'hier, appli App Store)
  const hour = Number((s.profile.gymTime || '18:00').split(':')[0])
  if (hour >= 20) { score += 5; reasons.push('Séance tard le soir') }
  const stepsY = s.steps?.[dkey(addDays(now, -1))]
  if (s.native?.steps && stepsY != null && stepsY < 3000) { score += 5; reasons.push('Journée calme hier') }

  // Ce qui fait baisser le risque
  if (s.bagReady === k) score -= 15
  if (s.deal?.day === k) score -= 10

  return { score: Math.max(5, Math.min(95, score)), reasons: reasons.slice(0, 3) }
}
