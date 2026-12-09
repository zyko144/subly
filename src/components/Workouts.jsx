import { useEffect, useState } from 'react'
import { useStore, dkey, parseKey, SESSION_TYPES } from '../store'
import { Icon, Sheet, toast } from './ui'

const TEMPLATES = {
  Push: ['Développé couché', 'Développé incliné haltères', 'Développé militaire', 'Élévations latérales', 'Dips', 'Extensions triceps'],
  Pull: ['Tractions', 'Rowing barre', 'Tirage vertical', 'Face pull', 'Curl biceps', 'Curl marteau'],
  Legs: ['Squat', 'Leg press', 'Soulevé de terre roumain', 'Leg curl', 'Fentes', 'Mollets'],
  'Full body': ['Squat', 'Développé couché', 'Rowing barre', 'Développé militaire', 'Gainage'],
  Cardio: ['Course', 'Vélo', 'Rameur', 'Corde à sauter'],
}

export default function Workouts() {
  const [s, set] = useStore()
  const [active, setActive] = useState(null) // séance en cours
  const [pick, setPick] = useState(false)

  const start = (name) => {
    const ex = (TEMPLATES[name] || []).slice(0, 4).map((n) => ({ name: n, sets: [{ reps: 10, kg: 0, ok: false }] }))
    setActive({ id: Date.now().toString(), date: dkey(), name, exercises: ex, startedAt: Date.now() })
    setPick(false)
  }

  const finish = () => {
    const w = { ...active, exercises: active.exercises.filter((e) => e.sets.some((x) => x.ok)).map((e) => ({ name: e.name, sets: e.sets.filter((x) => x.ok).map(({ reps, kg }) => ({ reps, kg })) })) }
    if (!w.exercises.length) { setActive(null); return toast('Séance vide, rien enregistré') }
    const k = dkey()
    set((st) => ({
      ...st, workouts: [w, ...st.workouts],
      done: st.done[k] ? st.done[k] : { ...st.done, [k]: { label: w.name, note: '', time: new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }), source: 'manuel' } },
    }))
    setActive(null)
    toast('Séance enregistrée 🔥')
  }

  if (active) return <Active w={active} setW={setActive} onFinish={finish} onCancel={() => setActive(null)} />

  // records perso : charge max par exo
  const prs = {}
  s.workouts.forEach((w) => w.exercises.forEach((e) => e.sets.forEach((x) => { if (x.kg > (prs[e.name]?.kg || 0)) prs[e.name] = { kg: x.kg, reps: x.reps } })))
  const prList = Object.entries(prs).sort((a, b) => b[1].kg - a[1].kg).slice(0, 4)
  const volume = (w) => w.exercises.reduce((t, e) => t + e.sets.reduce((a, x) => a + x.reps * (x.kg || 0), 0), 0)

  return (
    <div className="screen">
      <div className="top"><div><div className="sub">Entraînement</div><h1>Séances</h1></div></div>

      <button className="card neon" style={{ width: '100%', textAlign: 'left', '--d': '0.5s' }} onClick={() => setPick(true)}>
        <div className="row">
          <div className="ico" style={{ width: 52, height: 52, background: 'linear-gradient(135deg,var(--o1),var(--o3))', color: '#1a0900', boxShadow: 'var(--glow)' }}><Icon n="plus" s={26} w={2.4} /></div>
          <div>
            <h3 style={{ fontSize: 19 }}>Démarrer une séance</h3>
            <div className="mut" style={{ fontSize: 13 }}>Prévu aujourd'hui : {s.plan[dkey()]?.label || 'libre'}</div>
          </div>
        </div>
      </button>

      {prList.length > 0 && (
        <div className="card">
          <div className="label" style={{ marginBottom: 10 }}><Icon n="trophy" s={14} /> Records perso</div>
          <div className="grid2">
            {prList.map(([n, p]) => (
              <div key={n} style={{ background: 'var(--card2)', borderRadius: 14, padding: 12 }}>
                <div className="num o" style={{ fontSize: 22, fontWeight: 700 }}>{p.kg} kg</div>
                <div className="mut" style={{ fontSize: 12 }}>{n} · {p.reps} reps</div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="card">
        <div className="label" style={{ marginBottom: 4 }}>Historique</div>
        {s.workouts.length === 0 && <div className="mut" style={{ padding: '10px 0' }}>Aucune séance pour l'instant.</div>}
        {s.workouts.slice(0, 12).map((w) => (
          <div className="list-item" key={w.id}>
            <div className="ico"><Icon n="dumb" s={19} /></div>
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 600 }}>{w.name}</div>
              <div className="mut" style={{ fontSize: 12 }}>{parseKey(w.date).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' })} · {w.exercises.length} exos</div>
            </div>
            <div className="num" style={{ fontSize: 14, fontWeight: 600 }}>{(volume(w) / 1000).toFixed(1)} t</div>
          </div>
        ))}
      </div>

      <Sheet open={pick} onClose={() => setPick(false)}>
        <h2 style={{ fontSize: 22, marginBottom: 14 }}>Quelle séance ?</h2>
        <div style={{ display: 'grid', gap: 10 }}>
          {SESSION_TYPES.filter((t) => t !== 'Autre').map((t) => (
            <button key={t} className="btn ghost block" style={{ justifyContent: 'space-between' }} onClick={() => start(t)}>
              <span>{t}</span><span className="mut" style={{ fontSize: 12 }}>{(TEMPLATES[t] || []).length ? `${Math.min(4, TEMPLATES[t].length)} exos` : 'vide'}</span>
            </button>
          ))}
        </div>
      </Sheet>
    </div>
  )
}

function Active({ w, setW, onFinish, onCancel }) {
  const [rest, setRest] = useState(0)
  const [elapsed, setElapsed] = useState(0)
  const [newEx, setNewEx] = useState('')

  useEffect(() => {
    const id = setInterval(() => {
      setElapsed(Math.floor((Date.now() - w.startedAt) / 1000))
      setRest((r) => (r > 0 ? r - 1 : 0))
    }, 1000)
    return () => clearInterval(id)
  }, [w.startedAt])
  useEffect(() => { if (rest === 1 && navigator.vibrate) navigator.vibrate([200, 100, 200]) }, [rest])

  const upd = (ei, si, patch) => setW({ ...w, exercises: w.exercises.map((e, i) => i !== ei ? e : { ...e, sets: e.sets.map((x, j) => j !== si ? x : { ...x, ...patch }) }) })
  const addSet = (ei) => setW({ ...w, exercises: w.exercises.map((e, i) => i !== ei ? e : { ...e, sets: [...e.sets, { ...e.sets[e.sets.length - 1], ok: false }] }) })
  const tick = (ei, si) => { const ok = !w.exercises[ei].sets[si].ok; upd(ei, si, { ok }); if (ok) setRest(90) }
  const mm = (t) => `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`

  return (
    <div className="screen">
      <div className="top">
        <div><div className="sub">En cours · {mm(elapsed)}</div><h1>{w.name}</h1></div>
        <button className="btn ghost sm" onClick={onCancel}><Icon n="x" s={18} /></button>
      </div>

      {rest > 0 && (
        <div className="card neon arrive" style={{ textAlign: 'center' }}>
          <div className="label">Repos</div>
          <div className="timer num">{mm(rest)}</div>
          <div className="row" style={{ justifyContent: 'center' }}>
            <button className="btn ghost sm" onClick={() => setRest(rest + 30)}>+30 s</button>
            <button className="btn ghost sm" onClick={() => setRest(0)}>Passer</button>
          </div>
        </div>
      )}

      {w.exercises.map((e, ei) => (
        <div className="card" key={ei}>
          <h3 style={{ fontSize: 17, marginBottom: 10 }}>{e.name}</h3>
          <div className="row mut" style={{ fontSize: 11, fontWeight: 600, marginBottom: 6 }}>
            <span style={{ width: 28 }}>#</span><span style={{ flex: 1 }}>KG</span><span style={{ flex: 1 }}>REPS</span><span style={{ width: 42 }} />
          </div>
          {e.sets.map((x, si) => (
            <div className="row" key={si} style={{ marginBottom: 8 }}>
              <span style={{ width: 28 }} className="mut">{si + 1}</span>
              <input type="number" inputMode="decimal" value={x.kg} onChange={(ev) => upd(ei, si, { kg: Number(ev.target.value) })} style={{ flex: 1, padding: 10 }} />
              <input type="number" inputMode="numeric" value={x.reps} onChange={(ev) => upd(ei, si, { reps: Number(ev.target.value) })} style={{ flex: 1, padding: 10 }} />
              <button onClick={() => tick(ei, si)} style={{ width: 42, height: 42, borderRadius: 12, display: 'grid', placeItems: 'center', background: x.ok ? 'linear-gradient(135deg,var(--o1),var(--o2))' : 'var(--card2)', color: x.ok ? '#1a0900' : 'var(--mut)', boxShadow: x.ok ? 'var(--glow)' : 'none' }}>
                <Icon n="check" s={18} w={2.5} />
              </button>
            </div>
          ))}
          <button className="btn ghost sm" onClick={() => addSet(ei)}>+ Série</button>
        </div>
      ))}

      <div className="card row">
        <input placeholder="Ajouter un exercice" value={newEx} onChange={(e) => setNewEx(e.target.value)} />
        <button className="btn sm" onClick={() => { if (newEx.trim()) { setW({ ...w, exercises: [...w.exercises, { name: newEx.trim(), sets: [{ reps: 10, kg: 0, ok: false }] }] }); setNewEx('') } }}><Icon n="plus" s={18} /></button>
      </div>
      <button className="btn block" onClick={onFinish}>Terminer la séance</button>
    </div>
  )
}
