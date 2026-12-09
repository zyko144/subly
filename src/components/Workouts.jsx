import { useEffect, useState } from 'react'
import { useStore, dkey, parseKey, SESSION_TYPES } from '../store'
import { Icon, Sheet, Seg, Header, toast } from './ui'

export const LIBRARY = {
  Pectoraux: ['Développé couché', 'Développé incliné haltères', 'Écarté poulie', 'Pompes', 'Dips'],
  Dos: ['Tractions', 'Rowing barre', 'Tirage vertical', 'Rowing haltère', 'Soulevé de terre'],
  Épaules: ['Développé militaire', 'Élévations latérales', 'Face pull', 'Oiseau'],
  Bras: ['Curl biceps', 'Curl marteau', 'Extensions triceps', 'Barre au front'],
  Jambes: ['Squat', 'Presse à cuisses', 'Soulevé de terre roumain', 'Leg curl', 'Leg extension', 'Fentes', 'Mollets'],
  Abdos: ['Gainage', 'Crunch', 'Relevé de jambes', 'Roue abdominale'],
  Cardio: ['Course', 'Vélo', 'Rameur', 'Corde à sauter', 'Stairmaster'],
}

export const TEMPLATES = {
  Push: ['Développé couché', 'Développé incliné haltères', 'Développé militaire', 'Élévations latérales', 'Extensions triceps'],
  Pull: ['Tractions', 'Rowing barre', 'Tirage vertical', 'Face pull', 'Curl biceps'],
  Legs: ['Squat', 'Presse à cuisses', 'Soulevé de terre roumain', 'Leg curl', 'Mollets'],
  'Haut du corps': ['Développé couché', 'Rowing barre', 'Développé militaire', 'Tirage vertical', 'Curl biceps'],
  'Bas du corps': ['Squat', 'Soulevé de terre roumain', 'Fentes', 'Leg extension', 'Gainage'],
  'Full body': ['Squat', 'Développé couché', 'Rowing barre', 'Développé militaire', 'Gainage'],
  Cardio: ['Course', 'Vélo', 'Rameur'],
}

const ORDER = [1, 2, 3, 4, 5, 6, 0]
const DOW_FULL = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi']
const volume = (w) => w.exercises.reduce((t, e) => t + e.sets.reduce((a, x) => a + x.reps * (x.kg || 0), 0), 0)

// Dernière perf connue sur un exo, pour pré-remplir les séries
function lastSets(s, name) {
  for (const w of s.workouts) { const e = w.exercises.find((x) => x.name === name); if (e) return e.sets }
  return null
}

