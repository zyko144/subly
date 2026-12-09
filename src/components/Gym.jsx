import { useEffect, useState } from 'react'
import { useStore, dkey, parseKey, sessionsOf } from '../store'
import { getPosition, watchGym, distance, notify, downloadIcs } from '../sensors'
import { Icon, Sheet, toast } from './ui'

export function arrivalMessage(s, label, time) {
  return `Séance ${label} à ${s.gym?.name || 'la salle'} 💪 — arrivé à ${time}`
}

// Popup d'arrivée : utilisée partout dans l'appli (montée dans App)
export function ArrivalSheet({ open, onClose }) {
  const [s, set] = useStore()
  const k = dkey()
  const now = new Date()
  const time = now.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
  const planned = s.plan[k]?.type === 'workout' ? s.plan[k].label : sessionsOf(s)[0]
  const [label, setLabel] = useState(planned)
  const [msg, setMsg] = useState(arrivalMessage(s, planned, time))

  useEffect(() => { if (open) { setLabel(planned); setMsg(arrivalMessage(s, planned, time)) } }, [open]) // eslint-disable-line

  const save = (ics) => {
    set((st) => ({ ...st, done: { ...st.done, [k]: { label, note: msg, time, source: 'gps' } } }))
    if (ics) downloadIcs(k, `Séance ${label}`, msg)
    toast('Ajouté au calendrier ✅')
    onClose()
  }
  const later = () => { set((st) => ({ ...st, dismissed: { ...st.dismissed, [k]: true } })); onClose() }

  return (
    <Sheet open={open} onClose={later}>
      <div className="row" style={{ marginBottom: 14 }}>
        <div className="pulse" />
        <div>
          <h2 style={{ fontSize: 22 }}>T'es arrivé à la salle</h2>
          <div className="mut" style={{ fontSize: 13 }}>{s.gym?.name} · {time}</div>
        </div>
      </div>
      <div className="label" style={{ margin: '6px 0 8px' }}>Séance</div>
      <div className="chips" style={{ marginBottom: 14 }}>
        {sessionsOf(s).map((t) => (
          <button key={t} className={`chip ${label === t ? 'on' : ''}`} onClick={() => { setLabel(t); setMsg(arrivalMessage(s, t, time)) }}>{t}</button>
        ))}
      </div>
      <div className="label" style={{ marginBottom: 8 }}>Message proposé</div>
      <textarea rows={3} value={msg} onChange={(e) => setMsg(e.target.value)} />
      <button className="btn block" style={{ marginTop: 16 }} onClick={() => save(false)}><Icon n="check" s={18} /> Ajouter au calendrier</button>
      <div className="grid2" style={{ marginTop: 10 }}>
        <button className="btn ghost" onClick={() => save(true)}>+ Calendrier du tel</button>
        <button className="btn ghost" onClick={later}>Pas aujourd'hui</button>
      </div>
    </Sheet>
  )
}

