import { setState, dkey } from './store'

/* ---------- Podomètre (accéléromètre du téléphone) ----------
   Le web n'a pas accès au podomètre système (Santé / Google Fit).
   On détecte les pas via DeviceMotion pendant que l'appli est ouverte.
   La version native (Capacitor + HealthKit / Health Connect) lira les pas du jour en arrière-plan. */
let motionOn = false, last = 0, lastPeak = 0, smooth = 9.8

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

function onMotion(e) {
  const a = e.accelerationIncludingGravity
  if (!a) return
  const mag = Math.sqrt((a.x || 0) ** 2 + (a.y || 0) ** 2 + (a.z || 0) ** 2)
  smooth = smooth * 0.9 + mag * 0.1
  const now = Date.now()
  // pic au-dessus de la moyenne + 0,3 s mini entre deux pas
  if (mag - smooth > 1.6 && last <= mag && now - lastPeak > 300) {
    lastPeak = now
    const k = dkey()
    setState((s) => ({ ...s, steps: { ...s.steps, [k]: (s.steps[k] || 0) + 1 } }))
  }
  last = mag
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

export function watchGym(gym, onEnter, onPos) {
  if (!navigator.geolocation || !gym) return () => {}
  const id = navigator.geolocation.watchPosition((p) => {
    const pos = { lat: p.coords.latitude, lng: p.coords.longitude }
    const d = distance(pos, gym)
    onPos?.(d)
    if (d <= gym.radius) onEnter(d)
  }, () => {}, { enableHighAccuracy: true, maximumAge: 30000 })
  return () => navigator.geolocation.clearWatch(id)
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
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Ignite//FR', 'BEGIN:VEVENT',
    `UID:${d}-${Date.now()}@ignite`, `DTSTART;VALUE=DATE:${d}`, `SUMMARY:${title}`,
    `DESCRIPTION:${desc.replace(/\n/g, '\\n')}`, 'END:VEVENT', 'END:VCALENDAR',
  ].join('\r\n')
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }))
  a.download = `seance-${dateKey}.ics`
  a.click()
}
