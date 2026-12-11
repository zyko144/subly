import { redeemCode } from '../premium'
import { WhyEditor, saveWhy } from './Why'
import { useState } from 'react'
import { RestoreSheet } from './Backup'
import { useStore, calcPlan, programFor, applyProfile, GOALS, LEVELS, SESSION_CHOICES } from '../store'
import { StepRing, Icon, fmt } from './ui'

const DAYS = [[1, 'Lun'], [2, 'Mar'], [3, 'Mer'], [4, 'Jeu'], [5, 'Ven'], [6, 'Sam'], [0, 'Dim']]
const DOW_FULL = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi']

const SLIDES = [
  { t: 'Ferme ton cercle', d: 'Chaque séance remplit ton cercle de la semaine. Atteins ton objectif, garde ta série.', art: 'rings' },
  { t: 'La salle te reconnaît', d: 'Arrive à ta salle, Grind le détecte et te propose de noter ta séance en un tap.', art: 'pin' },
  { t: 'On te le rappelle', d: "Tu choisis ton heure de salle, Grind te demande après si t'y es allé. Un tap et c'est noté.", art: 'cal' },
]

function Art({ k }) {
  if (k === 'rings') return <StepRing ratio={0.75} size={210} stroke={20}><div><div className="num" style={{ fontSize: 46, fontWeight: 700 }}>3<span className="mut" style={{ fontSize: 22 }}>/4</span></div><div className="mut" style={{ fontSize: 12 }}>séances</div></div></StepRing>
  if (k === 'pin') return (
    <div style={{ position: 'relative', width: 190, height: 190, display: 'grid', placeItems: 'center' }}>
      {[0, 1, 2].map((i) => <span key={i} className="ripple" style={{ animationDelay: `${i * 0.8}s` }} />)}
      <div className="glass" style={{ width: 92, height: 92, borderRadius: '50%', display: 'grid', placeItems: 'center', color: '#fff' }}><Icon n="pin" s={44} /></div>
    </div>
  )
  return (
    <div className="mgrid glass" style={{ width: 210, padding: 14, borderRadius: 24 }}>
      {[...Array(28)].map((_, i) => <i key={i} className={[1, 2, 4, 5, 8, 9, 11, 15, 16, 18, 19, 22].includes(i) ? 'on' : [6, 13, 20, 27].includes(i) ? 'rs' : ''} />)}
    </div>
  )
}

