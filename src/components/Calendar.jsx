import { useState } from 'react'
import { useStore, dkey, addDays, parseKey, sessionsOf } from '../store'
import { Icon, Sheet, MONTHS, DOW, toast } from './ui'

const DOW_FULL = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi']

export default function Calendar() {
  const [s, set] = useStore()
  const now = new Date()
  const [cur, setCur] = useState(new Date(now.getFullYear(), now.getMonth(), 1))
  const [sel, setSel] = useState(null)
  const [tpl, setTpl] = useState(false)
  const todayK = dkey()

  const y = cur.getFullYear(), m = cur.getMonth()
  const first = new Date(y, m, 1)
  const start = addDays(first, -((first.getDay() + 6) % 7))
  const cells = [...Array(42)].map((_, i) => addDays(start, i))

  return (
    <div className="screen">
      <div className="top">
        <h1>Planning</h1>
        <button className="btn ghost sm" onClick={() => setTpl(true)}>Semaine type</button>
      </div>

      <div className="row between" style={{ margin: '4px 0 10px' }}>
        <button className="gbtn glass" onClick={() => setCur(new Date(y, m - 1, 1))} aria-label="Mois précédent"><Icon n="chevL" s={20} /></button>
        <h2 style={{ fontSize: 22, textTransform: 'capitalize' }}>{MONTHS[m]} {y}</h2>
        <button className="gbtn glass" onClick={() => setCur(new Date(y, m + 1, 1))} aria-label="Mois suivant"><Icon n="chevR" s={20} /></button>
      </div>

      <div className="cal3">
        {DOW.map((d, i) => <div key={i} className="h">{d}</div>)}
        {cells.slice(0, cells[35].getMonth() === m ? 42 : 35).map((d) => {
          const k = dkey(d)
          const done = s.done[k], plan = s.plan[k]
          const st = done ? 'done' : plan?.type === 'rest' ? 'rest' : plan?.type === 'pause' || plan?.skipped ? '' : plan?.type === 'workout' && k < todayK ? 'missed' : ''
          return (
            <button key={k} className={`pill ${st} ${d.getMonth() !== m ? 'out' : ''} ${k === todayK ? 'today' : ''}`} onClick={() => setSel(k)}>
              {d.getDate()}
              {st === 'rest' && <span className="moon"><Icon n="moon" s={10} w={2.4} /></span>}
            </button>
          )
        })}
      </div>

      <div className="row mut" style={{ justifyContent: 'center', gap: 16, fontSize: 13, margin: '14px 0 18px' }}>
        <span className="row" style={{ gap: 6 }}><i className="lg done" />Fait</span>
        <span className="row" style={{ gap: 6 }}><i className="lg rest" />Repos</span>
        <span className="row" style={{ gap: 6 }}><i className="lg missed" />Raté</span>
      </div>

      <div className="card">
        <div className="label" style={{ marginBottom: 4 }}>{now.getDay() === 0 ? "Aujourd'hui" : "Jusqu'à dimanche"}</div>
        {[...Array(((7 - now.getDay()) % 7) + 1)].map((_, i) => {
          const d = addDays(now, i), k = dkey(d)
          const done = s.done[k], plan = s.plan[k]
          const label = done ? done.label : plan?.type === 'workout' ? plan.label : plan?.type === 'pause' ? 'Pause' : plan?.type === 'rest' ? 'Repos' : '—'
          return (
            <button key={k} className="list-item" style={{ width: '100%', textAlign: 'left' }} onClick={() => setSel(k)}>
              <div style={{ width: 54 }}>
                <div style={{ fontWeight: 700, fontSize: 15, textTransform: 'capitalize' }}>{i === 0 ? "Auj." : d.toLocaleDateString('fr-FR', { weekday: 'short' }).replace('.', '')}</div>
                <div className="mut" style={{ fontSize: 12 }}>{d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}</div>
              </div>
              <div style={{ flex: 1, fontWeight: 600, fontSize: 16, color: label === 'Repos' ? 'var(--rest2)' : label === 'Pause' || label === '—' ? 'var(--mut)' : '#fff' }}>{label}</div>
              {done ? <span className="lg done" /> : label === 'Repos' ? <span className="moonbadge"><Icon n="moon" s={15} w={2.2} /></span> : null}
            </button>
          )
        })}
      </div>

      <DaySheet key={sel || ''} k={sel} onClose={() => setSel(null)} s={s} set={set} />
      <TemplateSheet open={tpl} onClose={() => setTpl(false)} s={s} set={set} />
    </div>
  )
}

