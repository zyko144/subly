import { useState } from 'react'
import { useStore, dkey, addDays, streak, countDone, sessionsOf } from '../store'
import { StepRing, Icon, Sheet, toast } from './ui'

const nowTime = () => new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })

export default function Home({ go }) {
  const [s, set] = useStore()
  const [other, setOther] = useState(false)
  const today = new Date()
  const k = dkey()
  const plan = s.plan[k]
  const done = s.done[k]
  const planned = plan?.type === 'workout' ? plan.label : null
  const goal = s.goals.sessionsPerWeek || 4
  const monday = addDays(today, -((today.getDay() + 6) % 7))
  const weekDone = countDone(s, dkey(monday), dkey(addDays(monday, 6)))
  const st = streak(s)
  const hour = today.getHours()
  const hello = hour < 6 ? 'Bonne nuit' : hour < 18 ? 'Salut' : 'Bonsoir'
  const left = Math.max(0, goal - weekDone)

  const validate = (label) => {
    set((x) => ({ ...x, done: { ...x.done, [k]: { label, note: '', time: nowTime(), source: 'manuel' } } }))
    navigator.vibrate?.(30)
    toast(`${label} validée`)
    setOther(false)
  }
  const cancel = () => set((x) => { const d = { ...x.done }; delete d[k]; return { ...x, done: d } })

  return (
    <div className="screen">
      <div className="row between" style={{ marginBottom: 18 }}>
        <div>
          <div className="mut" style={{ fontSize: 14, textTransform: 'capitalize' }}>{today.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}</div>
          <h1 style={{ fontSize: 30, fontWeight: 700, marginTop: 2 }}>{hello} {s.profile.name}</h1>
        </div>
        <button className="avatar sm" onClick={() => go('profile')} aria-label="Profil">{(s.profile.name || 'G').slice(0, 1).toUpperCase()}</button>
      </div>

      <div className="card" style={{ padding: '22px 18px' }}>
        <div className="row" style={{ gap: 20 }}>
          <StepRing ratio={weekDone / goal} size={132} stroke={14}>
            <div className="num" style={{ fontSize: 34, fontWeight: 700, lineHeight: 1 }}>{weekDone}<span className="mut" style={{ fontSize: 17 }}>/{goal}</span></div>
          </StepRing>
          <div style={{ minWidth: 0 }}>
            <div className="mut" style={{ fontSize: 13 }}>Cette semaine</div>
            <div style={{ fontSize: 20, fontWeight: 700, lineHeight: 1.2, marginTop: 4 }}>{left ? `Encore ${left} séance${left > 1 ? 's' : ''}` : 'Objectif atteint'}</div>
            <div className="row mut" style={{ gap: 6, fontSize: 13, marginTop: 10 }}><Icon n="fire" s={15} /> {st} jour{st > 1 ? 's' : ''} de série</div>
          </div>
        </div>
      </div>

      <div className="sec">Aujourd'hui</div>
      <div className="card">
        {done ? (
          <div className="row" style={{ gap: 14 }}>
            <span className="okdot"><Icon n="check" s={20} w={2.6} /></span>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontWeight: 700, fontSize: 19 }}>{done.label}</div>
              <div className="mut" style={{ fontSize: 13 }}>Validée{done.time ? ` à ${done.time}` : ''}</div>
            </div>
            <button className="mut" style={{ fontSize: 13 }} onClick={cancel}>Annuler</button>
          </div>
        ) : (
          <>
            <div className="mut" style={{ fontSize: 13 }}>{planned ? 'Prévu' : plan?.type === 'rest' ? 'Jour de repos' : 'Rien de prévu'}</div>
            <div style={{ fontWeight: 700, fontSize: 24, marginTop: 2 }}>{planned || 'Repos'}</div>
            <button className="btn white block" style={{ marginTop: 16 }} onClick={() => (planned ? validate(planned) : setOther(true))}>
              {planned ? "J'y suis allé" : "J'y suis allé quand même"}
            </button>
            {planned && <button className="link" onClick={() => setOther(true)}>Une autre séance</button>}
          </>
        )}
      </div>

      <div className="sec">Activité Apple</div>
      <div className="card list">
        <button className="srow" onClick={() => { location.href = 'activitytoday://' }}><span className="sico"><Icon n="walk" s={18} /></span><span className="sl">Mes pas dans Forme</span><Icon n="chevR" s={16} /></button>
        <button className="srow" onClick={() => { location.href = 'x-apple-health://' }}><span className="sico"><Icon n="fire" s={18} /></span><span className="sl">Ouvrir Santé</span><Icon n="chevR" s={16} /></button>
      </div>

      <Sheet open={other} onClose={() => setOther(false)}>
        <h2 style={{ fontSize: 22, marginBottom: 14 }}>Quelle séance ?</h2>
        <div className="card list" style={{ marginBottom: 0 }}>
          {sessionsOf(s).map((t) => (
            <button key={t} className="srow" onClick={() => validate(t)}><span className="sl">{t}</span><Icon n="check" s={16} /></button>
          ))}
        </div>
      </Sheet>
    </div>
  )
}
