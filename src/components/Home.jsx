import { useStore, dkey, addDays, streak, countDone, sessionsOf } from '../store'
import { StepRing, Icon, toast } from './ui'

const nowTime = () => new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })

export default function Home({ go }) {
  const [s, set] = useStore()
  const today = new Date()
  const k = dkey()
  const plan = s.plan[k]
  const done = s.done[k]
  const planned = plan?.type === 'workout' ? plan.label : null
  const goal = s.goals.sessionsPerWeek || 4

  const monday = addDays(today, -((today.getDay() + 6) % 7))
  const week = [...Array(7)].map((_, i) => { const dk = dkey(addDays(monday, i)); return { k: dk, done: s.done[dk], plan: s.plan[dk] } })
  const weekDone = countDone(s, week[0].k, week[6].k)
  const hour = today.getHours()
  const hello = hour < 6 ? 'Bonne nuit' : hour < 18 ? 'Salut' : 'Bonsoir'

  const validate = (label) => {
    set((st) => ({ ...st, done: { ...st.done, [k]: { label, note: '', time: nowTime(), source: 'manuel' } } }))
    toast(`${label} validée 🔥`)
  }
  const cancel = () => set((st) => { const d = { ...st.done }; delete d[k]; return { ...st, done: d } })

  return (
    <div className="screen">
      <div className="row between" style={{ marginBottom: 4 }}>
        <div className="brand" style={{ fontSize: 15 }}>GRIND</div>
        <button className="gbtn glass logo" style={{ borderRadius: '50%' }} onClick={() => go('profile')}>{(s.profile.name || 'G').slice(0, 1).toUpperCase()}</button>
      </div>

      <div className="hero">
        <div className="k" style={{ marginBottom: 12 }}>{hello} {s.profile.name}</div>
        <div style={{ display: 'grid', placeItems: 'center' }}>
          <StepRing ratio={weekDone / goal} size={230} stroke={20}>
            <div>
              <div className="num" style={{ fontSize: 56, fontWeight: 700, lineHeight: 1, letterSpacing: '-.03em' }}>{weekDone}<span className="mut" style={{ fontSize: 26 }}>/{goal}</span></div>
              <div className="mut" style={{ fontSize: 13, marginTop: 6 }}>séances cette semaine</div>
            </div>
          </StepRing>
        </div>
        <div style={{ marginTop: 12, fontSize: 14 }}>🔥 <b>{streak(s)} jours</b> <span className="mut">de série</span></div>
      </div>

      <div className={`card ${done ? '' : 'neon'}`} style={{ '--d': '3s', marginTop: 10 }}>
        <div className="label">Aujourd'hui</div>
        {done ? (
          <>
            <h2 style={{ fontSize: 24, marginTop: 6 }}>✅ {done.label}</h2>
            <div className="row between" style={{ marginTop: 4 }}>
              <span className="mut" style={{ fontSize: 13 }}>Validée{done.time ? ` à ${done.time}` : ''}</span>
              <button className="mut" style={{ fontSize: 13, textDecoration: 'underline' }} onClick={cancel}>Annuler</button>
            </div>
          </>
        ) : (
          <>
            <h2 style={{ fontSize: 24, marginTop: 6 }}>{planned || (plan?.type === 'rest' ? 'Repos 🌙' : 'Rien de prévu')}</h2>
            {planned && <button className="btn white block" style={{ marginTop: 14, borderRadius: 99 }} onClick={() => validate(planned)}><Icon n="check" s={18} /> J'y suis allé</button>}
            <div className="label" style={{ margin: '16px 0 8px' }}>{planned ? 'Ou une autre séance' : 'T\'y es allé quand même ?'}</div>
            <div className="chips">
              {sessionsOf(s).filter((t) => t !== planned).map((t) => <button key={t} className="chip" onClick={() => validate(t)}>{t}</button>)}
            </div>
          </>
        )}
      </div>

      <button className="card" style={{ width: '100%', textAlign: 'left' }} onClick={() => go('calendar')}>
        <div className="row between" style={{ marginBottom: 12 }}>
          <span className="label">Ta semaine</span>
          <Icon n="chevR" s={16} />
        </div>
        <div className="row" style={{ justifyContent: 'space-between' }}>
          {week.map((w, i) => {
            const st = w.done ? 'done' : w.plan?.type === 'rest' ? 'rest' : w.plan?.type === 'workout' ? (w.k < k ? 'missed' : 'plan') : ''
            return (
              <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
                <span className={`wd ${st} ${w.k === k ? 'td' : ''}`}>{w.done ? <Icon n="check" s={14} w={2.6} /> : st === 'rest' ? <Icon n="moon" s={13} /> : ''}</span>
                <span className="mut" style={{ fontSize: 11 }}>{'LMMJVSD'[i]}</span>
              </div>
            )
          })}
        </div>
      </button>

      <div className="row" style={{ justifyContent: 'center', gap: 8 }}>
        <button className="pill-btn glass" onClick={() => { location.href = 'activitytoday://' }}><Icon n="walk" s={16} /> Mes pas dans Forme</button>
        <button className="pill-btn glass" onClick={() => { location.href = 'x-apple-health://' }}>Santé</button>
      </div>
    </div>
  )
}
