import { useState } from 'react'
import { useStore, resetAll } from '../store'
import { Icon, toast } from './ui'

function Field({ label, value, onChange, unit, step = 1 }) {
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

export default function Profile() {
  const [s, set] = useStore()
  const [name, setName] = useState(s.profile.name)
  const g = s.goals
  const setGoal = (k, v) => set((st) => ({ ...st, goals: { ...st.goals, [k]: v } }))
  const total = Object.keys(s.done).length
  const notif = typeof Notification !== 'undefined' ? Notification.permission : 'indispo'

  return (
    <div className="screen">
      <div className="top"><div><div className="sub">Réglages</div><h1>Profil</h1></div><div className="logo"><Icon n="user" s={20} /></div></div>

      <div className="card neon" style={{ '--d': '5s' }}>
        <div className="row">
          <div className="logo" style={{ width: 58, height: 58, fontSize: 22, borderRadius: 18 }}>{name.slice(0, 1).toUpperCase()}</div>
          <div style={{ flex: 1 }}>
            <input value={name} onChange={(e) => setName(e.target.value)} onBlur={() => set((st) => ({ ...st, profile: { ...st.profile, name } }))} style={{ fontWeight: 600, fontSize: 17 }} />
            <div className="mut" style={{ fontSize: 12, marginTop: 6 }}>{total} séances au total</div>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="label" style={{ marginBottom: 12 }}>Objectifs</div>
        <Field label="Pas par jour" value={g.steps} unit="pas" step={500} onChange={(v) => setGoal('steps', v)} />
        <Field label="Calories actives" value={g.kcal} unit="kcal" step={50} onChange={(v) => setGoal('kcal', v)} />
        <Field label="Minutes actives" value={g.minutes} unit="min" step={5} onChange={(v) => setGoal('minutes', v)} />
        <Field label="Séances / semaine" value={g.sessionsPerWeek} unit="" onChange={(v) => setGoal('sessionsPerWeek', v)} />
        <Field label="Poids" value={s.profile.weight} unit="kg" step={0.5} onChange={(v) => set((st) => ({ ...st, profile: { ...st.profile, weight: v } }))} />
      </div>

      <div className="card">
        <div className="label" style={{ marginBottom: 8 }}>Autorisations</div>
        <div className="list-item"><div className="ico"><Icon n="bell" s={19} /></div><div style={{ flex: 1 }}>Notifications</div>
          {notif === 'granted' ? <span className="chip on">OK</span> : <button className="btn sm" onClick={() => Notification.requestPermission?.().then(() => toast('Mis à jour'))}>Activer</button>}
        </div>
        <div className="list-item"><div className="ico"><Icon n="pin" s={19} /></div><div style={{ flex: 1 }}>Localisation</div><span className="mut" style={{ fontSize: 12 }}>Demandée dans « Salle »</span></div>
        <div className="list-item"><div className="ico"><Icon n="walk" s={19} /></div><div style={{ flex: 1 }}>Mouvement (pas)</div><span className="mut" style={{ fontSize: 12 }}>Demandé sur l'accueil</span></div>
      </div>

      <div className="card">
        <div className="label" style={{ marginBottom: 10 }}>Données</div>
        {s.demo && <p className="mut" style={{ fontSize: 13, marginTop: 0 }}>Tu vois des données de démo pour tester l'appli.</p>}
        <div className="grid2">
          <button className="btn ghost sm" onClick={() => { resetAll(false); toast('Tout est remis à zéro') }}>Repartir de zéro</button>
          <button className="btn ghost sm" onClick={() => { resetAll(true); toast('Démo rechargée') }}>Recharger la démo</button>
        </div>
      </div>
      <p className="mut" style={{ textAlign: 'center', fontSize: 12 }}>Ignite · v0.1</p>
    </div>
  )
}