function DaySheet({ k, onClose, s, set }) {
  const [label, setLabel] = useState(() => (k && s.plan[k]?.label) || sessionsOf(s)[0])
  const [note, setNote] = useState('')
  if (!k) return null
  const d = parseKey(k)
  const done = s.done[k], plan = s.plan[k]
  const past = k <= dkey()

  const upd = (fn, msg) => { set(fn); toast(msg); onClose() }
  const markDone = () => upd((st) => ({ ...st, done: { ...st.done, [k]: { label, note, time: '', source: 'manuel' } } }), 'Séance ajoutée ✅')
  const planIt = () => upd((st) => ({ ...st, plan: { ...st.plan, [k]: { type: 'workout', label } } }), `${label} planifié`)
  const rest = () => upd((st) => ({ ...st, plan: { ...st.plan, [k]: { type: 'rest', user: true } } }), 'Jour de repos')
  const clear = () => upd((st) => {
    const p = { ...st.plan }, dn = { ...st.done }; delete p[k]; delete dn[k]
    return { ...st, plan: p, done: dn }
  }, 'Jour effacé')

  return (
    <Sheet open onClose={onClose}>
      <h2 style={{ fontSize: 22, textTransform: 'capitalize' }}>{d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}</h2>
      <div className="mut" style={{ fontSize: 13, margin: '4px 0 16px' }}>
        {done ? `✅ ${done.label}${done.time ? ' · ' + done.time : ''} · ${done.source === 'gps' ? 'détecté à la salle' : 'manuel'}` : plan?.type === 'rest' ? '🌙 Repos' : plan?.label ? `Prévu : ${plan.label}` : 'Rien pour ce jour'}
      </div>
      {done?.note && <div className="card" style={{ padding: 12, fontSize: 14 }}>{done.note}</div>}

      <div className="label" style={{ marginBottom: 8 }}>Type de séance</div>
      <div className="chips" style={{ marginBottom: 14 }}>
        {sessionsOf(s).map((t) => <button key={t} className={`chip ${label === t ? 'on' : ''}`} onClick={() => setLabel(t)}>{t}</button>)}
      </div>
      {past && !done && <input placeholder="Note (optionnel)" value={note} onChange={(e) => setNote(e.target.value)} style={{ marginBottom: 12 }} />}

      <div style={{ display: 'grid', gap: 10 }}>
        {past && !done && <button className="btn block" onClick={markDone}><Icon n="check" s={18} /> J'y suis allé</button>}
        <button className={`btn block ${past && !done ? 'ghost' : ''}`} onClick={planIt}><Icon n="dumb" s={18} /> Planifier {label}</button>
        <div className="grid2">
          <button className="btn ghost" onClick={rest}><Icon n="moon" s={17} /> Repos</button>
          <button className="btn ghost" onClick={clear}><Icon n="trash" s={17} /> Effacer</button>
        </div>
      </div>
    </Sheet>
  )
}

function TemplateSheet({ open, onClose, s, set }) {
  const [t, setT] = useState(s.weekTemplate)
  const [weeks, setWeeks] = useState(8)
  if (!open) return null
  const order = [1, 2, 3, 4, 5, 6, 0]
  const opts = ['rest', ...new Set([...sessionsOf(s), ...Object.values(t).filter((v) => v !== 'rest')])]
  const apply = () => {
    set((st) => {
      const plan = { ...st.plan }
      for (let i = 0; i < weeks * 7; i++) {
        const d = addDays(new Date(), i), k = dkey(d)
        if (st.done[k] || plan[k]?.type === 'pause') continue
        const v = t[d.getDay()]
        if (v === 'rest') { if (!plan[k]?.user) delete plan[k] } else plan[k] = { type: 'workout', label: v }
      }
      return { ...st, weekTemplate: t, plan }
    })
    toast(`Planning appliqué sur ${weeks} semaines`)
    onClose()
  }
  return (
    <Sheet open onClose={onClose}>
      <h2 style={{ fontSize: 22 }}>Semaine type</h2>
      <p className="mut" style={{ fontSize: 13, margin: '4px 0 14px' }}>Planifie tes séances et tes repos d'un coup, ça remplit le calendrier.</p>
      {order.map((d) => (
        <div className="row between" key={d} style={{ marginBottom: 10 }}>
          <span style={{ fontWeight: 600, width: 90 }}>{DOW_FULL[d]}</span>
          <select value={t[d]} onChange={(e) => setT({ ...t, [d]: e.target.value })} style={{ flex: 1 }}>
            {opts.map((o) => <option key={o} value={o}>{o === 'rest' ? '🌙 Repos' : o}</option>)}
          </select>
        </div>
      ))}
      <div className="row" style={{ margin: '14px 0' }}>
        <span className="mut" style={{ fontSize: 13, whiteSpace: 'nowrap' }}>Sur {weeks} semaines</span>
        <input type="range" min="1" max="26" value={weeks} onChange={(e) => setWeeks(Number(e.target.value))} style={{ padding: 0, accentColor: '#ff5e00', background: 'none', border: 0 }} />
      </div>
      <button className="btn block" onClick={apply}>Appliquer au calendrier</button>
    </Sheet>
  )
}