export default function Onboarding() {
  const [s] = useStore()
  const [step, setStep] = useState(0)
  const [p, setP] = useState({ ...s.profile, name: s.profile.name || '' })
  const up = (patch) => setP((x) => ({ ...x, ...patch }))
  const Q = 14 // nombre d'écrans de questions + récap
  const [why, setWhy] = useState(s.why || { text: '', photo: null })
  const [ref, setRef] = useState((new URLSearchParams(location.search).get('ref') || '').toUpperCase())
  const [refMsg, setRefMsg] = useState(null)
  const [refBusy, setRefBusy] = useState(false)
  const refOk = refMsg?.ok || !!s.member?.referred
  const tryRef = async () => { setRefBusy(true); const r = await redeemCode(ref); setRefBusy(false); setRefMsg(r.ok ? { ok: true, t: 'Code validé ! 7 jours de Grind+ offerts 🎁' } : { ok: false, t: r.error }) }
  const [custom, setCustom] = useState('')
  const qIndex = step - SLIDES.length
  const [restore, setRestore] = useState(false)
  const next = () => { setStep((x) => x + 1); document.getElementById('root')?.scrollTo(0, 0) }
  const back = () => setStep((x) => Math.max(0, x - 1))

  // Slides du tuto
  if (step < SLIDES.length) {
    const sl = SLIDES[step]
    return (
      <div className="onb">
        <div className="row between"><div className="brand">GRIND</div><button className="mut" onClick={() => setStep(SLIDES.length)}>Passer</button></div>
        <div className="onb-art" key={step}><Art k={sl.art} /></div>
        <div className="onb-txt" key={'t' + step}>
          <h1>{sl.t}</h1>
          <p className="mut">{sl.d}</p>
        </div>
        <div className="dots">{SLIDES.map((_, i) => <i key={i} className={i === step ? 'on' : ''} />)}</div>
        <button className="btn block" onClick={next}>{step === SLIDES.length - 1 ? 'Créer mon plan' : 'Suivant'}</button>
        <button className="link" style={{ marginTop: 12 }} onClick={() => setRestore(true)}>J'ai déjà un compte</button>
        <RestoreSheet open={restore} onClose={() => setRestore(false)} />
      </div>
    )
  }

  const plan = calcPlan(p)
  const prog = programFor(p.freq, p.days, p.sessions)
  const canNext = qIndex === 0 ? p.name.trim().length > 0 : qIndex === 8 ? p.sessions.length > 0 : qIndex === 9 ? p.days.length === p.freq : true
  const toggleS = (t) => up({ sessions: p.sessions.includes(t) ? p.sessions.filter((x) => x !== t) : [...p.sessions, t] })
  const addCustom = () => { const t = custom.trim(); if (t && !p.sessions.includes(t)) up({ sessions: [...p.sessions, t] }); setCustom('') }

  const screens = [
    <Ask key="n" t="Comment on t'appelle ?" d="C'est juste pour te saluer.">
      <input autoFocus className="big-input" placeholder="Ton prénom" value={p.name} onChange={(e) => up({ name: e.target.value })} onKeyDown={(e) => e.key === 'Enter' && canNext && next()} />
    </Ask>,
    <Ask key="s" t="Tu es…" d="Ça sert à calculer tes besoins en calories.">
      <div className="opts two">
        {[['m', 'Un homme', '♂'], ['f', 'Une femme', '♀']].map(([v, l, e]) => <Opt key={v} on={p.sex === v} onClick={() => up({ sex: v })} e={e} l={l} />)}
      </div>
    </Ask>,
    <Ask key="a" t="Quel âge as-tu ?"><Stepper v={p.age} set={(age) => up({ age })} min={14} max={90} unit="ans" /></Ask>,
    <Ask key="h" t="Ta taille ?"><Stepper v={p.height} set={(height) => up({ height })} min={130} max={220} unit="cm" slider /></Ask>,
    <Ask key="w" t="Ton poids ?" d="Et celui que tu vises.">
      <Stepper v={p.weight} set={(weight) => up({ weight })} min={35} max={200} step={0.5} unit="kg" slider />
      <div className="label" style={{ margin: '22px 0 8px', textAlign: 'center' }}>Poids objectif</div>
      <Stepper v={p.targetWeight} set={(targetWeight) => up({ targetWeight })} min={35} max={200} step={0.5} unit="kg" small />
    </Ask>,
    <Ask key="g" t="Ton objectif principal ?">
      <div className="opts">{Object.entries(GOALS).map(([k, g]) => <Opt key={k} on={p.goal === k} onClick={() => up({ goal: k })} e={g.emoji} l={g.label} />)}</div>
    </Ask>,
    <Ask key="l" t="Ton niveau ?">
      <div className="opts">
        {Object.entries(LEVELS).map(([k, l]) => <Opt key={k} on={p.level === k} onClick={() => up({ level: k })} e={k === 'beginner' ? '🌱' : k === 'inter' ? '🔥' : '🦾'} l={l}
          sub={k === 'beginner' ? 'Moins de 6 mois de salle' : k === 'inter' ? '6 mois à 2 ans' : 'Plus de 2 ans'} />)}
      </div>
    </Ask>,
    <Ask key="f" t="Tu vas à la salle…" d="Combien de fois par semaine, et combien de temps ?">
      <div className="chips" style={{ justifyContent: 'center', marginBottom: 22 }}>
        {[1, 2, 3, 4, 5, 6].map((n) => <button key={n} className={`chip big ${p.freq === n ? 'on' : ''}`} onClick={() => up({ freq: n, days: programDays(n) })}>{n}×</button>)}
      </div>
      <div className="label" style={{ textAlign: 'center', marginBottom: 10 }}>Durée d'une séance</div>
      <div className="chips" style={{ justifyContent: 'center' }}>
        {[30, 45, 60, 75, 90].map((n) => <button key={n} className={`chip ${p.duration === n ? 'on' : ''}`} onClick={() => up({ duration: n })}>{n} min</button>)}
      </div>
    </Ask>,
    <Ask key="se" t="Tes séances ?" d="Coche celles que tu fais, dans l'ordre où tu les enchaînes. Tu peux ajouter les tiennes.">
      <div className="chips">
        {[...new Set([...SESSION_CHOICES, ...p.sessions])].map((t) => {
          const i = p.sessions.indexOf(t)
          return <button key={t} className={`chip ${i >= 0 ? 'on' : ''}`} onClick={() => toggleS(t)}>{i >= 0 ? `${i + 1}. ` : ''}{t}</button>
        })}
      </div>
      <div className="row" style={{ marginTop: 14 }}>
        <input placeholder="Autre (ex : Pecs dos)" value={custom} onChange={(e) => setCustom(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && addCustom()} />
        <button className="btn ghost sm" style={{ height: 46 }} onClick={addCustom}><Icon n="plus" s={18} /></button>
      </div>
    </Ask>,
    <Ask key="d" t="Quels jours ?" d={`Choisis ${p.freq} jour${p.freq > 1 ? 's' : ''}, les autres seront des repos.`}>
      <div className="days">
        {DAYS.map(([d, l]) => {
          const on = p.days.includes(d)
          return <button key={d} className={`chip ${on ? 'on' : ''}`} onClick={() => up({ days: on ? p.days.filter((x) => x !== d) : p.days.length < p.freq ? [...p.days, d] : p.days })}>{l}</button>
        })}
      </div>
      <p className="mut" style={{ textAlign: 'center', fontSize: 13, marginTop: 14 }}>{p.days.length}/{p.freq} choisis</p>
    </Ask>,
    <Ask key="t" t="Tu y vas à quelle heure ?" d="On te demandera après ta séance si t'y es allé.">
      <div className="chips" style={{ justifyContent: 'center' }}>
        {['07:00', '09:00', '12:00', '17:00', '18:00', '19:00', '20:00'].map((t) => <button key={t} className={`chip big ${p.gymTime === t ? 'on' : ''}`} onClick={() => up({ gymTime: t })}>{t.replace(':00', ' h')}</button>)}
      </div>
      <div className="label" style={{ textAlign: 'center', margin: '22px 0 8px' }}>Ou une heure précise</div>
      <input type="time" value={p.gymTime} onChange={(e) => e.target.value && up({ gymTime: e.target.value })} style={{ textAlign: 'center', fontSize: 22 }} />
    </Ask>,
    <Ask key="why" t="Pourquoi tu t'entraînes ?" d="Le jour où t'auras la flemme, on te le rappellera. Ajoute une photo de ton physique pour voir d'où tu pars.">
      <WhyEditor value={why} onChange={(v) => { setWhy(v); saveWhy(v) }} />
    </Ask>,
    <Ask key="ref" t="Tu as un code de parrainage ?" d="Si un pote t'a invité, tape son code : vous gagnez tous les deux du Grind+ offert. Sinon, passe.">
      <input className="big-input mono" maxLength={6} placeholder="ABC123" value={ref} onChange={(e) => { setRef(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '')); setRefMsg(null) }} style={{ letterSpacing: 6, textTransform: 'uppercase' }} />
      <button className="btn ghost block" style={{ marginTop: 12, opacity: ref.length === 6 && !refBusy && !refOk ? 1 : 0.4 }} disabled={ref.length !== 6 || refBusy || refOk} onClick={tryRef}>{refBusy ? 'Vérification…' : refOk ? 'Code validé ✓' : 'Valider le code'}</button>
      {refMsg && <p style={{ textAlign: 'center', fontSize: 14, marginTop: 12, color: refMsg.ok ? 'var(--o3)' : '#ff8a8a' }}>{refMsg.t}</p>}
    </Ask>,
    <div key="r" className="onb-q">
      <h1 style={{ fontSize: 28 }}>Ton plan est prêt, {p.name} 🔥</h1>
      <p className="mut" style={{ marginTop: 6 }}>{GOALS[p.goal].label} · {LEVELS[p.level]} · {p.freq} séances de {p.duration} min</p>
      <div className="grid2" style={{ marginTop: 18 }}>
        <Tile v={fmt(plan.kcal)} u="kcal / jour" l="Calories" />
        <Tile v={plan.protein + ' g'} u={`G ${plan.carbs} g · L ${plan.fat} g`} l="Protéines" />
        <Tile v={plan.water + ' L'} u="par jour" l="Eau" />
        <Tile v={`${p.freq}×`} u={`${p.duration} min`} l="Séances / sem." />
      </div>
      <div className="card" style={{ marginTop: 12 }}>
        <div className="label" style={{ marginBottom: 8 }}>Ton programme de la semaine</div>
        {DAYS.map(([d]) => (
          <div key={d} className="row between" style={{ padding: '6px 0', fontSize: 14 }}>
            <span className="mut">{DOW_FULL[d]}</span>
            <b style={{ color: prog[d] === 'rest' ? 'var(--mut)' : '#fff' }}>{prog[d] === 'rest' ? 'Repos' : prog[d]}</b>
          </div>
        ))}
      </div>
      <p className="mut" style={{ fontSize: 12 }}>IMC {plan.bmi} · métabolisme de base {fmt(plan.bmr)} kcal. Ce sont des estimations, pas un avis médical.</p>
    </div>,
  ]

  return (
    <div className="onb">
      <div className="row" style={{ gap: 12 }}>
        <button className="gbtn glass" onClick={back}><Icon n="chevL" s={20} /></button>
        <div className="progress"><i style={{ width: `${((qIndex + 1) / Q) * 100}%` }} /></div>
      </div>
      <div className="onb-body" key={step}>{screens[qIndex]}</div>
      <button className="btn block" disabled={!canNext} style={{ opacity: canNext ? 1 : 0.4 }}
        onClick={() => (qIndex === Q - 1 ? (document.getElementById('root')?.scrollTo(0, 0), applyProfile({ ...p, name: p.name.trim() })) : qIndex === Q - 2 && ref.length === 6 && !refOk && !refMsg ? tryRef() : next())}>
        {qIndex === Q - 1 ? "C'est parti" : (qIndex === Q - 2 && !refOk) || (qIndex === Q - 3 && !why.text && !why.photo) ? 'Passer' : 'Continuer'}
      </button>
    </div>
  )
}

