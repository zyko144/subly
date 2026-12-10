import { useEffect, useRef, useState } from 'react'
import { useStore, dkey, parseKey, sessionsOf } from '../store'
import { getPosition, distance } from '../sensors'
import { quietPosition, nearbyGyms, fmtDist as fmtD } from '../places'
import { Icon, Sheet, toast } from './ui'
import { setReminder, testPush, notifyTime, needsInstall } from '../push'

const nowTime = () => new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
const fmtDist = (d) => (d < 1000 ? `${Math.round(d)} m` : `${(d / 1000).toFixed(1).replace('.', ',')} km`)

// Popup quand on ouvre Grind à la salle : on valide la séance en un tap
export function ArrivalSheet({ open, onClose }) {
  const [s, set] = useStore()
  const k = dkey()
  const planned = s.plan[k]?.type === 'workout' ? s.plan[k].label : sessionsOf(s)[0]
  const [label, setLabel] = useState(planned)
  useEffect(() => { if (open) setLabel(planned) }, [open]) // eslint-disable-line

  const save = () => {
    set((st) => (st.done[k] ? st : { ...st, done: { ...st.done, [k]: { label, note: '', time: nowTime(), source: 'gps' } } })) // déjà validée : on ne l'écrase pas
    toast(`${label} validée 🔥`)
    onClose()
  }
  const later = () => { set((st) => ({ ...st, dismissed: { ...st.dismissed, [k]: true } })); onClose() }

  return (
    <Sheet open={open} onClose={later}>
      <div className="row" style={{ marginBottom: 16 }}>
        <div className="pulse" />
        <div>
          <h2 style={{ fontSize: 23 }}>T'es à la salle 💪</h2>
          <div className="mut" style={{ fontSize: 13 }}>{s.gym?.name} · {nowTime()}</div>
        </div>
      </div>
      <div className="label" style={{ marginBottom: 8 }}>Ta séance</div>
      <div className="chips" style={{ marginBottom: 18 }}>
        {sessionsOf(s).map((t) => <button key={t} className={`chip ${label === t ? 'on' : ''}`} onClick={() => setLabel(t)}>{t}</button>)}
      </div>
      <button className="btn block" onClick={save}><Icon n="check" s={18} /> Valider {label}</button>
      <button className="btn ghost block" style={{ marginTop: 10 }} onClick={later}>Pas aujourd'hui</button>
    </Sheet>
  )
}

