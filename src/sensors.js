import { setState, dkey } from './store'

/* ---------- Podomètre (accéléromètre du téléphone) ----------
   Le web n'a pas accès au podomètre système (Santé / Google Fit).
   On détecte les pas via DeviceMotion pendant que l'appli est ouverte.
   La version native (Capacitor + HealthKit / Health Connect) lira les pas du jour en arrière-plan. */
let motionOn = false
// Filtre de marche : un pas n'est compté que dans une suite régulière de pics
// (cadence 0,25–1,1 s, rythme stable). Un geste du poignet isolé ou irrégulier est ignoré.
let smooth = 9.8, prev = 0, rising = false, peaks = [], walking = false, lastPeak = 0
const MIN_RUN = 6

export async function startPedometer() {
  if (motionOn) return true
  if (typeof DeviceMotionEvent === 'undefined') return false
  if (typeof DeviceMotionEvent.requestPermission === 'function') {
    const r = await DeviceMotionEvent.requestPermission().catch(() => 'denied')
    if (r !== 'granted') return false
  }
  window.addEventListener('devicemotion', onMotion)
  motionOn = true
  return true
}

function addSteps(n) {
  const k = dkey()
  setState((s) => (s.sync?.todayFromHealth ? s : { ...s, steps: { ...s.steps, [k]: (s.steps[k] || 0) + n } }))
}

function onMotion(e) {
  const a = e.accelerationIncludingGravity
  if (!a) return
  const mag = Math.sqrt((a.x || 0) ** 2 + (a.y || 0) ** 2 + (a.z || 0) ** 2)
  smooth = smooth * 0.92 + mag * 0.08
  const dyn = mag - smooth
  const now = Date.now()
  if (now - lastPeak > 2000) { peaks = []; walking = false }
  // détection d'un sommet (montée puis descente) assez marqué
  if (dyn > prev) rising = true
  else if (rising && prev > 1.2) {
    rising = false
    const gap = now - lastPeak
    if (lastPeak && (gap < 250 || gap > 1100)) { peaks = []; walking = false }
    lastPeak = now
    peaks.push(now)
    if (peaks.length > 12) peaks.shift()
    if (walking) addSteps(1)
    else if (peaks.length >= MIN_RUN) {
      const gaps = peaks.slice(1).map((t, i) => t - peaks[i])
      const mean = gaps.reduce((x, y) => x + y, 0) / gaps.length
      const sd = Math.sqrt(gaps.reduce((x, y) => x + (y - mean) ** 2, 0) / gaps.length)
      if (sd / mean < 0.3) { walking = true; addSteps(peaks.length) } // on rattrape les pas de la suite
    }
  } else if (dyn < prev) rising = false
  prev = dyn
}

/* ---------- Géolocalisation salle ---------- */
export function distance(a, b) {
  const R = 6371000, t = Math.PI / 180
  const dLat = (b.lat - a.lat) * t, dLng = (b.lng - a.lng) * t
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * t) * Math.cos(b.lat * t) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(h))
}

export function getPosition() {
  return new Promise((res, rej) => {
    if (!navigator.geolocation) return rej(new Error('Géolocalisation indisponible'))
    navigator.geolocation.getCurrentPosition(
      (p) => res({ lat: p.coords.latitude, lng: p.coords.longitude, acc: p.coords.accuracy }),
      rej, { enableHighAccuracy: true, timeout: 15000 })
  })
}

// Vérification silencieuse : seulement si la localisation est déjà autorisée (pas de popup à chaque ouverture)
let lastCheck = 0
export async function autoCheckGym(gym) {
  if (!gym || !navigator.geolocation || Date.now() - lastCheck < 5 * 60000) return false
  try {
    if (navigator.permissions) {
      const st = await navigator.permissions.query({ name: 'geolocation' })
      if (st.state !== 'granted') return false
    }
    lastCheck = Date.now()
    const p = await getPosition()
    return distance(p, gym) <= (gym.radius || 150)
  } catch { return false }
}

export function notify(title, body) {
  try {
    if ('Notification' in window && Notification.permission === 'granted') new Notification(title, { body })
  } catch { /* ignore */ }
}

/* ---------- Export vers le calendrier du téléphone (.ics) ---------- */
export function downloadIcs(dateKey, title, desc) {
  const d = dateKey.replace(/-/g, '')
  const ics = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Grind//FR', 'BEGIN:VEVENT',
    `UID:${d}-${Date.now()}@grind`, `DTSTART;VALUE=DATE:${d}`, `SUMMARY:${title}`,
    `DESCRIPTION:${desc.replace(/\n/g, '\\n')}`, 'END:VEVENT', 'END:VCALENDAR',
  ].join('\r\n')
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }))
  a.download = `seance-${dateKey}.ics`
  a.click()
}
