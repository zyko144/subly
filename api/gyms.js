// Salles de sport autour d'un point (OpenStreetMap via Overpass), appelé par l'appli.
// Côté serveur : plus fiable que depuis le téléphone, et mis en cache 1 jour par zone.
export const config = { maxDuration: 30 }

const MIRRORS = ['https://overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter', 'https://maps.mail.ru/osm/tools/overpass/api/interpreter', 'https://overpass.kumi.systems/api/interpreter']
const CORS = { 'Access-Control-Allow-Origin': '*', 'Content-Type': 'application/json' }

async function one(url, q, errs) {
  try {
    const r = await fetch(url, { method: 'POST', body: 'data=' + encodeURIComponent(q), headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': 'Grind/1.0 (https://getgrind.vercel.app)', Accept: 'application/json' }, signal: AbortSignal.timeout(12000) })
    const txt = await r.text()
    if (!r.ok) throw new Error(r.status + ' ' + txt.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').slice(0, 200))
    try { return JSON.parse(txt).elements } catch { throw new Error('non-JSON ' + txt.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').slice(0, 300)) }
  } catch (e) { errs.push(url.split('/')[2] + ': ' + (e?.message || e)); throw e }
}

// Tous les serveurs en même temps : le premier qui répond gagne
async function query(lat, lng, radius, errs) {
  const q = `[out:json][timeout:12];(nwr["leisure"="fitness_centre"](around:${radius},${lat},${lng});nwr["sport"="fitness"](around:${radius},${lat},${lng}););out center tags;`
  try { return await Promise.any(MIRRORS.map((u) => one(u, q, errs))) } catch { return null }
}

export async function GET(request) {
  const u = new URL(request.url)
  const lat = Number(u.searchParams.get('lat')), lng = Number(u.searchParams.get('lng'))
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return new Response(JSON.stringify({ ok: false, error: 'lat/lng' }), { status: 400, headers: CORS })
  let els = null
  const errs = []
  for (const radius of [5000, 15000]) {
    const r = await query(lat.toFixed(4), lng.toFixed(4), radius, errs)
    if (r) els = r
    if (!r || r.length >= 3) break
  }
  if (!els) return new Response(JSON.stringify({ ok: false, error: 'overpass', debug: errs }), { status: 502, headers: CORS })
  const gyms = els.map((e) => {
    const t = e.tags || {}
    return {
      name: t.name || t.brand || 'Salle de sport', brand: t.brand || '',
      address: [t['addr:housenumber'] && t['addr:street'] ? `${t['addr:housenumber']} ${t['addr:street']}` : t['addr:street'], t['addr:city']].filter(Boolean).join(', '),
      lat: e.lat ?? e.center?.lat, lng: e.lon ?? e.center?.lon,
    }
  }).filter((g) => g.lat && g.lng)
  return new Response(JSON.stringify({ ok: true, gyms }), { headers: { ...CORS, 'Cache-Control': 'public, s-maxage=86400, stale-while-revalidate=604800' } })
}
