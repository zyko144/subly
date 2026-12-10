// Salles de sport autour d'un point (OpenStreetMap), appelé par l'appli.
// Côté serveur : plus fiable que depuis le téléphone, et mis en cache 1 jour par zone.
// Sources gratuites sans clé : Photon (komoot) + Nominatim. (Overpass bloque les serveurs cloud.)
import FR from './data/gyms-fr.json' with { type: 'json' }

export const config = { maxDuration: 30 }

const CORS = { 'Access-Control-Allow-Origin': '*', 'Content-Type': 'application/json' }
const UA = { 'User-Agent': 'Grind/1.0 (https://getgrind.vercel.app)' }
// Mots-clés + grandes chaînes françaises (Photon classe les résultats par proximité)
const WORDS = ['fitness', 'salle de sport', 'Basic-Fit', 'Fitness Park', 'gym', 'musculation', 'On Air', 'Neoness', 'Keepcool', "L'Orange Bleue", 'Magic Form', 'Episod', 'Club Med Gym', 'CMG Sports Club', 'Movida', 'Liberty Gym', 'Gigagym', 'Wellness Sport Club', 'Vita Liberté', 'Fitness Boutique', 'Crossfit']
const TAGS = ['leisure:fitness_centre', 'leisure:sports_centre']

const addr = (p) => [p.housenumber && p.street ? `${p.housenumber} ${p.street}` : p.street, p.city || p.town || p.village].filter(Boolean).join(', ')

async function photon(lat, lng, q, tag, log) {
  try {
    const r = await fetch(`https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&lat=${lat}&lon=${lng}&limit=15&location_bias_scale=0.1&osm_tag=${tag}`, { headers: UA, signal: AbortSignal.timeout(8000) })
    if (!r.ok) { log.push('photon ' + q + ' ' + r.status); return [] }
    const j = await r.json()
    log.push('photon ' + q + ' ' + (j.features || []).length)
    return (j.features || []).map((f) => ({ name: f.properties.name || 'Salle de sport', brand: '', address: addr(f.properties), lat: f.geometry.coordinates[1], lng: f.geometry.coordinates[0] }))
  } catch (e) { log.push('photon ' + q + ' ' + e.message); return [] }
}

async function nominatim(lat, lng, log) {
  try {
    const d = 0.06, vb = [lng - d * 1.5, lat + d, lng + d * 1.5, lat - d].join(',')
    const r = await fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&q=fitness%20centre&viewbox=${vb}&bounded=1&limit=50&addressdetails=1&accept-language=fr`, { headers: UA, signal: AbortSignal.timeout(8000) })
    if (!r.ok) { log.push('nominatim ' + r.status); return [] }
    const j = await r.json(); log.push('nominatim ' + j.length)
    return j.map((p) => ({ name: p.name || 'Salle de sport', brand: '', address: addr({ ...p.address, housenumber: p.address?.house_number, street: p.address?.road }), lat: Number(p.lat), lng: Number(p.lon) }))
  } catch (e) { log.push('nominatim ' + e.message); return [] }
}

const dist = (a, b) => { const R = 6371000, t = Math.PI / 180, x = Math.sin(((b.lat - a.lat) * t) / 2) ** 2 + Math.cos(a.lat * t) * Math.cos(b.lat * t) * Math.sin(((b.lng - a.lng) * t) / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(x)) }

export async function GET(request) {
  const u = new URL(request.url)
  const lat = parseFloat(u.searchParams.get('lat')), lng = parseFloat(u.searchParams.get('lng'))
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return new Response(JSON.stringify({ ok: false, error: 'lat/lng' }), { status: 400, headers: CORS })
  const t0 = Date.now(), me = { lat, lng }
  const log = []
  // 1) Notre liste : toutes les salles de France (OpenStreetMap), recherche instantanée
  let all = []
  for (const [name, brand, address, la, ln] of FR) if (Math.abs(la - lat) < 0.2 && Math.abs(ln - lng) < 0.3) all.push({ name, brand, address, lat: la, lng: ln })
  log.push('liste ' + all.length)
  // 2) Secours si la liste ne donne presque rien : Photon (peu de requêtes pour ne pas être bloqué)
  if (all.filter((g) => dist(me, g) < 15000).length < 3) {
    const jobs = [nominatim(lat, lng, log)]
    for (const w of WORDS.slice(0, 6)) jobs.push(photon(lat, lng, w, TAGS[0], log))
    all = all.concat((await Promise.all(jobs)).flat())
  }
  const seen = new Set()
  const gyms = all
    .filter((g) => g.lat && g.lng && !/école|collège|lycée|gymnase|piscine|stade|baby|yoga|danse|pilates|lappset|parcours|street ?workout|plein air/i.test(g.name))
    .map((g) => ({ ...g, d: dist(me, g) }))
    .filter((g) => g.d < 20000)
    .sort((a, b) => a.d - b.d)
    .filter((g) => { const k = g.name.toLowerCase().replace(/[^a-z0-9]/g, '') + Math.round(g.lat * 1000) + Math.round(g.lng * 1000); if (seen.has(k)) return false; seen.add(k); return true })
    .slice(0, 80)
    .map(({ d, ...g }) => g)
  return new Response(JSON.stringify({ ok: true, gyms, ms: Date.now() - t0, ...(gyms.length ? {} : { debug: log }) }), { headers: { ...CORS, 'Cache-Control': gyms.length ? 'public, s-maxage=86400, stale-while-revalidate=604800' : 'no-store' } })
}

export function OPTIONS() { return new Response(null, { status: 204 }) }