// Recherche d'une salle par son nom (OpenStreetMap, gratuit)
async function searchPlaces(q, near) {
  const bias = near ? `&lat=${near.lat}&lon=${near.lng}` : ''
  try {
    const r = await fetch(`https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&limit=6&lang=fr${bias}`)
    const j = await r.json()
    return j.features.map((f) => {
      const p = f.properties
      return { name: p.name || p.street || q, address: [p.housenumber && p.street ? `${p.housenumber} ${p.street}` : p.street, p.postcode, p.city].filter(Boolean).join(', '), lat: f.geometry.coordinates[1], lng: f.geometry.coordinates[0] }
    })
  } catch {
    const r = await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=6&accept-language=fr&q=${encodeURIComponent(q)}`)
    const j = await r.json()
    return j.map((p) => ({ name: p.display_name.split(',')[0], address: p.display_name.split(',').slice(1, 4).join(',').trim(), lat: Number(p.lat), lng: Number(p.lon) }))
  }
}

// Heure de salle + notif « T'es allé à la salle ? »
function Reminder() {
  const [s, set] = useStore()
  const [busy, setBusy] = useState(false)
  const [help, setHelp] = useState(false)
  const on = s.push?.enabled && s.push.reminder !== false
  const toggle = async () => {
    if (on) { await setReminder(s, false); return toast('Rappel coupé') }
    if (needsInstall()) return setHelp(true)
    setBusy(true)
    const r = await setReminder(s, true).catch(() => ({ ok: false, error: 'Erreur' }))
    setBusy(false)
    if (r.ok) toast('Rappel activé 🔔')
    else if (r.error === 'install') setHelp(true)
    else toast(r.error)
  }
  return (
    <div className="card">
      <div className="label" style={{ marginBottom: 12 }}>Rappel</div>
      <div className="row between" style={{ marginBottom: 14 }}>
        <span style={{ fontWeight: 500 }}>Je vais à la salle vers</span>
        <input type="time" value={s.profile.gymTime || '18:00'} onChange={(e) => e.target.value && set((st) => ({ ...st, profile: { ...st.profile, gymTime: e.target.value } }))} style={{ width: 132, textAlign: 'center' }} />
      </div>
      <div className="row between">
        <div>
          <div style={{ fontWeight: 600 }}>Me demander si j'y suis allé</div>
          <div className="mut" style={{ fontSize: 12 }}>Notif à {notifyTime(s.profile)}, les jours de séance</div>
        </div>
        <button className={`toggle ${on ? 'on' : ''}`} onClick={toggle} disabled={busy} />
      </div>
      {s.push?.enabled && <button className="btn ghost sm" style={{ marginTop: 12 }} onClick={async () => { const r = await testPush(s); toast(r?.ok ? 'Notif envoyée' : 'Échec, réactive le rappel') }}>Envoyer une notif test</button>}
      <Sheet open={help} onClose={() => setHelp(false)}>
        <h2 style={{ fontSize: 22 }}>Une étape avant</h2>
        <p className="mut" style={{ fontSize: 15, lineHeight: 1.5 }}>Sur iPhone, Apple n'envoie les notifs qu'aux applis sur l'écran d'accueil.</p>
        <div className="list-item"><div className="ico" style={{ width: 32, height: 32 }}>1</div><div>Touche <b>Partager</b> en bas de Safari</div></div>
        <div className="list-item"><div className="ico" style={{ width: 32, height: 32 }}>2</div><div><b>Sur l'écran d'accueil</b> › Ajouter</div></div>
        <div className="list-item"><div className="ico" style={{ width: 32, height: 32 }}>3</div><div>Ouvre Grind depuis l'icône et réactive le rappel</div></div>
        <button className="btn block" style={{ marginTop: 16 }} onClick={() => setHelp(false)}>Compris</button>
      </Sheet>
    </div>
  )
}

export default function Gym({ onArrive, embedded }) {
  const [s, set] = useStore()
  const [q, setQ] = useState('')
  const [results, setResults] = useState([])
  const [busy, setBusy] = useState(false)
  const [dist, setDist] = useState(null)
  const [me, setMe] = useState(null)
  const [near, setNear] = useState(null)
  const timer = useRef(null)

  // Recherche intelligente : les salles autour de toi d'abord (sans popup si la position est déjà autorisée)
  const loadNear = async (p) => { setMe(p); try { setNear(await nearbyGyms(p)) } catch { setNear([]) } }
  useEffect(() => { quietPosition().then((p) => p && loadNear(p)) }, [])
  const askNear = async () => { setBusy(true); try { await loadNear(await getPosition()) } catch { toast('Autorise la localisation dans les réglages') } setBusy(false) }
  const norm = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '')
  const nearMatch = q.trim().length >= 2 ? (near || []).filter((g) => norm(g.name + g.brand).includes(norm(q))) : (near || []).slice(0, 6)

  // recherche pendant qu'on tape
  useEffect(() => {
    clearTimeout(timer.current)
    if (q.trim().length < 3) { setResults([]); return }
    let stale = false
    timer.current = setTimeout(async () => {
      setBusy(true)
      try { const list = (await searchPlaces(q.trim(), me || s.gym)).map((r) => ({ ...r, dist: me ? distance(me, r) : null })).sort((a, b) => (a.dist ?? 1e9) - (b.dist ?? 1e9)); if (!stale) setResults(list) } catch { if (!stale) toast('Recherche impossible') }
      setBusy(false)
    }, 400)
    return () => { stale = true; clearTimeout(timer.current) }
  }, [q]) // eslint-disable-line

  const choose = (g) => {
    set((st) => ({ ...st, gym: { name: g.name, address: g.address, lat: g.lat, lng: g.lng, radius: st.gym?.radius || 150 } }))
    setQ(''); setResults([]); setDist(null)
    toast('Salle enregistrée 📍')
  }
  const useHere = async () => {
    setBusy(true)
    try {
      const p = await getPosition()
      choose({ name: s.gym?.name || 'Ma salle', address: 'Position enregistrée sur place', lat: p.lat, lng: p.lng })
    } catch { toast('Autorise la localisation dans les réglages') }
    setBusy(false)
  }
  const check = async () => {
    try {
      const p = await getPosition()
      const d = distance(p, s.gym)
      setDist(d)
      if (d <= (s.gym.radius || 150)) onArrive()
      else toast(`T'es à ${fmtDist(d)} de ta salle`)
    } catch { toast('Autorise la localisation dans les réglages') }
  }

  const recent = Object.entries(s.done).filter(([, v]) => v.source === 'gps').sort((a, b) => b[0].localeCompare(a[0])).slice(0, 5)

  return (
    <div className={embedded ? '' : 'screen'}>
      {s.gym ? (
        <div className="card">
          <div className="label">Ma salle</div>
          <h3 style={{ fontSize: 22, marginTop: 6 }}>{s.gym.name}</h3>
          {s.gym.address && <div className="mut" style={{ fontSize: 13, marginTop: 2 }}>{s.gym.address}</div>}
          <div className="mut" style={{ fontSize: 13, marginTop: 12, lineHeight: 1.45 }}>
            Ouvre Grind en arrivant : si t'es à la salle, on te propose de valider ta séance en un tap.
          </div>
          <button className="btn ghost block" style={{ marginTop: 14 }} onClick={check}><Icon n="pin" s={17} /> Je suis à la salle ?{dist !== null ? ` · ${fmtDist(dist)}` : ''}</button>
        </div>
      ) : (
        <div className="card">
          <div className="label">Ma salle</div>
          <h3 style={{ fontSize: 20, marginTop: 6 }}>Ajoute ta salle</h3>
          <div className="mut" style={{ fontSize: 13, marginTop: 4 }}>Cherche-la par son nom, pas besoin d'y être.</div>
        </div>
      )}

      <Reminder />

      <div className="card">
        <div className="label" style={{ marginBottom: 10 }}>{s.gym ? 'Changer de salle' : 'Chercher ma salle'}</div>
        <div className="search glass" style={{ borderRadius: 16 }}>
          <Icon n="search" s={18} />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Nom de ta salle ou de la chaîne" style={{ background: 'none', border: 0, padding: 0, boxShadow: 'none', backdropFilter: 'none' }} />
        </div>
        {nearMatch.length > 0 && <div className="mut" style={{ fontSize: 12, fontWeight: 700, letterSpacing: '.06em', textTransform: 'uppercase', margin: '14px 2px 2px' }}>{q.trim().length >= 2 ? 'Près de toi' : 'Salles près de toi'}</div>}
        {nearMatch.map((r, i) => (
          <button key={'n' + i} className="list-item" style={{ width: '100%', textAlign: 'left' }} onClick={() => choose(r)}>
            <div className="ico"><Icon n="pin" s={17} /></div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontWeight: 600 }}>{r.name}</div>
              <div className="mut" style={{ fontSize: 12, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{fmtD(r.dist)}{r.address ? ` · ${r.address}` : ''}</div>
            </div>
          </button>
        ))}
        {!near && !q && <button className="btn ghost block" style={{ marginTop: 12 }} onClick={askNear} disabled={busy}><Icon n="search" s={17} /> Trouver les salles autour de moi</button>}
        {busy && q && <div className="mut" style={{ fontSize: 13, marginTop: 10 }}>Recherche…</div>}
        {results.length > 0 && q.trim().length >= 3 && nearMatch.length > 0 && <div className="mut" style={{ fontSize: 12, fontWeight: 700, letterSpacing: '.06em', textTransform: 'uppercase', margin: '14px 2px 2px' }}>Ailleurs</div>}
        {results.filter((r) => !nearMatch.some((n) => Math.abs(n.lat - r.lat) < 0.0008 && Math.abs(n.lng - r.lng) < 0.0008)).map((r, i) => (
          <button key={i} className="list-item" style={{ width: '100%', textAlign: 'left' }} onClick={() => choose(r)}>
            <div className="ico"><Icon n="pin" s={17} /></div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontWeight: 600 }}>{r.name}</div>
              <div className="mut" style={{ fontSize: 12, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{r.dist != null ? fmtD(r.dist) + ' · ' : ''}{r.address}</div>
            </div>
          </button>
        ))}
        <button className="btn ghost block" style={{ marginTop: 12 }} onClick={useHere} disabled={busy}><Icon n="pin" s={17} /> Je suis à ma salle : utiliser ma position</button>
      </div>

      {recent.length > 0 && (
        <div className="card">
          <div className="label" style={{ marginBottom: 4 }}>Venues détectées</div>
          {recent.map(([d, v]) => (
            <div className="list-item" key={d}>
              <div className="ico"><Icon n="pin" s={18} /></div>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 600 }}>{v.label}</div>
                <div className="mut" style={{ fontSize: 12 }}>{parseKey(d).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' })}{v.time ? ` · ${v.time}` : ''}</div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
