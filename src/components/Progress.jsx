import { useState } from 'react'
import { useStore, dkey, addDays, parseKey, countDone, records, badges, activity } from '../store'
import { Icon, Seg, Header, BadgeIcon, fmt, toast } from './ui'
import Widgets from './Widgets'

export default function Progress({ initial = 'weight' }) {
  const [tab, setTab] = useState(initial)
  return (
    <div className="screen">
      <Header sub="Ton évolution" title="Progrès" />
      <Seg v={tab} set={setTab} tabs={[['weight', 'Poids'], ['stats', 'Stats'], ['records', 'Records'], ['badges', 'Succès'], ['widgets', 'Widgets']]} />
      {tab === 'weight' && <Weight />}
      {tab === 'stats' && <Stats />}
      {tab === 'records' && <Records />}
      {tab === 'badges' && <Badges />}
      {tab === 'widgets' && <Widgets embedded />}
    </div>
  )
}

function Weight() {
  const [s, set] = useStore()
  const [kg, setKg] = useState(s.profile.weight)
  const list = s.weights.slice(-30)
  const cur = list.at(-1)?.kg ?? s.profile.weight
  const first = list[0]?.kg ?? cur
  const target = s.profile.targetWeight
  const left = Math.round((cur - target) * 10) / 10
  const startW = s.weights[0]?.kg ?? cur
  const pct = startW === target ? 1 : Math.max(0, Math.min(1, (startW - cur) / (startW - target)))

  const add = () => {
    const k = dkey()
    set((st) => ({ ...st, profile: { ...st.profile, weight: kg }, weights: [...st.weights.filter((w) => w.date !== k), { date: k, kg }].sort((a, b) => a.date.localeCompare(b.date)) }))
    toast('Pesée enregistrée')
  }

  // courbe SVG
  const W = 320, H = 130, pad = 10
  const vals = list.map((w) => w.kg).concat(target)
  const min = Math.min(...vals) - 0.5, max = Math.max(...vals) + 0.5
  const x = (i) => pad + (i / Math.max(1, list.length - 1)) * (W - pad * 2)
  const y = (v) => pad + (1 - (v - min) / (max - min)) * (H - pad * 2)
  const path = list.map((w, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(w.kg).toFixed(1)}`).join(' ')

  return (
    <>
      <div className="card neon" style={{ '--d': '1s' }}>
        <div className="row between">
          <div>
            <div className="label">Poids actuel</div>
            <div className="num" style={{ fontSize: 44, fontWeight: 700, lineHeight: 1.1 }}>{cur}<small style={{ fontSize: 18 }} className="mut"> kg</small></div>
            <div style={{ fontSize: 13, color: cur - first <= 0 ? '#5be3a0' : 'var(--o3)' }}>{cur - first > 0 ? '+' : ''}{Math.round((cur - first) * 10) / 10} kg sur la période</div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div className="label">Objectif</div>
            <div className="num o" style={{ fontSize: 26, fontWeight: 700 }}>{target} kg</div>
            <div className="mut" style={{ fontSize: 12 }}>{left === 0 ? 'Objectif atteint' : `encore ${Math.abs(left)} kg`}</div>
          </div>
        </div>
        <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 140, marginTop: 10 }}>
          <defs><linearGradient id="wg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#ff6a00" stopOpacity=".35" /><stop offset="1" stopColor="#ff6a00" stopOpacity="0" /></linearGradient></defs>
          <line x1={pad} x2={W - pad} y1={y(target)} y2={y(target)} stroke="#ffb547" strokeDasharray="4 5" strokeOpacity=".6" />
          {list.length > 1 && <path d={`${path} L${x(list.length - 1)},${H} L${x(0)},${H} Z`} fill="url(#wg)" />}
          <path d={path} fill="none" stroke="#ff8a1f" strokeWidth="2.5" strokeLinejoin="round" style={{ filter: 'drop-shadow(0 0 6px rgba(255,106,0,.7))' }} />
          {list.length > 0 && <circle cx={x(list.length - 1)} cy={y(cur)} r="4.5" fill="#fff" stroke="#ff6a00" strokeWidth="2" />}
        </svg>
        <div className="mini-bar" style={{ height: 6 }}><i style={{ width: `${pct * 100}%` }} /></div>
        <div className="mut" style={{ fontSize: 12, marginTop: 6 }}>{Math.round(pct * 100)}% du chemin vers ton objectif</div>
      </div>
      <div className="card">
        <div className="label" style={{ marginBottom: 10 }}>Nouvelle pesée</div>
        <div className="row">
          <button className="gbtn glass" onClick={() => setKg(Math.round((kg - 0.1) * 10) / 10)}>−</button>
          <div className="num" style={{ flex: 1, textAlign: 'center', fontSize: 30, fontWeight: 700 }}>{kg.toFixed(1)} <small className="mut" style={{ fontSize: 14 }}>kg</small></div>
          <button className="gbtn glass" onClick={() => setKg(Math.round((kg + 0.1) * 10) / 10)}>+</button>
        </div>
        <button className="btn block" style={{ marginTop: 14 }} onClick={add}><Icon n="scale" s={18} /> Enregistrer</button>
      </div>
    </>
  )
}

function Stats() {
  const [s] = useStore()
  const today = new Date()
  const y = today.getFullYear()
  const weeks = [...Array(12)].map((_, i) => {
    const end = addDays(today, -7 * (11 - i)), start = addDays(end, -6)
    return { n: countDone(s, dkey(start), dkey(end)), l: end.getDate() + '/' + (end.getMonth() + 1) }
  })
  const maxW = Math.max(s.goals.sessionsPerWeek, ...weeks.map((w) => w.n))
  const last30 = [...Array(30)].map((_, i) => activity(s, dkey(addDays(today, -i))).steps)
  const avg = Math.round(last30.reduce((a, b) => a + b, 0) / 30)
  const tonnage = s.workouts.filter((w) => w.date >= dkey(addDays(today, -30))).reduce((t, w) => t + w.exercises.reduce((a, e) => a + e.sets.reduce((b, x) => b + x.reps * (x.kg || 0), 0), 0), 0)
  const durations = s.workouts.filter((w) => w.duration).map((w) => w.duration)
  const avgDur = durations.length ? Math.round(durations.reduce((a, b) => a + b, 0) / durations.length) : s.profile.duration

  return (
    <>
      <div className="grid2" style={{ marginBottom: 14 }}>
        <Tile v={countDone(s, `${y}-01-01`, `${y}-12-31`)} l={`Séances en ${y}`} />
        <Tile v={fmt(avg)} l="Pas / jour (30 j)" />
        <Tile v={(tonnage / 1000).toFixed(1) + ' t'} l="Soulevé (30 j)" />
        <Tile v={avgDur + ' min'} l="Durée moyenne" />
      </div>
      <div className="card">
        <div className="row between"><span className="label">Séances par semaine</span><span className="mut" style={{ fontSize: 12 }}>objectif {s.goals.sessionsPerWeek}</span></div>
        <div className="bars" style={{ height: 130 }}>
          {weeks.map((w, i) => (
            <div key={i}><i className={w.n >= s.goals.sessionsPerWeek ? 'hit' : ''} style={{ height: `${(w.n / maxW) * 100}%` }} /><span style={{ fontSize: 9 }}>{i % 2 ? '' : w.l}</span></div>
          ))}
        </div>
      </div>
      <div className="card">
        <div className="label">Pas sur 30 jours</div>
        <div className="bars" style={{ height: 90, gap: 3 }}>
          {last30.slice().reverse().map((v, i) => <div key={i}><i className={v >= s.goals.steps ? 'hit' : ''} style={{ height: `${(v / Math.max(s.goals.steps, ...last30)) * 100}%` }} /></div>)}
        </div>
      </div>
    </>
  )
}

function Records() {
  const [s] = useStore()
  const list = records(s)
  return (
    <div className="card">
      <div className="label" style={{ marginBottom: 4 }}><Icon n="trophy" s={14} /> Tes meilleurs records</div>
      {list.length === 0 && <div className="mut" style={{ padding: '10px 0' }}>Fais une séance avec des charges pour voir tes records.</div>}
      {list.map(([n, r], i) => (
        <div className="list-item" key={n}>
          <div className="ico" style={i < 3 ? { background: 'linear-gradient(135deg,var(--o1),var(--o3))', color: '#1a0900' } : null}>{i < 3 ? <b>{i + 1}</b> : <Icon n="trophy" s={17} />}</div>
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 600 }}>{n}</div>
            <div className="mut" style={{ fontSize: 12 }}>{r.kg} kg × {r.reps} · {parseKey(r.date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}</div>
          </div>
          <div style={{ textAlign: 'right' }}><div className="num o" style={{ fontWeight: 700, fontSize: 18 }}>{r.e1rm} kg</div><div className="mut" style={{ fontSize: 10 }}>max estimé</div></div>
        </div>
      ))}
      <p className="mut" style={{ fontSize: 11, marginBottom: 0 }}>Max estimé = charge que tu pourrais soulever une fois (formule d'Epley).</p>
    </div>
  )
}

function Badges() {
  const [s] = useStore()
  const list = badges(s)
  const got = list.filter((b) => b.got).length
  return (
    <>
      <div className="card neon" style={{ '--d': '2s', textAlign: 'center' }}>
        <div className="num" style={{ fontSize: 40, fontWeight: 700 }}><span className="o">{got}</span><span className="mut" style={{ fontSize: 22 }}> / {list.length}</span></div>
        <div className="mut" style={{ fontSize: 13 }}>succès débloqués</div>
      </div>
      <div className="grid2" style={{ gridTemplateColumns: '1fr 1fr 1fr' }}>
        {list.map((b) => (
          <div key={b.id} className={`badge glass ${b.got ? 'got' : ''}`}>
            <BadgeIcon n={b.icon} on={b.got} />
            <div style={{ fontWeight: 600, fontSize: 12.5, marginTop: 8, color: b.got ? '#fff' : 'rgba(255,255,255,.55)' }}>{b.name}</div>
            <div className="mut" style={{ fontSize: 10.5 }}>{b.desc}</div>
            {!b.got && <div className="mini-bar"><i style={{ width: `${b.p * 100}%` }} /></div>}
          </div>
        ))}
      </div>
    </>
  )
}

function Tile({ v, l }) {
  return (
    <div className="card" style={{ marginBottom: 0, padding: 14 }}>
      <div className="num" style={{ fontSize: 24, fontWeight: 700 }}>{v}</div>
      <div className="mut" style={{ fontSize: 12 }}>{l}</div>
    </div>
  )
}
