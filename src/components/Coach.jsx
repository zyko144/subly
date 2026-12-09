import { useEffect, useRef, useState } from 'react'
import { useStore, setState, dkey, addDays, streak, countDone, calcPlan, sessionsOf, GOALS, LEVELS } from '../store'
import { Icon } from './ui'
import Mascot from './Mascot'

// Tout ce que le coach doit savoir, envoyé avec chaque question
function buildContext(s) {
  const today = new Date()
  const monday = addDays(today, -((today.getDay() + 6) % 7))
  const p = s.profile
  const plan = calcPlan(p)
  const days = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi']
  const history = Object.entries(s.done).sort((a, b) => b[0].localeCompare(a[0])).slice(0, 60).map(([d, v]) => `${d} ${v.label}`)
  const next = [...Array(7)].map((_, i) => { const d = addDays(today, i), k = dkey(d), pl = s.plan[k]; return `${dkey(d)} ${days[d.getDay()]} : ${s.done[k] ? 'fait (' + s.done[k].label + ')' : pl?.type === 'workout' ? pl.label : pl?.type === 'rest' ? 'repos' : pl?.type === 'pause' ? 'pause' : 'rien'}` })
  return {
    prenom: p.name, sexe: p.sex === 'f' ? 'femme' : 'homme', age: p.age, taille_cm: p.height, poids_kg: p.weight, poids_vise_kg: p.targetWeight,
    objectif: GOALS[p.goal]?.label, niveau: LEVELS[p.level], seances_par_semaine: p.freq, duree_seance_min: p.duration, heure_salle: p.gymTime,
    ses_seances: sessionsOf(s),
    semaine_type: Object.fromEntries([1, 2, 3, 4, 5, 6, 0].map((d) => [days[d], s.weekTemplate[d] === 'rest' ? 'repos' : s.weekTemplate[d]])),
    besoins_jour: { kcal: plan.kcal, proteines_g: plan.protein, glucides_g: plan.carbs, lipides_g: plan.fat, eau_l: plan.water, imc: plan.bmi },
    cette_semaine: `${countDone(s, dkey(monday), dkey(addDays(monday, 6)))} séances sur ${s.goals.sessionsPerWeek}`,
    seances_30_jours: countDone(s, dkey(addDays(today, -29)), dkey(today)),
    serie_jours: streak(s),
    total_seances: Object.keys(s.done).length,
    mode_pause: s.pause?.on ? `oui${s.pause.until ? ' jusqu\'au ' + s.pause.until : ''}` : 'non',
    salle: s.gym?.name || 'non renseignée',
    pesees: s.weights.slice(-20).map((w) => `${w.date} ${w.kg} kg`),
    historique_seances: history,
    prochains_jours: next,
    chrono_repos_habituel_s: s.timer?.last,
  }
}

const IDEAS = ['Comment je progresse ?', "Je suis crevé, j'y vais quand même ?", 'Que manger avant la salle ?', 'Améliore mon programme', "J'ai mal au dos après le squat"]

export default function Coach({ onClose, tab }) {
  const [s] = useStore()
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const end = useRef(null)
  const chat = s.chat || []

  useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth' }) }, [chat.length, chat.at(-1)?.content])

  const ask = async (q) => {
    const question = (q ?? text).trim()
    if (!question || busy) return
    setText('')
    setBusy(true)
    const history = [...chat, { role: 'user', content: question }]
    setState((st) => ({ ...st, chat: [...history, { role: 'assistant', content: '' }].slice(-40) }))
    try {
      const r = await fetch('/api/coach', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ messages: history.slice(-16), context: buildContext(s) }) })
      if (r.status === 503 && (await r.clone().text()).includes('activé')) throw new Error('off')
      if (!r.ok || !r.body) throw new Error()
      const reader = r.body.getReader(), dec = new TextDecoder()
      let answer = ''
      for (;;) {
        const { done, value } = await reader.read()
        if (done) break
        answer += dec.decode(value, { stream: true })
        setState((st) => { const c = [...(st.chat || [])]; c[c.length - 1] = { role: 'assistant', content: answer }; return { ...st, chat: c } })
      }
      if (!answer.trim()) throw new Error()
    } catch (e) {
      const msg = e?.message === 'off' ? "Le coach arrive très bientôt, il n'est pas encore activé." : "Je n'arrive pas à répondre là, réessaie dans un instant."
      setState((st) => { const c = [...(st.chat || [])]; c[c.length - 1] = { role: 'assistant', content: msg, error: true }; return { ...st, chat: c } })
    }
    setBusy(false)
  }

  return (
    <div className={`coach ${tab ? 'tab' : ''}`}>
      <div className="coach-top">
        {!tab && <button className="back" onClick={onClose}><Icon n="chevL" s={18} /> Retour</button>}
        <div className="row" style={{ gap: 10 }}>
          <span className="coach-av m"><Mascot size={38} still={!busy} mood={busy ? 'think' : 'happy'} /></span>
          <div><div style={{ fontWeight: 700 }}>Coach Grind</div><div className="mut" style={{ fontSize: 12 }}>Connaît ton programme et tes séances</div></div>
        </div>
        {chat.length ? <button className="mut" style={{ fontSize: 13 }} onClick={() => setState((st) => ({ ...st, chat: [] }))}>Effacer</button> : <span style={{ width: 44 }} />}
      </div>

      <div className="coach-msgs">
        {!chat.length && (
          <div className="coach-empty">
            <Mascot size={130} mood="cheer" />
            <h2 style={{ fontSize: 22, marginTop: 14 }}>Salut {s.profile.name || ''}</h2>
            <p className="mut" style={{ fontSize: 14, lineHeight: 1.5, margin: '6px 0 18px' }}>Pose-moi tes questions sur ta muscu, ta récup ou ce que tu manges. Je vois ta progression.</p>
            <div className="coach-ideas">{IDEAS.map((i) => <button key={i} className="chip" onClick={() => ask(i)}>{i}</button>)}</div>
          </div>
        )}
        {chat.map((m, i) => m.role === 'assistant' ? (
          <div key={i} className="bubble-row">
            <Mascot size={30} still mood={m.content ? 'happy' : 'think'} />
            <div className={`bubble assistant ${m.error ? 'err' : ''}`}>{m.content || <span className="typing"><i /><i /><i /></span>}</div>
          </div>
        ) : (
          <div key={i} className="bubble user">{m.content}</div>
        ))}
        <div ref={end} />
      </div>

      <form className="coach-input" onSubmit={(e) => { e.preventDefault(); ask() }}>
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Écris à ton coach…" enterKeyHint="send" />
        <button type="submit" className="send" disabled={!text.trim() || busy} aria-label="Envoyer"><Icon n="send" s={18} w={2.4} /></button>
      </form>
      <p className="mut coach-note">Conseils généraux, pas un avis médical.</p>
    </div>
  )
}
