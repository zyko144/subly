import { useStore, dkey, addDays, streak, countDone, GOALS } from '../store'
import { StepRing, Icon, fmt, toast } from './ui'

// Liens vers les applis d'Apple (on ne peut pas lire leurs données depuis le web, mais on peut les ouvrir)
const openApple = (url) => { location.href = url }

export default function Home({ go }) {
  const [s, set] = useStore()
  const g = s.goals
  const today = new Date()
  const k = dkey()
  const plan = s.plan[k]
  const done = s.done[k]
  const water = s.water[k] || 0

  const monday = addDays(today, -((today.getDay() + 6) % 7))
  const week = [...Array(7)].map((_, i) => { const d = addDays(monday, i), dk = dkey(d); return { k: dk, done: s.done[dk], plan: s.plan[dk] } })
  const weekDone = countDone(s, week[0].k, week[6].k)
  const goal = g.sessionsPerWeek || 4
  const monthDone = countDone(s, dkey(new Date(today.getFullYear(), today.getMonth(), 1)), k)
  const hour = today.getHours()
  const hello = hour < 6 ? 'Bonne nuit' : hour < 18 ? 'Salut' : 'Bonsoir'

  const drink = (l) => {
    set((st) => ({ ...st, water: { ...st.water, [k]: Math.max(0, Math.round(((st.water[k] || 0) + l) * 100) / 100) } }))
    if (l > 0) toast(`+${l * 1000} ml 💧`)
  }

  return (
    <div className="screen">
      <div className="row" style={{ gap: 10, marginBottom: 6 }}>
        <button className="gbtn glass logo" style={{ borderRadius: '50%' }} onClick={() => go('profile')}>{(s.profile.name || 'G').slice(0, 1).toUpperCase()}</button>
        <button className="search glass" onClick={() => go('train')}><Icon n="check" s={19} /> Valider ma séance</button>
        <button className="gbtn glass" onClick={() => go('progress', 'stats')}><Icon n="chart" s={20} /></button>
        <button className="gbtn glass" onClick={() => go('progress', 'widgets')}><Icon n="grid" s={20} /></button>
      </div>

      <div className="hero">
        <div className="k" style={{ marginBottom: 12 }}>{hello} {s.profile.name} · cette semaine</div>
        <div style={{ display: 'grid', placeItems: 'center' }}>
          <StepRing ratio={weekDone / goal} size={236} stroke={20}>
            <div>
              <div className="num" style={{ fontSize: 56, fontWeight: 700, lineHeight: 1, letterSpacing: '-.03em' }}>{weekDone}<span className="mut" style={{ fontSize: 26 }}>/{goal}</span></div>
              <div className="mut" style={{ fontSize: 13, marginTop: 6 }}>séances</div>
            </div>
          </StepRing>
        </div>
        <div className="row" style={{ justifyContent: 'center', gap: 22, marginTop: 14, fontSize: 14 }}>
          <span>🔥 <b>{streak(s)} j</b> <span className="mut">de série</span></span>
          <span><b>{monthDone}</b> <span className="mut">ce mois</span></span>
        </div>
        <div className="row" style={{ justifyContent: 'center', gap: 8 }}>
          <button className="pill-btn glass" onClick={() => openApple('activitytoday://')}><Icon n="walk" s={16} /> Mes pas dans Forme</button>
          <button className="pill-btn glass" onClick={() => openApple('x-apple-health://')}>Santé</button>
        </div>
      </div>

      <div className="qa">
        {[['dumb', 'Séance', () => go('train')], ['cal', 'Planning', () => go('calendar')], ['pin', 'Ma salle', () => go('profile', 'gym')], ['drop', '+250 ml', () => drink(0.25)]].map(([ic, l, fn]) => (
          <button key={l} onClick={fn}><span className="c glass"><Icon n={ic} s={24} /></span>{l}</button>
        ))}
      </div>

      <div className={`card ${done ? '' : 'neon'}`} style={{ '--d': '4s' }}>
        <div className="label">Séance du jour</div>
        <h3 style={{ fontSize: 22, marginTop: 6 }}>
          {done ? `✅ ${done.label}` : plan?.type === 'rest' ? '🌙 Jour de repos' : plan?.label ? plan.label : 'Rien de prévu'}
        </h3>
        <div className="mut" style={{ fontSize: 13, marginTop: 4 }}>
          {done ? `Validée${done.time ? ' à ' + done.time : ''}` : plan?.type === 'rest' ? 'Récupère, tes muscles grandissent au repos' : s.gym ? `Détection auto à ${s.gym.name}` : 'Prévue dans ton programme'}
        </div>
        {!done && plan?.type !== 'rest' && (
          <button className="btn white block" style={{ marginTop: 16, borderRadius: 99 }} onClick={() => go('train')}>Valider ma séance</button>
        )}
      </div>

      <button className="card" style={{ width: '100%', textAlign: 'left' }} onClick={() => go('calendar')}>
        <div className="row between" style={{ marginBottom: 12 }}>
          <span className="label">Ta semaine</span>
          <span className="mut" style={{ fontSize: 13 }}>{weekDone}/{goal}</span>
        </div>
        <div className="row" style={{ justifyContent: 'space-between' }}>
          {week.map((w, i) => {
            const isToday = w.k === k
            const st = w.done ? 'done' : w.plan?.type === 'rest' ? 'rest' : w.plan?.type === 'workout' ? (w.k < k ? 'missed' : 'plan') : ''
            return (
              <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
                <span className={`wd ${st} ${isToday ? 'td' : ''}`}>{w.done ? <Icon n="check" s={14} w={2.6} /> : st === 'rest' ? <Icon n="moon" s={13} /> : ''}</span>
                <span className="mut" style={{ fontSize: 11, color: isToday ? '#fff' : undefined }}>{'LMMJVSD'[i]}</span>
              </div>
            )
          })}
        </div>
      </button>

      <div className="grid2" style={{ marginBottom: 14 }}>
        <div className="card" style={{ marginBottom: 0 }}>
          <div className="label"><Icon n="drop" s={13} /> Eau</div>
          <div className="num" style={{ fontSize: 26, fontWeight: 700, marginTop: 6 }}>{water}<small className="mut" style={{ fontSize: 13 }}> / {g.water} L</small></div>
          <div className="water-bar"><i style={{ width: `${Math.min(1, water / g.water) * 100}%` }} /></div>
          <div className="row" style={{ gap: 6 }}>
            <button className="btn ghost sm" style={{ flex: 1 }} onClick={() => drink(-0.25)}>−</button>
            <button className="btn ghost sm" style={{ flex: 1 }} onClick={() => drink(0.25)}>+</button>
          </div>
        </div>
        <div className="card" style={{ marginBottom: 0 }}>
          <div className="label">Nutrition</div>
          <div className="num o" style={{ fontSize: 26, fontWeight: 700, marginTop: 6 }}>{fmt(g.kcalFood)}</div>
          <div className="mut" style={{ fontSize: 12 }}>kcal / jour</div>
          <div style={{ fontSize: 13, marginTop: 8 }}><b>{g.protein} g</b> <span className="mut">de protéines</span></div>
          <div className="mut" style={{ fontSize: 11, marginTop: 4 }}>{GOALS[s.profile.goal]?.emoji} {GOALS[s.profile.goal]?.label}</div>
        </div>
      </div>
    </div>
  )
}
