import { useStore, dkey, addDays, streak, countDone, pad } from '../store'
import { StepRing, MONTHS } from './ui'

export function MonthWidget({ s, compact }) {
  const now = new Date(), y = now.getFullYear(), m = now.getMonth()
  const first = new Date(y, m, 1), offset = (first.getDay() + 6) % 7
  const days = new Date(y, m + 1, 0).getDate()
  const n = countDone(s, `${y}-${pad(m + 1)}-01`, `${y}-${pad(m + 1)}-${pad(days)}`)
  return (
    <>
      <div className="row between" style={{ marginBottom: 8 }}>
        <span className="wt">{MONTHS[m]}</span>
        <span className="num" style={{ fontWeight: 700, fontSize: compact ? 15 : 18 }}>{n}<span className="mut" style={{ fontSize: 11 }}> séances</span></span>
      </div>
      <div className="mgrid">
        {[...Array(offset)].map((_, i) => <i key={'b' + i} className="blank" />)}
        {[...Array(days)].map((_, i) => {
          const k = `${y}-${pad(m + 1)}-${pad(i + 1)}`
          const c = s.done[k] ? 'on' : s.plan[k]?.type === 'rest' ? 'rs' : ''
          return <i key={k} className={`${c} ${k === dkey() ? 'td' : ''}`}>{compact ? '' : i + 1}</i>
        })}
      </div>
    </>
  )
}

export function YearWidget({ s }) {
  const today = new Date()
  const start = addDays(today, -7 * 52 - ((today.getDay() + 6) % 7))
  const cells = [...Array(53 * 7)].map((_, i) => addDays(start, i))
  const year = today.getFullYear()
  const total = countDone(s, `${year}-01-01`, `${year}-12-31`)
  return (
    <>
      <div className="row between" style={{ marginBottom: 10 }}>
        <span className="wt">12 derniers mois</span>
        <span className="num" style={{ fontWeight: 700, fontSize: 18 }}>{total}<span className="mut" style={{ fontSize: 11 }}> séances en {year}</span></span>
      </div>
      <div className="heat">
        {cells.map((d) => {
          const k = dkey(d)
          if (d > today) return <i key={k} style={{ opacity: 0 }} />
          return <i key={k} className={s.done[k] ? 'on' : s.plan[k]?.type === 'rest' ? 'rs' : ''} />
        })}
      </div>
    </>
  )
}

export function RingsWidget({ s }) {
  const today = new Date(), monday = addDays(today, -((today.getDay() + 6) % 7))
  const n = countDone(s, dkey(monday), dkey(addDays(monday, 6))), goal = s.goals.sessionsPerWeek || 4
  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', justifyContent: 'space-between', alignItems: 'center' }}>
      <StepRing ratio={n / goal} size={100} stroke={11}><span className="num" style={{ fontSize: 20, fontWeight: 700 }}>{n}<span className="mut" style={{ fontSize: 12 }}>/{goal}</span></span></StepRing>
      <div className="mut" style={{ fontSize: 11 }}>séances cette semaine</div>
    </div>
  )
}

export function StreakWidget({ s }) {
  const st = streak(s)
  const today = new Date(), monday = addDays(today, -((today.getDay() + 6) % 7))
  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', justifyContent: 'space-between' }}>
      <span className="wt">Série</span>
      <div>
        <div className="num" style={{ fontSize: 46, fontWeight: 700, lineHeight: 1, color: 'var(--o2)', textShadow: '0 0 20px rgba(255,94,0,.6)' }}>{st}</div>
        <div className="mut" style={{ fontSize: 11 }}>jours d'affilée 🔥</div>
      </div>
      <div className="row" style={{ gap: 4 }}>
        {[...Array(7)].map((_, i) => {
          const k = dkey(addDays(monday, i))
          return <i key={i} style={{ flex: 1, height: 6, borderRadius: 3, background: s.done[k] ? 'var(--o1)' : s.plan[k]?.type === 'rest' ? '#2a2e55' : '#222', boxShadow: s.done[k] ? '0 0 6px var(--o1)' : 'none' }} />
        })}
      </div>
    </div>
  )
}

export default function Widgets({ embedded }) {
  const [s] = useStore()
  return (
    <div className={embedded ? '' : 'screen'}>
      {!embedded && <div className="top"><div><div className="sub">Écran d'accueil</div><h1>Widgets</h1></div></div>}
      <p className="mut" style={{ fontSize: 13, marginTop: embedded ? 0 : -6, marginBottom: 16 }}>
        Aperçu des widgets tels qu'ils apparaîtront sur ton écran d'accueil.
      </p>

      <div className="label" style={{ marginBottom: 10 }}>Petits</div>
      <div className="wgrid" style={{ marginBottom: 18 }}>
        <div className="widget"><RingsWidget s={s} /></div>
        <div className="widget"><StreakWidget s={s} /></div>
      </div>

      <div className="label" style={{ marginBottom: 10 }}>Moyen · le mois</div>
      <div className="wgrid" style={{ marginBottom: 18 }}>
        <div className="widget wide" style={{ display: 'flex', gap: 14 }}>
          <div style={{ flex: 1.3 }}><MonthWidget s={s} compact /></div>
          <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><RingsWidget s={s} /></div>
        </div>
      </div>

      <div className="label" style={{ marginBottom: 10 }}>Grand · mois détaillé</div>
      <div className="wgrid" style={{ marginBottom: 18 }}>
        <div className="widget large"><MonthWidget s={s} /></div>
      </div>

      <div className="label" style={{ marginBottom: 10 }}>Grand · l'année</div>
      <div className="wgrid" style={{ marginBottom: 18 }}>
        <div className="widget large"><YearWidget s={s} /></div>
      </div>

      <div className="card" style={{ fontSize: 13 }}>
        <div className="label" style={{ marginBottom: 6 }}>Ajouter à l'écran d'accueil</div>
        <span className="mut">Les vrais widgets iPhone et Android arrivent avec la version native (phase 2, Capacitor). Ils reprendront exactement ces designs et se mettront à jour tout seuls.</span>
      </div>
    </div>
  )
}