export default function Train({ go }) {
  const [s, set] = useStore()
  const [tab, setTab] = useState('session')
  const [active, setActive] = useState(null)
  const [pick, setPick] = useState(false)

  const start = (name, list) => {
    const names = list || TEMPLATES[name] || []
    const ex = names.map((n) => {
      const prev = lastSets(s, n)
      return { name: n, prev, sets: (prev || [{ reps: 10, kg: 0 }]).map((x) => ({ reps: x.reps, kg: x.kg, ok: false })) }
    })
    setActive({ id: Date.now().toString(), date: dkey(), name, exercises: ex, startedAt: Date.now() })
    setPick(false)
  }

  const finish = () => {
    const w = {
      id: active.id, date: active.date, name: active.name, duration: Math.round((Date.now() - active.startedAt) / 60000),
      exercises: active.exercises.filter((e) => e.sets.some((x) => x.ok)).map((e) => ({ name: e.name, sets: e.sets.filter((x) => x.ok).map(({ reps, kg }) => ({ reps, kg })) })),
    }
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

  const todayPlan = s.plan[dkey()]
  const todayLabel = todayPlan?.type === 'workout' ? todayPlan.label : null

  return (
    <div className="screen">
      <Header sub="Entraînement" title="Muscu" />
      <Seg v={tab} set={setTab} tabs={[['session', 'Séance'], ['program', 'Programme'], ['library', 'Exercices'], ['history', 'Historique']]} />

      {tab === 'session' && (
        <>
          <div className="card neon" style={{ '--d': '0.5s' }}>
            <div className="label">Aujourd'hui</div>
            <h2 style={{ fontSize: 24, marginTop: 6 }}>{todayLabel || (todayPlan?.type === 'rest' ? 'Jour de repos 🌙' : 'Séance libre')}</h2>
            {todayLabel && <div className="mut" style={{ fontSize: 13, marginTop: 4 }}>{(TEMPLATES[todayLabel] || []).length} exos · ~{s.profile.duration} min · charges reprises de ta dernière fois</div>}
            {todayLabel && <div className="chips" style={{ marginTop: 12 }}>{(TEMPLATES[todayLabel] || []).map((e) => <span key={e} className="chip" style={{ fontSize: 12 }}>{e}</span>)}</div>}
            <button className="btn white block" style={{ marginTop: 16, borderRadius: 99 }} onClick={() => (todayLabel ? start(todayLabel) : setPick(true))}>
              <Icon n="dumb" s={18} /> {todayLabel ? `Lancer ${todayLabel}` : 'Choisir une séance'}
            </button>
          </div>
          <div className="label" style={{ margin: '6px 0 10px' }}>Autre séance</div>
          <div className="grid2">
            {SESSION_TYPES.filter((t) => t !== 'Autre' && t !== todayLabel).map((t) => (
              <button key={t} className="card" style={{ marginBottom: 0, textAlign: 'left', padding: 14 }} onClick={() => start(t)}>
                <b>{t}</b><div className="mut" style={{ fontSize: 12, marginTop: 2 }}>{(TEMPLATES[t] || []).length} exos</div>
              </button>
            ))}
            <button className="card" style={{ marginBottom: 0, textAlign: 'left', padding: 14 }} onClick={() => start('Séance libre', [])}>
              <b>Vide</b><div className="mut" style={{ fontSize: 12, marginTop: 2 }}>Tu ajoutes tes exos</div>
            </button>
          </div>
        </>
      )}

      {tab === 'program' && (
        <>
          <div className="card">
            <div className="row between" style={{ marginBottom: 6 }}>
              <span className="label">Ta semaine type</span>
              <button className="btn ghost sm" onClick={() => go('calendar')}>Modifier</button>
            </div>
            {ORDER.map((d) => {
              const t = s.weekTemplate[d]
              const isToday = new Date().getDay() === d
              return (
                <div className="list-item" key={d}>
                  <div className="ico" style={t === 'rest' ? { background: 'rgba(108,123,255,.14)', color: '#aab3ff' } : null}><Icon n={t === 'rest' ? 'moon' : 'dumb'} s={18} /></div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 600 }}>{DOW_FULL[d]} {isToday && <span className="o" style={{ fontSize: 12 }}>· aujourd'hui</span>}</div>
                    <div className="mut" style={{ fontSize: 12, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{t === 'rest' ? 'Récupération' : (TEMPLATES[t] || []).join(' · ')}</div>
                  </div>
                  <b style={{ color: t === 'rest' ? '#aab3ff' : 'var(--o3)', fontSize: 14 }}>{t === 'rest' ? 'Repos' : t}</b>
                </div>
              )
            })}
          </div>
          <p className="mut" style={{ fontSize: 12, textAlign: 'center' }}>Programme créé à partir de ton questionnaire. Tu peux le refaire dans Profil.</p>
        </>
      )}

      {tab === 'library' && <Library onStart={(n) => start(n, [n])} />}

      {tab === 'history' && (
        <div className="card">
          {s.workouts.length === 0 && <div className="mut" style={{ padding: '10px 0' }}>Aucune séance pour l'instant.</div>}
          {s.workouts.slice(0, 20).map((w) => (
            <div className="list-item" key={w.id}>
              <div className="ico"><Icon n="dumb" s={19} /></div>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 600 }}>{w.name}</div>
                <div className="mut" style={{ fontSize: 12 }}>{parseKey(w.date).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' })} · {w.exercises.length} exos{w.duration ? ` · ${w.duration} min` : ''}</div>
              </div>
              <div className="num" style={{ fontSize: 14, fontWeight: 600 }}>{(volume(w) / 1000).toFixed(1)} t</div>
            </div>
          ))}
        </div>
      )}

      <Sheet open={pick} onClose={() => setPick(false)}>
        <h2 style={{ fontSize: 22, marginBottom: 14 }}>Quelle séance ?</h2>
        <div style={{ display: 'grid', gap: 10 }}>
          {SESSION_TYPES.filter((t) => t !== 'Autre').map((t) => <button key={t} className="btn ghost block" onClick={() => start(t)}>{t}</button>)}
        </div>
      </Sheet>
    </div>
  )
}

function Library({ onStart }) {
  const [q, setQ] = useState('')
  const [m, setM] = useState('Tous')
  const groups = Object.entries(LIBRARY).filter(([g]) => m === 'Tous' || g === m)
  return (
    <>
      <div className="search glass" style={{ marginBottom: 12, borderRadius: 18 }}>
        <Icon n="search" s={18} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Chercher un exercice" style={{ background: 'none', border: 0, padding: 0, boxShadow: 'none', backdropFilter: 'none' }} />
      </div>
      <div className="chips" style={{ marginBottom: 14, flexWrap: 'nowrap', overflowX: 'auto', paddingBottom: 4 }}>
        {['Tous', ...Object.keys(LIBRARY)].map((g) => <button key={g} className={`chip ${m === g ? 'on' : ''}`} style={{ whiteSpace: 'nowrap' }} onClick={() => setM(g)}>{g}</button>)}
      </div>
      {groups.map(([g, list]) => {
        const f = list.filter((n) => n.toLowerCase().includes(q.toLowerCase()))
        if (!f.length) return null
        return (
          <div className="card" key={g}>
            <div className="label" style={{ marginBottom: 2 }}>{g}</div>
            {f.map((n) => (
              <div className="list-item" key={n}>
                <div style={{ flex: 1, fontWeight: 500 }}>{n}</div>
                <button className="btn ghost sm" onClick={() => onStart(n)}>Faire</button>
              </div>
            ))}
          </div>
        )
      })}
    </>
  )
}

function Active({ w, setW, onFinish, onCancel }) {
  const [rest, setRest] = useState(0)
  const [elapsed, setElapsed] = useState(0)
  const [add, setAdd] = useState(false)

  useEffect(() => {
    const id = setInterval(() => {
      setElapsed(Math.floor((Date.now() - w.startedAt) / 1000))
      setRest((r) => (r > 0 ? r - 1 : 0))
    }, 1000)
    return () => clearInterval(id)
  }, [w.startedAt])
  useEffect(() => { if (rest === 1 && navigator.vibrate) navigator.vibrate([200, 100, 200]) }, [rest])

  const upd = (ei, si, patch) => setW({ ...w, exercises: w.exercises.map((e, i) => i !== ei ? e : { ...e, sets: e.sets.map((x, j) => j !== si ? x : { ...x, ...patch }) }) })
  const addSet = (ei) => setW({ ...w, exercises: w.exercises.map((e, i) => i !== ei ? e : { ...e, sets: [...e.sets, { ...(e.sets[e.sets.length - 1] || { reps: 10, kg: 0 }), ok: false }] }) })
  const tick = (ei, si) => { const ok = !w.exercises[ei].sets[si].ok; upd(ei, si, { ok }); if (ok) setRest(90) }
  const mm = (t) => `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`
  const doneSets = w.exercises.reduce((a, e) => a + e.sets.filter((x) => x.ok).length, 0)
  const allSets = w.exercises.reduce((a, e) => a + e.sets.length, 0)

  return (
    <div className="screen">
      <div className="top">
        <div><div className="sub">En cours · {mm(elapsed)} · {doneSets}/{allSets} séries</div><h1>{w.name}</h1></div>
        <button className="gbtn glass" onClick={onCancel}><Icon n="x" s={18} /></button>
      </div>
      <div className="progress" style={{ marginBottom: 16 }}><i style={{ width: `${allSets ? (doneSets / allSets) * 100 : 0}%` }} /></div>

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
          <h3 style={{ fontSize: 17 }}>{e.name}</h3>
          <div className="mut" style={{ fontSize: 12, margin: '2px 0 10px' }}>{e.prev ? `Dernière fois : ${e.prev.map((x) => `${x.kg}×${x.reps}`).join(', ')}` : 'Première fois sur cet exo'}</div>
          <div className="row mut" style={{ fontSize: 11, fontWeight: 600, marginBottom: 6 }}>
            <span style={{ width: 28 }}>#</span><span style={{ flex: 1 }}>KG</span><span style={{ flex: 1 }}>REPS</span><span style={{ width: 42 }} />
          </div>
          {e.sets.map((x, si) => (
            <div className="row" key={si} style={{ marginBottom: 8 }}>
              <span style={{ width: 28 }} className="mut">{si + 1}</span>
              <input type="number" inputMode="decimal" value={x.kg} onChange={(ev) => upd(ei, si, { kg: Number(ev.target.value) })} style={{ flex: 1, padding: 10 }} />
              <input type="number" inputMode="numeric" value={x.reps} onChange={(ev) => upd(ei, si, { reps: Number(ev.target.value) })} style={{ flex: 1, padding: 10 }} />
              <button onClick={() => tick(ei, si)} style={{ width: 42, height: 42, borderRadius: 12, display: 'grid', placeItems: 'center', background: x.ok ? 'linear-gradient(135deg,var(--o1),var(--o2))' : 'rgba(255,255,255,.08)', color: x.ok ? '#1a0900' : 'var(--mut)', boxShadow: x.ok ? 'var(--glow)' : 'none' }}>
                <Icon n="check" s={18} w={2.5} />
              </button>
            </div>
          ))}
          <button className="btn ghost sm" onClick={() => addSet(ei)}>+ Série</button>
        </div>
      ))}

      <button className="btn ghost block" style={{ marginBottom: 10 }} onClick={() => setAdd(true)}><Icon n="plus" s={18} /> Ajouter un exercice</button>
      <button className="btn block" onClick={onFinish}>Terminer la séance</button>

      <Sheet open={add} onClose={() => setAdd(false)}>
        <h2 style={{ fontSize: 22, marginBottom: 10 }}>Ajouter un exercice</h2>
        {Object.entries(LIBRARY).map(([g, list]) => (
          <div key={g} style={{ marginBottom: 12 }}>
            <div className="label" style={{ marginBottom: 6 }}>{g}</div>
            <div className="chips">{list.map((n) => <button key={n} className="chip" onClick={() => { setW({ ...w, exercises: [...w.exercises, { name: n, sets: [{ reps: 10, kg: 0, ok: false }] }] }); setAdd(false) }}>{n}</button>)}</div>
          </div>
        ))}
      </Sheet>
    </div>
  )
}
