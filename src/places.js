// Salles de sport autour de toi (OpenStreetMap, gratuit, sans clé) + liens vers Plans / Google Maps
import { distance, getPosition } from './sensors'
import { isNative, platform, API } from './native'

const OVERPASS = ['https://overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter', 'https://maps.mail.ru/osm/tools/overpass/api/interpreter']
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
const withTimeout = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms))])

// Overpass (OpenStreetMap) : toutes les salles dans un rayon
async function overpass(pos, radius) {
  const q = `[out:json][timeout:12];(nwr["leisure"="fitness_centre"](around:${radius},${pos.lat},${pos.lng});nwr["sport"="fitness"](around:${radius},${pos.lat},${pos.lng});nwr["amenity"="gym"](around:${radius},${pos.lat},${pos.lng}););out center tags 80;`
  for (const url of OVERPASS) {
    try {
      const r = await withTimeout(fetch(`${url}?data=${encodeURIComponent(q)}`), 9000)
      if (!r.ok) continue
      const j = await r.json()
      return j.elements.map((e) => {
        const t = e.tags || {}
        return {
          name: t.name || t.brand || 'Salle de sport', brand: t.brand || '',
          address: [t['addr:housenumber'] && t['addr:street'] ? `${t['addr:housenumber']} ${t['addr:street']}` : t['addr:street'], t['addr:city']].filter(Boolean).join(', '),
          lat: e.lat ?? e.center?.lat, lng: e.lon ?? e.center?.lon,
        }
      })
    } catch { /* serveur suivant */ }
  }
  return null
}

// Photon (secours, très rapide) : salles autour d'un point
async function photon(pos) {
  const out = []
  for (const tag of ['leisure:fitness_centre', 'leisure:sports_centre']) {
    try {
      const r = await withTimeout(fetch(`https://photon.komoot.io/api/?lat=${pos.lat}&lon=${pos.lng}&limit=30&osm_tag=${tag}&q=${encodeURIComponent(tag.endsWith('fitness_centre') ? 'fitness' : 'sport')}`), 7000)
      const j = await r.json()
      for (const f of j.features || []) {
        const p = f.properties
        out.push({ name: p.name || 'Salle de sport', brand: '', address: [p.housenumber && p.street ? `${p.housenumber} ${p.street}` : p.street, p.city].filter(Boolean).join(', '), lat: f.geometry.coordinates[1], lng: f.geometry.coordinates[0] })
      }
    } catch { /* ignore */ }
  }
  return out
}

// Salles autour de toi, triées de la plus proche à la plus loin (on élargit si rien autour)
export async function nearbyGyms(pos) {
  const key = `${pos.lat.toFixed(3)},${pos.lng.toFixed(3)}`
  if (cache.has(key)) return cache.get(key)
  try { const c = JSON.parse(sessionStorage.getItem('gyms3:' + key) || 'null'); if (c?.length) { cache.set(key, c); return c } } catch { /* ignore */ }
  let raw = []
  // 1) notre serveur (le plus fiable), 2) Overpass en direct, 3) Photon
  try {
    const r = await withTimeout(fetch(`${API}/api/gyms?lat=${pos.lat.toFixed(3)}&lng=${pos.lng.toFixed(3)}`), 20000)
    const j = await r.json(); if (j.ok) raw = j.gyms
  } catch { /* on tente en direct */ }
  if (!raw.length) for (const radius of [5000, 15000]) {
    const r = await overpass(pos, radius)
    if (r) raw = r
    if (raw.length >= 3 || r === null) break
  }
  if (raw.length < 3) raw = raw.concat(await photon(pos))
  const seen = new Set()
  const list = raw.filter((g) => g.lat && !t0(g.name))
    .map((g) => ({ ...g, dist: distance(pos, g) }))
    .filter((g) => g.dist < 30000)
    .sort((a, b) => a.dist - b.dist)
    .filter((g) => { const k = g.name.toLowerCase() + Math.round(g.lat * 2000) + Math.round(g.lng * 2000); if (seen.has(k)) return false; seen.add(k); return true })
  if (list.length) { cache.set(key, list); try { sessionStorage.setItem('gyms3:' + key, JSON.stringify(list)) } catch { /* ignore */ } }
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