const programDays = (n) => [[3], [2, 5], [1, 3, 5], [1, 2, 4, 5], [1, 2, 3, 4, 5], [1, 2, 3, 4, 5, 6]][n - 1]

function Ask({ t, d, children }) {
  return (
    <div className="onb-q">
      <h1>{t}</h1>
      {d && <p className="mut" style={{ marginTop: 6 }}>{d}</p>}
      <div style={{ marginTop: 28 }}>{children}</div>
    </div>
  )
}

function Opt({ on, onClick, e, l, sub }) {
  return (
    <button className={`opt glass ${on ? 'on' : ''}`} onClick={onClick}>
      <span className="e">{e}</span>
      <span style={{ textAlign: 'left' }}><b>{l}</b>{sub && <small className="mut" style={{ display: 'block', fontSize: 12.5 }}>{sub}</small>}</span>
      <span className="ck">{on && <Icon n="check" s={16} w={2.6} />}</span>
    </button>
  )
}

function Stepper({ v, set, min, max, step = 1, unit, slider, small }) {
  const clamp = (x) => Math.min(max, Math.max(min, Math.round(x / step) * step))
  return (
    <div style={{ textAlign: 'center' }}>
      <div className="row" style={{ justifyContent: 'center', gap: 22 }}>
        <button className="gbtn glass" onClick={() => set(clamp(v - step))}>−</button>
        <div className="num" style={{ fontSize: small ? 40 : 64, fontWeight: 700, minWidth: 130, lineHeight: 1 }}>{v}<small style={{ fontSize: small ? 16 : 20, color: 'var(--mut)', marginLeft: 4 }}>{unit}</small></div>
        <button className="gbtn glass" onClick={() => set(clamp(v + step))}>+</button>
      </div>
      {slider && <input type="range" min={min} max={max} step={step} value={v} onChange={(e) => set(Number(e.target.value))} className="rng" style={{ marginTop: 22 }} />}
    </div>
  )
}

function Tile({ v, u, l }) {
  return (
    <div className="card" style={{ marginBottom: 0, padding: 14 }}>
      <div className="label">{l}</div>
      <div className="num o" style={{ fontSize: 26, fontWeight: 700, marginTop: 4 }}>{v}</div>
      <div className="mut" style={{ fontSize: 12 }}>{u}</div>
    </div>
  )
}
