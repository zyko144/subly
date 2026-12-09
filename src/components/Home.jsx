import { useState } from 'react'
import { useStore, activity, dkey, addDays, streak, countDone } from '../store'
import { startPedometer } from '../sensors'
import { Rings, RING_COLORS, Icon, fmt, toast } from './ui'

export default function Home({ go }) {
  const [s] = useStore()
  const [ped, setPed] = useState(false)
  const a = activity(s)
  const g = s.goals
  const today = new Date()
  const k = dkey()
  const plan = s.plan[k]
  const done = s.done[k]

  // semaine en cours (lundi → dimanche)
  const monday = addDays(today, -((today.getDay() + 6) % 7))
  const week = [...Array(7)].map((_, i) => { const d = addDays(monday, i); return { d, k: dkey(d), steps: s.steps[dkey(d)] || 0 } })
  const max = Math.max(g.steps, ...week.map((w) => w.steps))
  const weekDone = countDone(s, week[0].k, week[6].k)

  const enablePed = async () => {
    const ok = await startPedometer()
    setPed(ok)
    toast(ok ? 'Podomètre activé 👟' : 'Capteur de mouvement indisponible')
  }

  return (
    <div className="screen">
      <div className="row" style={{ gap: 10, marginBottom: 6 }}>
        <button className="gbtn glass logo" style={{ borderRadius: '50%' }} onClick={() => go('profile')}>{s.profile.name.slice(0, 1).toUpperCase()}</button>
        <button className="search glass" onClick={() => go('workouts')}><Icon n="search" s={19} /> Rechercher un exo</button>
        <button className="gbtn glass" onClick={() => go('widgets')}><Icon n="grid" s={20} /></button>
        <button className="gbtn glass" onClick={() => go('calendar')}><Icon n="cal" s={20} /></button>
      </div>

      <div className="hero">
        <div className="k" style={{ textTransform: 'capitalize' }}>{today.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })} · Pas</div>
        <div className="big num">{fmt(a.steps)}<small>pas</small></div>
        <div className="mut" style={{ fontSize: 14 }}>{a.km} km · {a.kcal} kcal · série de <b className="o">{streak(s)} j</b></div>
        <button className={`pill-btn glass ${ped ? 'o' : ''}`} onClick={enablePed}>{ped ? '● Podomètre actif' : 'Activer le podomètre'}</button>
      </div>

      <div className="qa">
        {[['dumb', 'Séance', 'workouts'], ['cal', 'Planifier', 'calendar'], ['pin', 'Salle', 'gym'], ['grid', 'Widgets', 'widgets']].map(([ic, l, t]) => (
          <button key={l} onClick={() => go(t)}><span className="c glass"><Icon n={ic} s={24} /></span>{l}</button>
        ))}
      </div>

      <div className="card neon" style={{ '--d': '1s' }}>
        <div className="row between" style={{ marginBottom: 12 }}>
          <span className="label">Activité du jour</span>
          <span className="mut" style={{ fontSize: 12 }}>Objectifs</span>
        </div>
        <div className="rings-wrap">
          <Rings values={[
            { v: a.steps / g.steps, ...RING_COLORS[0] },
            { v: a.kcal / g.kcal, ...RING_COLORS[1] },
            { v: a.minutes / g.minutes, ...RING_COLORS[2] },
          ]} />
          <div className="legend">
            <div><span className="dot" style={{ background: '#ff6a00' }} /><small>Pas</small><div className="num">{fmt(a.steps)}<small> / {fmt(g.steps)}</small></div></div>
            <div><span className="dot" style={{ background: '#ffc23a' }} /><small>Calories</small><div className="num">{a.kcal}<small> / {g.kcal} kcal</small></div></div>
            <div style={{ marginBottom: 0 }}><span className="dot" style={{ background: '#ff4d7a' }} /><small>Minutes actives</small><div className="num">{a.minutes}<small> / {g.minutes} min</small></div></div>
          </div>
        </div>
      </div>

      <div className={`card ${done ? '' : 'neon'}`} style={{ '--d': '4s' }}>
        <div className="row between">
          <div>
            <div className="label">Aujourd'hui</div>
            <h3 style={{ fontSize: 20, marginTop: 6 }}>
              {done ? `✅ ${done.label} fait${done.time ? ' à ' + done.time : ''}` : plan?.type === 'rest' ? '🌙 Jour de repos' : plan?.label ? `${plan.label} prévu` : 'Rien de prévu'}
            </h3>
            <div className="mut" style={{ fontSize: 13, marginTop: 4 }}>
              {done ? (done.source === 'gps' ? 'Détecté à la salle' : 'Ajouté manuellement') : s.gym ? `La détection à ${s.gym.name} t'attend` : 'Ajoute ta salle pour la détection auto'}
            </div>
          </div>
        </div>
        <button className="btn white block" style={{ marginTop: 16, borderRadius: 99 }} onClick={() => go(done ? 'calendar' : 'workouts')}>{done ? 'Voir dans le calendrier' : 'Démarrer la séance'}</button>
      </div>

      <div className="card">
        <div className="row between">
          <span className="label">Pas cette semaine</span>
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
      </div>

    </div>
  )
}
