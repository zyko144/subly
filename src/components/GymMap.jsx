import { useEffect, useRef, useState } from 'react'
import maplibregl from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import { useStore } from '../store'
import { getPosition } from '../sensors'
import { quietPosition, nearbyGyms, fmtDist, openGymsInMaps, directionsTo, mapsName } from '../places'
import { Icon, toast } from './ui'

// Fond de carte vectoriel (OpenFreeMap : gratuit, sans clé) façon Plans en mode sombre
const STYLE = 'https://tiles.openfreemap.org/styles/dark'
const DUMBBELL = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11"/></svg>'
const esc = (t) => String(t).replace(/[<>&"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' })[c])

// Épingles façon Plans : rond coloré + icône, nom en dessous
function pin(kind, label, onClick) {
  const el = document.createElement('button')
  el.className = `gm-mk ${kind}`
  el.innerHTML = kind === 'me' ? '<i></i>' : `<span class="gm-mk-dot">${DUMBBELL}</span>${label ? `<span class="gm-mk-lbl">${esc(label)}</span>` : ''}`
  if (onClick) el.addEventListener('click', (e) => { e.stopPropagation(); onClick() })
  return el
}

// Accueil › Plan : les salles autour de toi sur une vraie carte qu'on bouge au doigt
export default function GymMap() {
  const [s, set] = useStore()
  const [pos, setPos] = useState(null)
  const [gyms, setGyms] = useState(null)
  const [busy, setBusy] = useState(false)
  const [sel, setSel] = useState(null)
  const box = useRef(null), map = useRef(null), marks = useRef([]), fit = useRef(() => {})

  const load = async (p) => {
    setPos(p)
    try { setGyms(await nearbyGyms(p)) } catch { setGyms([]) }
  }
  // Position seulement si déjà autorisée (pas de popup à l'ouverture de l'accueil)
  useEffect(() => { quietPosition().then((p) => p && load(p)) }, []) // eslint-disable-line

  const ask = async () => {
    setBusy(true)
    try { await load(await getPosition()) } catch { toast('Autorise la localisation dans les réglages') }
    setBusy(false)
  }

  const center = pos || s.gym
  useEffect(() => {
    if (!center || !box.current) return
    if (!map.current) {
      map.current = new maplibregl.Map({
        container: box.current, style: STYLE, center: [center.lng, center.lat], zoom: 14,
        attributionControl: { compact: true }, dragRotate: false, pitchWithRotate: false,
      })
      map.current.touchZoomRotate.disableRotation()
      map.current.on('click', () => setSel(null))
      // Couleurs façon Plans (mode sombre) : eau bleutée, parcs verts, routes grises
      map.current.on('style.load', () => {
        const m = map.current
        for (const l of m.getStyle().layers) {
          try {
            if (l.type === 'background') m.setPaintProperty(l.id, 'background-color', '#242426')
            else if (l.type === 'fill' && /water/.test(l.id)) m.setPaintProperty(l.id, 'fill-color', '#1d2a3b')
            else if (l.type === 'fill' && /park|wood|grass|landcover/.test(l.id)) m.setPaintProperty(l.id, 'fill-color', '#1f2e22')
            else if (l.type === 'fill' && /building/.test(l.id)) m.setPaintProperty(l.id, 'fill-color', '#2e2e31')
            else if (l.type === 'line' && /road|highway|street|transportation/.test(l.id) && !/casing|rail/.test(l.id)) m.setPaintProperty(l.id, 'line-color', /motorway|trunk|primary/.test(l.id) ? '#5a5a5f' : '#3d3d41')
            else if (l.type === 'symbol' && l.layout?.['text-field']) { m.setPaintProperty(l.id, 'text-color', '#b8b8bd'); m.setPaintProperty(l.id, 'text-halo-color', '#1a1a1c') }
          } catch { /* couche sans cette propriété */ }
        }
      })
    }
    const m = map.current
    marks.current.forEach((x) => x.remove()); marks.current = []
    const add = (el, ll) => marks.current.push(new maplibregl.Marker({ element: el, anchor: 'center' }).setLngLat(ll).addTo(m))
    const mineAt = (g) => s.gym && s.gym.name === g.name && Math.abs(s.gym.lat - g.lat) < 0.0006 && Math.abs(s.gym.lng - g.lng) < 0.0006
    ;(gyms || []).slice(0, 30).forEach((g, i) => { if (!mineAt(g)) add(pin('gym', i < 8 ? g.name : '', () => setSel(g)), [g.lng, g.lat]) })
    if (s.gym) add(pin('mine', s.gym.name, () => setSel({ ...s.gym, mine: true })), [s.gym.lng, s.gym.lat])
    if (pos) add(pin('me'), [pos.lng, pos.lat])
    const pts = [pos, s.gym, ...(gyms || []).slice(0, 5)].filter(Boolean)
    fit.current = () => {
      if (pts.length < 2) return m.easeTo({ center: [center.lng, center.lat], zoom: 15 })
      const b = new maplibregl.LngLatBounds(); pts.forEach((p) => b.extend([p.lng, p.lat]))
      m.fitBounds(b, { padding: { top: 50, bottom: 80, left: 70, right: 70 }, maxZoom: 16, duration: 600 })
    }
    fit.current()
  }, [center?.lat, center?.lng, gyms, s.gym?.lat]) // eslint-disable-line
  useEffect(() => () => { map.current?.remove(); map.current = null }, [])

  const pick = (g) => {
    set((st) => ({ ...st, gym: { name: g.name, address: g.address, lat: g.lat, lng: g.lng, radius: st.gym?.radius || 150 } }))
    setSel(null)
    toast(`${g.name} est ta salle 📍 On te prévient quand t'y es`)
  }

  return (
    <>
      <div className="sec">Plan</div>
      <div className="card gm">
        {center ? (
          <div className="gm-map noswipe">
            <div ref={box} className="gm-leaf" />
            <button className="gm-fit" onClick={() => fit.current()} aria-label="Recentrer"><Icon n="pin" s={16} /></button>
            {sel ? (
              <div className="gm-card">
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div className="gm-name">{sel.name}</div>
                  <div className="mut" style={{ fontSize: 12.5 }}>{sel.mine ? 'Ma salle' : [sel.dist != null && fmtDist(sel.dist), sel.address].filter(Boolean).join(' · ')}</div>
                </div>
                {!sel.mine && <button className="btn ghost sm" onClick={() => pick(sel)}>{s.gym ? 'Choisir' : "C'est ma salle"}</button>}
                <button className="btn sm" onClick={() => directionsTo(sel)}>Y aller</button>
              </div>
            ) : (
              <button className="gm-open" onClick={() => openGymsInMaps(pos || s.gym)}><Icon n="pin" s={15} /> Ouvrir dans {mapsName()}</button>
            )}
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
        {pos && gyms?.length === 0 && <div className="mut" style={{ fontSize: 13, padding: '12px 4px 2px' }}>Aucune salle trouvée autour de toi. Essaie « Ouvrir dans {mapsName()} ».</div>}
        {gyms?.length > 0 && <div className="mut" style={{ fontSize: 12.5, padding: '12px 6px 0' }}>Touche « Ma salle » : Grind te détecte quand t'y arrives et te propose de valider ta séance.</div>}
        {gyms?.slice(0, 6).map((g) => {
          const mine = s.gym && s.gym.name === g.name && Math.abs(s.gym.lat - g.lat) < 0.0006 && Math.abs(s.gym.lng - g.lng) < 0.0006
          return (
            <div key={g.name + g.lat} className="gm-row" onClick={() => { setSel(mine ? { ...g, mine } : g); map.current?.easeTo({ center: [g.lng, g.lat], zoom: 16 }) }}>
              <span className={`gm-dot ${mine ? 'mine' : ''}`} dangerouslySetInnerHTML={{ __html: DUMBBELL }} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div className="gm-name">{g.name}{mine && <span className="gm-tag">Ma salle</span>}</div>
                <div className="mut" style={{ fontSize: 12.5 }}>{fmtDist(g.dist)}{g.address ? ` · ${g.address}` : ''}</div>
              </div>
              {!mine && <button className="gm-pick" onClick={(e) => { e.stopPropagation(); pick(g) }}>Ma salle</button>}
              <button className="gm-go" onClick={(e) => { e.stopPropagation(); directionsTo(g) }} aria-label="Itinéraire"><Icon n="chevR" s={16} /></button>
            </div>
          )
        })}
        {!pos && s.gym && <button className="btn ghost block" style={{ marginTop: 12 }} disabled={busy} onClick={ask}><Icon n="pin" s={16} /> Voir les salles proches de moi</button>}
      </div>
    </>
  )
}