export default function Gym({ onArrive, embedded }) {
  const [s, set] = useStore()
  const [dist, setDist] = useState(null)
  const [name, setName] = useState(s.gym?.name || '')
  const [radius, setRadius] = useState(s.gym?.radius || 120)
  const [busy, setBusy] = useState(false)
  const [watching, setWatching] = useState(false)
  const k = dkey()

  useEffect(() => {
    if (!watching || !s.gym) return
    return watchGym(s.gym, () => {
      if (!s.done[k] && !s.dismissed[k]) {
        notify('T\'es arrivé à la salle 💪', 'On note la séance du jour ?')
        onArrive()
      }
    }, setDist)
  }, [watching, s.gym, s.done, s.dismissed]) // eslint-disable-line

  const saveHere = async () => {
    setBusy(true)
    try {
      const p = await getPosition()
      set((st) => ({ ...st, gym: { name: name || 'Ma salle', lat: p.lat, lng: p.lng, radius: Number(radius) } }))
      setDist(0)
      toast('Salle enregistrée 📍')
    } catch {
      toast('Autorise la localisation pour ça')
    }
    setBusy(false)
  }

  const check = async () => {
    try {
      const p = await getPosition()
      const d = distance(p, s.gym)
      setDist(d)
      if (d <= s.gym.radius) onArrive()
      else toast(`T'es à ${d < 1000 ? Math.round(d) + ' m' : (d / 1000).toFixed(1) + ' km'} de la salle`)
    } catch { toast('Localisation refusée') }
  }

  const enableWatch = async () => {
    if ('Notification' in window && Notification.permission === 'default') await Notification.requestPermission().catch(() => {})
    setWatching(!watching)
  }

  const recent = Object.entries(s.done).sort((a, b) => b[0].localeCompare(a[0])).slice(0, 5)

  return (
    <div className={embedded ? '' : 'screen'}>
      {!embedded && <div className="top"><h1>Ma salle</h1><div className="logo"><Icon n="pin" s={20} /></div></div>}

      <div className={`card neon ${dist !== null && s.gym && dist <= s.gym.radius ? 'arrive' : ''}`} style={{ '--d': '2s' }}>
        {s.gym ? (
          <>
            <div className="row between">
              <div>
                <div className="label">Salle enregistrée</div>
                <h3 style={{ fontSize: 21, marginTop: 6 }}>{s.gym.name}</h3>
                <div className="mut" style={{ fontSize: 13, marginTop: 3 }}>Rayon de détection : {s.gym.radius} m</div>
              </div>
              {watching && <div className="pulse" />}
            </div>
            <div className="row between" style={{ marginTop: 16, padding: '12px 14px', background: 'var(--card2)', borderRadius: 16 }}>
              <div>
                <div style={{ fontWeight: 600 }}>Détection automatique</div>
                <div className="mut" style={{ fontSize: 12 }}>{watching ? (dist !== null ? `Distance : ${dist < 1000 ? Math.round(dist) + ' m' : (dist / 1000).toFixed(1) + ' km'}` : 'Recherche GPS…') : 'Te propose de noter la séance en arrivant'}</div>
              </div>
              <button className={`toggle ${watching ? 'on' : ''}`} onClick={enableWatch} />
            </div>
            <div className="grid2" style={{ marginTop: 12 }}>
              <button className="btn ghost sm" onClick={check}>Je suis où ?</button>
              <button className="btn sm" onClick={onArrive}>Simuler l'arrivée</button>
            </div>
          </>
        ) : (
          <div className="mut">Aucune salle. Va à ta salle et enregistre la position 👇</div>
        )}
      </div>

      <div className="card">
        <div className="label" style={{ marginBottom: 10 }}>{s.gym ? 'Changer de salle' : 'Ajouter ma salle'}</div>
        <input placeholder="Nom (ex : Basic-Fit République)" value={name} onChange={(e) => setName(e.target.value)} />
        <div className="row" style={{ marginTop: 12 }}>
          <span className="mut" style={{ fontSize: 13, whiteSpace: 'nowrap' }}>Rayon {radius} m</span>
          <input type="range" min="50" max="400" step="10" value={radius} onChange={(e) => setRadius(e.target.value)} style={{ padding: 0, accentColor: '#ff5e00', background: 'none', border: 0 }} />
        </div>
        <button className="btn block" style={{ marginTop: 12 }} onClick={saveHere} disabled={busy}>
          <Icon n="pin" s={18} /> {busy ? 'Localisation…' : 'Je suis à la salle : enregistrer ici'}
        </button>
      </div>

      <div className="card">
        <div className="label" style={{ marginBottom: 4 }}>Dernières venues</div>
        {recent.map(([d, v]) => (
          <div className="list-item" key={d}>
            <div className="ico"><Icon n={v.source === 'gps' ? 'pin' : 'check'} s={19} /></div>
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 600 }}>{v.label}</div>
              <div className="mut" style={{ fontSize: 12 }}>{parseKey(d).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' })} · {v.time || '—'}</div>
            </div>
            <span className="chip" style={{ fontSize: 11 }}>{v.source === 'gps' ? 'GPS' : 'Manuel'}</span>
          </div>
        ))}
      </div>
      <p className="mut" style={{ fontSize: 12, textAlign: 'center', padding: '0 10px' }}>
        Sur le web, la détection marche quand l'appli est ouverte. En natif, elle tournera en arrière-plan (géofence).
      </p>
    </div>
  )
}
