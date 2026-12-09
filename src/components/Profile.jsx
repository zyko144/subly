import { useState } from 'react'
import { useStore, resetAll, calcPlan, applyProfile, setState, GOALS, LEVELS, SESSION_CHOICES, sessionsOf } from '../store'
import { Icon, Seg, Header, toast, fmt } from './ui'
import Gym from './Gym'
import Health from './Health'

function Num({ label, value, onChange, unit, step = 1 }) {
  return (
    <div className="row between" style={{ marginBottom: 10 }}>
      <span style={{ fontWeight: 500 }}>{label}</span>
      <div className="row" style={{ gap: 6, width: 150 }}>
        <input type="number" step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} style={{ padding: 9, textAlign: 'right' }} />
        <span className="mut" style={{ fontSize: 12, width: 34 }}>{unit}</span>
      </div>
    </div>
  )
}

export default function Profile({ onArrive, initial = 'info' }) {
  const [s, set] = useStore()
  const [tab, setTab] = useState(initial)
  const [p, setP] = useState({ ...s.profile, sessions: sessionsOf(s) })
  const [custom, setCustom] = useState('')
  const toggleS = (t) => setP((x) => ({ ...x, sessions: x.sessions.includes(t) ? x.sessions.filter((y) => y !== t) : [...x.sessions, t] }))
  const up = (patch) => setP((x) => ({ ...x, ...patch }))
  const plan = calcPlan(p)
  const g = s.goals
  const setGoal = (k, v) => set((st) => ({ ...st, goals: { ...st.goals, [k]: v } }))
  const notif = typeof Notification !== 'undefined' ? Notification.permission : 'indispo'
  const changed = JSON.stringify(p) !== JSON.stringify({ ...s.profile, sessions: sessionsOf(s) })

  return (
    <div className="screen">
      <Header sub="Ton compte" title="Profil" right={<div className="logo" style={{ borderRadius: '50%' }}>{(s.profile.name || 'G').slice(0, 1).toUpperCase()}</div>} />
      <Seg v={tab} set={setTab} tabs={[['info', 'Mes infos'], ['health', 'Pas'], ['gym', 'Ma salle'], ['settings', 'Réglages']]} />

      {tab === 'info' && (
        <>
          <div className="card">
            <div className="label" style={{ marginBottom: 12 }}>Moi</div>
            <input value={p.name} onChange={(e) => up({ name: e.target.value })} placeholder="Prénom" style={{ marginBottom: 12, fontWeight: 600 }} />
            <div className="chips" style={{ marginBottom: 14 }}>
              <button className={`chip ${p.sex === 'm' ? 'on' : ''}`} onClick={() => up({ sex: 'm' })}>Homme</button>
              <button className={`chip ${p.sex === 'f' ? 'on' : ''}`} onClick={() => up({ sex: 'f' })}>Femme</button>
            </div>
            <Num label="Âge" value={p.age} unit="ans" onChange={(age) => up({ age })} />
            <Num label="Taille" value={p.height} unit="cm" onChange={(height) => up({ height })} />
            <Num label="Poids" value={p.weight} unit="kg" step={0.5} onChange={(weight) => up({ weight })} />
            <Num label="Poids objectif" value={p.targetWeight} unit="kg" step={0.5} onChange={(targetWeight) => up({ targetWeight })} />
          </div>
          <div className="card">
            <div className="label" style={{ marginBottom: 10 }}>Objectif</div>
            <div className="chips" style={{ marginBottom: 14 }}>{Object.entries(GOALS).map(([k, v]) => <button key={k} className={`chip ${p.goal === k ? 'on' : ''}`} onClick={() => up({ goal: k })}>{v.emoji} {v.label}</button>)}</div>
            <div className="label" style={{ marginBottom: 10 }}>Niveau</div>
            <div className="chips" style={{ marginBottom: 14 }}>{Object.entries(LEVELS).map(([k, v]) => <button key={k} className={`chip ${p.level === k ? 'on' : ''}`} onClick={() => up({ level: k })}>{v}</button>)}</div>
            <div className="label" style={{ marginBottom: 10 }}>Salle par semaine · durée</div>
            <div className="chips" style={{ marginBottom: 8 }}>{[1, 2, 3, 4, 5, 6].map((n) => <button key={n} className={`chip ${p.freq === n ? 'on' : ''}`} onClick={() => up({ freq: n, days: [[3], [2, 5], [1, 3, 5], [1, 2, 4, 5], [1, 2, 3, 4, 5], [1, 2, 3, 4, 5, 6]][n - 1] })}>{n}×</button>)}</div>
            <div className="chips">{[30, 45, 60, 75, 90].map((n) => <button key={n} className={`chip ${p.duration === n ? 'on' : ''}`} onClick={() => up({ duration: n })}>{n} min</button>)}</div>
          </div>
          <div className="card">
            <div className="label" style={{ marginBottom: 10 }}>Mes séances (dans l'ordre)</div>
            <div className="chips">
              {[...new Set([...SESSION_CHOICES, ...p.sessions])].map((t) => {
                const i = p.sessions.indexOf(t)
                return <button key={t} className={`chip ${i >= 0 ? 'on' : ''}`} onClick={() => toggleS(t)}>{i >= 0 ? `${i + 1}. ` : ''}{t}</button>
              })}
            </div>
            <div className="row" style={{ marginTop: 12 }}>
              <input placeholder="Ajouter une séance" value={custom} onChange={(e) => setCustom(e.target.value)} />
              <button className="btn ghost sm" style={{ height: 46 }} onClick={() => { const t = custom.trim(); if (t && !p.sessions.includes(t)) up({ sessions: [...p.sessions, t] }); setCustom('') }}><Icon n="plus" s={18} /></button>
            </div>
          </div>
          <div className="card neon" style={{ '--d': '3s' }}>
            <div className="label">Tes besoins par jour</div>
            <div className="num o" style={{ fontSize: 32, fontWeight: 700, marginTop: 4 }}>{fmt(plan.kcal)} kcal</div>
            <div className="macro">
              <div><b>{plan.protein} g</b><div className="mut" style={{ fontSize: 11 }}>Protéines</div></div>
              <div><b>{plan.carbs} g</b><div className="mut" style={{ fontSize: 11 }}>Glucides</div></div>
              <div><b>{plan.fat} g</b><div className="mut" style={{ fontSize: 11 }}>Lipides</div></div>
            </div>
            <div className="mut" style={{ fontSize: 12, marginTop: 10 }}>IMC {plan.bmi} · eau {plan.water} L · {fmt(plan.steps)} pas</div>
            <button className="btn block" style={{ marginTop: 14 }} disabled={!changed || !p.sessions.length} onClick={() => { applyProfile(p); toast('Plan et programme mis à jour') }}>
              {changed ? 'Enregistrer et recalculer mon plan' : 'À jour'}
            </button>
          </div>
        </>
      )}

      {tab === 'health' && <Health />}
      {tab === 'gym' && <Gym embedded onArrive={onArrive} />}

      {tab === 'settings' && (
        <>
          <div className="card">
            <div className="label" style={{ marginBottom: 12 }}>Objectifs du jour</div>
            <Num label="Pas" value={g.steps} unit="pas" step={500} onChange={(v) => setGoal('steps', v)} />
            <Num label="Calories actives" value={g.kcal} unit="kcal" step={50} onChange={(v) => setGoal('kcal', v)} />
            <Num label="Minutes actives" value={g.minutes} unit="min" step={5} onChange={(v) => setGoal('minutes', v)} />
            <Num label="Eau" value={g.water} unit="L" step={0.25} onChange={(v) => setGoal('water', v)} />
          </div>
          <div className="card">
            <div className="label" style={{ marginBottom: 8 }}>Autorisations</div>
            <div className="list-item"><div className="ico"><Icon n="bell" s={19} /></div><div style={{ flex: 1 }}>Notifications</div>
              {notif === 'granted' ? <span className="chip on">OK</span> : <button className="btn sm" onClick={() => Notification.requestPermission?.().then(() => toast('Mis à jour'))}>Activer</button>}
            </div>
            <div className="list-item"><div className="ico"><Icon n="pin" s={19} /></div><div style={{ flex: 1 }}>Localisation</div><span className="mut" style={{ fontSize: 12 }}>Dans « Ma salle »</span></div>
            <div className="list-item"><div className="ico"><Icon n="walk" s={19} /></div><div style={{ flex: 1 }}>Mouvement (pas)</div><span className="mut" style={{ fontSize: 12 }}>{s.sync.connected ? 'Via Santé' : "Sur l'accueil"}</span></div>
          </div>
          <div className="card">
            <div className="label" style={{ marginBottom: 10 }}>Données</div>
            {s.demo && <p className="mut" style={{ fontSize: 13, marginTop: 0 }}>Tu vois des données de démo pour tester l'appli.</p>}
            <div style={{ display: 'grid', gap: 10 }}>
              <button className="btn ghost" onClick={() => setState((st) => ({ ...st, onboarded: false }))}>Refaire le tutoriel</button>
              <div className="grid2">
                <button className="btn ghost sm" onClick={() => { resetAll(false); toast('Tout est remis à zéro') }}>Repartir de zéro</button>
                <button className="btn ghost sm" onClick={() => { resetAll(true); toast('Démo rechargée') }}>Recharger la démo</button>
              </div>
            </div>
          </div>
          <p className="mut" style={{ textAlign: 'center', fontSize: 12 }}>Grind · v0.3</p>
        </>
      )}
    </div>
  )
}
