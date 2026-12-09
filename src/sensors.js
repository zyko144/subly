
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
