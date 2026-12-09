import { useState } from 'react'
import { useStore, activity, dkey, addDays, streak, countDone, GOALS } from '../store'
import { startPedometer } from '../sensors'
import { StepRing, LAP_COLORS, Icon, fmt, toast } from './ui'

export default function Home({ go }) {
  const [s, set] = useStore()
  const [ped, setPed] = useState(false)
  const a = activity(s)
  const g = s.goals
  const today = new Date()
  const k = dkey()
  const plan = s.plan[k]
  const done = s.done[k]
  const water = s.water[k] || 0

  const monday = addDays(today, -((today.getDay() + 6) % 7))
  const week = [...Array(7)].map((_, i) => { const d = addDays(monday, i); return { k: dkey(d), steps: s.steps[dkey(d)] || 0 } })
  const max = Math.max(g.steps, ...week.map((w) => w.steps))
  const weekDone = countDone(s, week[0].k, week[6].k)
  const hour = today.getHours()
  const hello = hour < 6 ? 'Bonne nuit' : hour < 18 ? 'Salut' : 'Bonsoir'

  const enablePed = async () => {
    const ok = await startPedometer()
    setPed(ok)
    toast(ok ? 'Podomètre activé 👟' : 'Capteur de mouvement indisponible')
  }
  const drink = (l) => {
    set((st) => ({ ...st, water: { ...st.water, [k]: Math.max(0, Math.round(((st.water[k] || 0) + l) * 100) / 100) } }))
    if (l > 0) toast(`+${l * 1000} ml 💧`)
  }

  return (
    <div className="screen">
      <div className="row" style={{ gap: 10, marginBottom: 6 }}>
        <button className="gbtn glass logo" style={{ borderRadius: '50%' }} onClick={() => go('profile')}>{(s.profile.name || 'G').slice(0, 1).toUpperCase()}</button>
        <button className="search glass" onClick={() => go('train', 'library')}><Icon n="search" s={19} /> Rechercher un exo</button>
        <button className="gbtn glass" onClick={() => go('progress', 'stats')}><Icon n="chart" s={20} /></button>
        <button className="gbtn glass" onClick={() => go('progress', 'widgets')}><Icon n="grid" s={20} /></button>
      </div>

      <div className="hero">
        <div className="k" style={{ marginBottom: 12 }}>{hello} {s.profile.name} · aujourd'hui</div>
        <div style={{ display: 'grid', placeItems: 'center' }}>
          <StepRing ratio={a.steps / g.steps} size={236} stroke={20}>
            <div>
              <div className="num" style={{ fontSize: 46, fontWeight: 700, lineHeight: 1, letterSpacing: '-.03em' }}>{fmt(a.steps)}</div>
              <div className="mut" style={{ fontSize: 13, marginTop: 4 }}>sur {fmt(g.steps)} pas</div>
              <div className="num" style={{ fontSize: 15, fontWeight: 700, marginTop: 6, color: LAP_COLORS[Math.min(Math.floor(a.steps / g.steps), 3)][1] }}>{Math.round((a.steps / g.steps) * 100)} %</div>
            </div>
          </StepRing>
        </div>
        <div className="row" style={{ justifyContent: 'center', gap: 18, marginTop: 14, fontSize: 14 }}>
          <span><b>{a.km}</b> <span className="mut">km</span></span>
          <span><b>{a.kcal}</b> <span className="mut">kcal</span></span>
          <span><b>{a.minutes}</b> <span className="mut">min actives</span></span>
          <span>🔥 <b className="o">{streak(s)} j</b></span>
        </div>
        <button className={`pill-btn glass ${ped ? 'o' : ''}`} onClick={enablePed}>{ped ? '● Podomètre actif' : 'Activer le podomètre'}</button>
      </div>

      <div className="qa">
        {[['dumb', 'Séance', () => go('train')], ['cal', 'Planning', () => go('calendar')], ['pin', 'Ma salle', () => go('profile', 'gym')], ['drop', '+250 ml', () => drink(0.25)]].map(([ic, l, fn]) => (
          <button key={l} onClick={fn}><span className="c glass"><Icon n={ic} s={24} /></span>{l}</button>
        ))}
      </div>

      <div className={`card ${done ? '' : 'neon'}`} style={{ '--d': '4s' }}>
        <div className="label">Séance du jour</div>
        <h3 style={{ fontSize: 22, marginTop: 6 }}>
          {done ? `✅ ${done.label} fait${done.time ? ' à ' + done.time : ''}` : plan?.type === 'rest' ? '🌙 Jour de repos' : plan?.label ? `${plan.label} prévu` : 'Rien de prévu'}
        </h3>
        <div className="mut" style={{ fontSize: 13, marginTop: 4 }}>
          {done ? (done.source === 'gps' ? 'Détectée à la salle' : 'Ajoutée manuellement') : plan?.type === 'rest' ? 'Récupère, tes muscles grandissent au repos' : s.gym ? `Détection auto à ${s.gym.name}` : 'Ajoute ta salle pour la détection auto'}
        </div>
        {plan?.type !== 'rest' && (
          <button className="btn white block" style={{ marginTop: 16, borderRadius: 99 }} onClick={() => go(done ? 'calendar' : 'train')}>{done ? 'Voir dans le planning' : 'Démarrer la séance'}</button>
        )}
      </div>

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

      <button className="card" style={{ width: '100%', textAlign: 'left' }} onClick={() => go('progress', 'stats')}>
        <div className="row between">
          <span className="label">Cette semaine</span>
          <span className="mut" style={{ fontSize: 13 }}>{weekDone}/{g.sessionsPerWeek} séances</span>
        </div>
        <div className="bars">
          {week.map((w, i) => (
            <div key={i}>
              <i className={`${w.steps >= g.steps ? 'hit' : ''} ${w.k === k ? 'cur' : ''}`} style={{ height: `${(w.steps / max) * 100}%` }} />
              <span style={w.k === k ? { color: 'var(--o2)' } : null}>{'LMMJVSD'[i]}</span>
            </div>
          ))}
        </div>
      </button>
    </div>
  )
}
