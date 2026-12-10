// Salles de sport autour de toi (OpenStreetMap, gratuit, sans clé) + liens vers Plans / Google Maps
import { distance, getPosition } from './sensors'
import { isNative, platform } from './native'

const OVERPASS = ['https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter']
const isIOS = () => (isNative ? platform === 'ios' : /iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent) && 'ontouchend' in document)

// Position sans popup : seulement si la localisation est déjà autorisée
export async function quietPosition() {
  try {
    if (navigator.permissions) {
      const st = await navigator.permissions.query({ name: 'geolocation' })
      if (st.state !== 'granted') return null
    }
    return await getPosition()
  } catch { return null }
}

const cache = new Map()
// Salles dans un rayon (4 km par défaut), triées de la plus proche à la plus loin
export async function nearbyGyms(pos, radius = 4000) {
  const key = `${pos.lat.toFixed(3)},${pos.lng.toFixed(3)},${radius}`
  if (cache.has(key)) return cache.get(key)
  try { const c = JSON.parse(sessionStorage.getItem('gyms:' + key) || 'null'); if (c) { cache.set(key, c); return c } } catch { /* ignore */ }
  const q = `[out:json][timeout:20];(nwr["leisure"="fitness_centre"](around:${radius},${pos.lat},${pos.lng});nwr["sport"="fitness"]["leisure"="sports_centre"](around:${radius},${pos.lat},${pos.lng}););out center tags 60;`
  let data = null
  for (const url of OVERPASS) {
    try {
      const r = await fetch(url, { method: 'POST', body: 'data=' + encodeURIComponent(q), headers: { 'Content-Type': 'application/x-www-form-urlencoded' } })
      if (r.ok) { data = await r.json(); break }
    } catch { /* serveur suivant */ }
  }
  if (!data) throw new Error('Recherche impossible')
  const seen = new Set()
  const list = data.elements.map((e) => {
    const t = e.tags || {}, lat = e.lat ?? e.center?.lat, lng = e.lon ?? e.center?.lon
    const name = t.name || t.brand || 'Salle de sport'
    const address = [t['addr:housenumber'] && t['addr:street'] ? `${t['addr:housenumber']} ${t['addr:street']}` : t['addr:street'], t['addr:city']].filter(Boolean).join(', ')
    return { name, brand: t.brand || '', address, lat, lng, dist: distance(pos, { lat, lng }) }
  }).filter((g) => g.lat && !t0(g.name) && !seen.has(g.name + Math.round(g.dist / 50)) && seen.add(g.name + Math.round(g.dist / 50)))
    .sort((a, b) => a.dist - b.dist)
  cache.set(key, list)
  try { sessionStorage.setItem('gyms:' + key, JSON.stringify(list)) } catch { /* ignore */ }
  return list
}
// On écarte ce qui n'est pas une vraie salle (salles de sport d'école, etc.)
const t0 = (n) => /école|collège|lycée|gymnase municipal/i.test(n)

export const fmtDist = (d) => (d < 1000 ? `${Math.round(d / 10) * 10} m` : `${(d / 1000).toFixed(1).replace('.', ',')} km`)

// Ouvre Plans (iPhone) ou Google Maps (Android) avec toutes les salles du coin marquées
export function openGymsInMaps(pos) {
  const ll = pos ? `${pos.lat},${pos.lng}` : ''
  if (isIOS()) location.href = `${isNative ? 'maps://' : 'https://maps.apple.com/'}?q=${encodeURIComponent('Salle de sport')}${ll ? `&sll=${ll}&z=14` : ''}`
  else location.href = isNative ? `geo:${ll || '0,0'}?q=${encodeURIComponent('salle de sport')}` : `https://www.google.com/maps/search/salle+de+sport/${ll ? `@${ll},14z` : ''}`
}

// Itinéraire vers une salle précise
export function directionsTo(g) {
  const ll = `${g.lat},${g.lng}`
  if (isIOS()) location.href = `${isNative ? 'maps://' : 'https://maps.apple.com/'}?daddr=${ll}&q=${encodeURIComponent(g.name)}`
  else location.href = isNative ? `geo:${ll}?q=${ll}(${encodeURIComponent(g.name)})` : `https://www.google.com/maps/dir/?api=1&destination=${ll}`
}

export const mapsName = () => (isIOS() ? 'Plans' : 'Google Maps')
