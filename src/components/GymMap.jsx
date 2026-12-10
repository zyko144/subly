import { useEffect, useRef, useState } from 'react'
import 'leaflet/dist/leaflet.css'
import L from 'leaflet'
import { useStore } from '../store'
import { getPosition } from '../sensors'
import { quietPosition, nearbyGyms, fmtDist, openGymsInMaps, directionsTo, mapsName } from '../places'
import { Icon, toast } from './ui'

const dot = (cls) => L.divIcon({ className: '', html: `<i class="gm-pin ${cls}"></i>`, iconSize: [18, 18], iconAnchor: [9, 9] })

// Accueil › Plan : les salles autour de toi sur une carte, et un tap pour ouvrir Plans / Google Maps
export default function GymMap() {
  const [s, set] = useStore()
  const [pos, setPos] = useState(null)
  const [gyms, setGyms] = useState(null)
  const [busy, setBusy] = useState(false)
  const box = useRef(null), map = useRef(null), fit = useRef(() => {})

  const load = async (p) => {
    setPos(p)
    try { setGyms(await nearbyGyms(p)) } catch { setGyms([]) }
  }
  // Position seulement si déjà autorisée (pas de popup à l'ouverture de l'accueil)
  useEffect(() => { quietPosition().then((p) => { if (p) load(p); else if (s.gym) setPos(null) }) }, []) // eslint-disable-line

  const ask = async () => {
    setBusy(true)
    try { await load(await getPosition()) } catch { toast('Autorise la localisation dans les réglages') }
    setBusy(false)
  }

  const center = pos || s.gym
  // Carte : on peut la bouger et zoomer au doigt (le glissement entre les pages est coupé dessus)
  useEffect(() => {
    if (!center || !box.current) return
    if (!map.current) {
      map.current = L.map(box.current, { zoomControl: false, attributionControl: true, scrollWheelZoom: false, boxZoom: false, keyboard: false })
      L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', { maxZoom: 19, subdomains: 'abcd', attribution: '© OpenStreetMap © CARTO' }).addTo(map.current)
      map.current.attributionControl.setPrefix(false)
    }
    const m = map.current
    m.eachLayer((l) => { if (l instanceof L.Marker) m.removeLayer(l) })
    const pts = []
    const pop = (g, sub) => `<b>${g.name.replace(/</g, '')}</b>${sub ? `<br><span>${sub}</span>` : ''}`
    ;(gyms || []).slice(0, 25).forEach((g) => { L.marker([g.lat, g.lng], { icon: dot('gym') }).bindPopup(pop(g, fmtDist(g.dist)), { closeButton: false, className: 'gm-pop' }).addTo(m); pts.push([g.lat, g.lng]) })
    if (s.gym) { L.marker([s.gym.lat, s.gym.lng], { icon: dot('mine'), zIndexOffset: 1000 }).bindPopup(pop(s.gym, 'Ma salle'), { closeButton: false, className: 'gm-pop' }).addTo(m); pts.push([s.gym.lat, s.gym.lng]) }
    if (pos) { L.marker([pos.lat, pos.lng], { icon: dot('me'), zIndexOffset: 900, interactive: false }).addTo(m); pts.push([pos.lat, pos.lng]) }
    fit.current = () => { if (near.length > 1) m.fitBounds(near, { padding: [28, 28], maxZoom: 16 }); else m.setView([center.lat, center.lng], 15) }
    const near = pos && gyms?.length ? [[pos.lat, pos.lng], ...gyms.slice(0, 5).map((g) => [g.lat, g.lng])] : pts
    fit.current()
    setTimeout(() => m.invalidateSize(), 50)
  }, [center?.lat, center?.lng, gyms, s.gym?.lat]) // eslint-disable-line
  useEffect(() => () => { map.current?.remove(); map.current = null }, [])

  const pick = (g) => {
    set((st) => ({ ...st, gym: { name: g.name, address: g.address, lat: g.lat, lng: g.lng, radius: st.gym?.radius || 150 } }))
    toast(`${g.name} enregistrée comme ta salle 📍`)
  }

  return (
    <>
      <div className="sec">Plan</div>
      <div className="card gm">
        {center ? (
          <div className="gm-map noswipe">
            <div ref={box} className="gm-leaf" />
            <button className="gm-fit" onClick={() => fit.current()} aria-label="Recentrer"><Icon n="pin" s={16} /></button>
            <button className="gm-open" onClick={() => openGymsInMaps(pos || s.gym)}><Icon n="pin" s={15} /> Ouvrir dans {mapsName()}</button>
          </div>
        ) : (
          <div className="gm-empty">
            <div className="gm-empty-ico"><Icon n="pin" s={26} /></div>
            <b>Les salles autour de toi</b>
            <div className="mut" style={{ fontSize: 13, marginTop: 4 }}>Active ta position pour les voir sur la carte</div>
            <button className="btn sm" style={{ marginTop: 14 }} disabled={busy} onClick={ask}>{busy ? '…' : 'Voir les salles proches'}</button>
          </div>
        )}

        {pos && gyms === null && <div className="mut" style={{ fontSize: 13, padding: '12px 4px 2px' }}>Recherche des salles…</div>}
        {pos && gyms?.length === 0 && <div className="mut" style={{ fontSize: 13, padding: '12px 4px 2px' }}>Aucune salle trouvée à moins de 4 km.</div>}
        {gyms?.slice(0, 4).map((g) => {
          const mine = s.gym && Math.abs(s.gym.lat - g.lat) < 0.0006 && Math.abs(s.gym.lng - g.lng) < 0.0006
          return (
            <div key={g.name + g.lat} className="gm-row">
              <span className={`gm-pin ${mine ? 'mine' : 'gym'}`} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div className="gm-name">{g.name}{mine && <span className="gm-tag">Ma salle</span>}</div>
                <div className="mut" style={{ fontSize: 12.5 }}>{fmtDist(g.dist)}{g.address ? ` · ${g.address}` : ''}</div>
              </div>
              {!mine && !s.gym && <button className="btn ghost sm" onClick={() => pick(g)}>C'est ma salle</button>}
              <button className="gm-go" onClick={() => directionsTo(g)} aria-label="Itinéraire"><Icon n="chevR" s={16} /></button>
            </div>
          )
        })}
        {!pos && s.gym && <button className="btn ghost block" style={{ marginTop: 12 }} disabled={busy} onClick={ask}><Icon n="pin" s={16} /> Voir les salles proches de moi</button>}
      </div>
    </>
  )
}
