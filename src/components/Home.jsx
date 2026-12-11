import { useState, useEffect, useRef, lazy, Suspense } from 'react'
import { useStore, dkey, addDays, streak, countDone, sessionsOf, parseKey, endPause, missedSession, freeDay, moveMissed, skipMissed, markRest } from '../store'
import { remaining, fmtSec, pauseTimer, startTimer } from '../timer'
import { StepRing, Icon, Sheet, toast } from './ui'
import Mascot from './Mascot'
import { WhySheet } from './Why'
import { NegotiateSheet, DealBanner, RiskCard } from './Flemme'
import { PhotoPrompt } from './Progress'
import { MusicButton } from './Music'
import Exercises from './Exercises'
import { dayStats, fmtTon } from '../lifts'
import { wrappedYear } from '../wrapped'
import { musclesFor } from '../exercises'
import { isNative, platform, enableSteps } from '../native'
const GymMap = lazy(() => import('./GymMap').catch(() => ({ default: () => null })))
// La carte (lourde) ne se charge que quand on arrive vers la section Plan
function LazyPlan() {
  const [on, setOn] = useState(false)
  const ref = useRef(null)
  useEffect(() => {
    if (on || !ref.current) return
    if (!('IntersectionObserver' in window)) return setOn(true)
    const io = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) { setOn(true); io.disconnect() } }, { rootMargin: '400px' })
    io.observe(ref.current)
    return () => io.disconnect()
  }, [on])
  return on ? <Suspense fallback={<div style={{ height: 320 }} />}><GymMap /></Suspense> : <div ref={ref} style={{ height: 320 }} />
}
import { activity } from '../store'

// Appli App Store : les pas du jour lus dans Santé (iPhone) ou Health Connect (Android)
function StepsCard({ s }) {
  const [busy, setBusy] = useState(false)
  const src = platform === 'ios' ? 'Santé' : 'Health Connect'
  if (!s.native?.steps) return (
    <>
      <div className="sec">Activité</div>
      <div className="card row" style={{ gap: 14 }}>
        <span className="sico" style={{ width: 44, height: 44 }}><Icon n="walk" s={22} /></span>
        <div style={{ flex: 1 }}><b>Tes pas dans Grind</b><div className="mut" style={{ fontSize: 13 }}>Connecte {src} pour voir tes pas chaque jour</div></div>
        <button className="btn sm" disabled={busy} onClick={async () => { setBusy(true); const ok = await enableSteps(); setBusy(false); toast(ok ? 'Pas connectés 👣' : `Autorise Grind dans ${src}`) }}>Connecter</button>
      </div>
    </>
  )
  const a = activity(s), goal = s.goals.steps || 10000
  const week = [...Array(7)].map((_, i) => { const d = addDays(new Date(), i - 6); return s.steps[dkey(d)] || 0 })
  const max = Math.max(goal, ...week)
  return (
    <>
      <div className="sec">Activité</div>
      <div className="card row" style={{ gap: 18, alignItems: 'center' }}>
        <StepRing ratio={a.steps / goal} size={112} stroke={12}>
          <div style={{ textAlign: 'center' }}><div className="num" style={{ fontSize: 22, fontWeight: 700 }}>{a.steps.toLocaleString('fr-FR')}</div><div className="mut" style={{ fontSize: 11 }}>/ {goal.toLocaleString('fr-FR')}</div></div>
        </StepRing>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div className="mut" style={{ fontSize: 13 }}>{a.km} km · {a.kcal} kcal</div>
          <div className="steps-week">{week.map((n, i) => <i key={i} style={{ height: `${Math.max(6, (n / max) * 100)}%`, opacity: i === 6 ? 1 : 0.55 }} className={n >= goal ? 'ok' : ''} />)}</div>
          <div className="mut" style={{ fontSize: 11.5, marginTop: 4 }}>7 derniers jours</div>
        </div>
      </div>
    </>
  )
}
import { setState, isPremium, jokersLeft, spendJoker, openPaywall } from '../store'

const nowTime = () => new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })

export default function Home({ go, openTimer }) {
  const [s, set] = useStore()
  const [other, setOther] = useState(false)
  const [whyOpen, setWhyOpen] = useState(false)
  const [negoOpen, setNegoOpen] = useState(false)
  const [exoOpen, setExoOpen] = useState(false)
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
  const tm = s.timer
  const timerOn = !!tm.endAt || tm.left != null
  const missed = missedSession(s)
  const target = missed ? freeDay(s) : null
  const dayName = (k) => (k === dkey() ? "aujourd'hui" : k === dkey(addDays(today, 1)) ? 'demain' : parseKey(k).toLocaleDateString('fr-FR', { weekday: 'long' }))

  const validate = (label) => {
    set((x) => ({ ...x, done: { ...x.done, [k]: { label, note: '', time: nowTime(), source: 'manuel' } } }))
    navigator.vibrate?.(30)
    toast(s.deal?.day === k ? 'Deal tenu 🤝 T\'as pas lâché' : `${label} validée`)
    setOther(false)
  }
  // Bouton « J'ai la flemme » : le coach propose une mini-séance de 20 min
  const flemme = () => {
    const what = planned ? `J'avais prévu : ${planned}.` : ''
    setState((x) => ({ ...x, chatId: null, coachAsk: `J'ai trop la flemme d'aller à la salle aujourd'hui.${what ? ' ' + what : ''} Propose-moi une mini séance de 20 minutes simple, avec le deal : si après l'échauffement j'ai toujours pas envie, je rentre. Motive-moi, court et direct.` }))
    navigator.vibrate?.(15)
    go('coach')
  }
  // Ce que dit la mascotte selon ta journée et ta série
  const yesterday = dkey(addDays(today, -1))
  const restToday = s.plan[k]?.type === 'rest' || (!s.plan[k] && !missed && s.weekTemplate[today.getDay()] === 'rest')
  const hadHistory = Object.keys(s.done).length > 0
  const mood = done ? (st >= 3 ? 'cheer' : 'happy') : restToday ? 'happy' : (hadHistory && st === 0 && !s.done[yesterday] && s.plan[yesterday]?.type === 'workout') ? 'sad' : hour >= 19 ? 'think' : 'happy'
  const say = done ? (st >= 7 ? `${st} jours d'affilée. T'es une machine 🔥` : st >= 2 ? `Bien joué ! Série de ${st} jours 🔥` : 'Bien joué ! Séance validée 💪')
    : restToday ? 'Repos mérité. Ta série est protégée 🌙'
    : mood === 'sad' ? "T'as zappé hier… on se rattrape aujourd'hui ?"
    : hour >= 19 ? `Il est ${hour}h… toujours rien de validé 👀`
    : st >= 3 ? `Série de ${st} jours. On la casse pas aujourd'hui 💪`
    : "On y va aujourd'hui ? 💪"
  // Raccourci / Siri : ouvrir direct les séries ou la négociation
  useEffect(() => { if (!s.act) return; if (s.act === 'exo') setExoOpen(true); if (s.act === 'nego') setNegoOpen(true); set((x) => ({ ...x, act: null })) }, [s.act]) // eslint-disable-line
  const cancel = () => set((x) => { const d = { ...x.done }; delete d[k]; return { ...x, done: d } })

  return (
    <div className="screen">
      <div className="row between" style={{ marginBottom: 18 }}>
        <div>
          <div className="mut" style={{ fontSize: 14, textTransform: 'capitalize' }}>{today.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}</div>
          <h1 style={{ fontSize: 30, fontWeight: 700, marginTop: 2 }}>{hello} {s.profile.name}</h1>
        </div>
        <div className="row" style={{ gap: 10 }}>
          <button className="avatar sm" onClick={() => go('profile')} aria-label="Profil">{(s.profile.name || 'G').slice(0, 1).toUpperCase()}</button>
        </div>
      </div>

      <button className="card mascot-card" onClick={() => go('coach')}>
        <div className={`mc-wrap ${mood}`}><Mascot size={84} mood={mood} /></div>
        <div className="mc-bubble">{say}</div>
      </button>

      {timerOn && (
        <button className="card timer-card" onClick={openTimer}>
          <span className="tc-ico"><Icon n="timer" s={20} /></span>
          <div style={{ flex: 1, textAlign: 'left' }}>
            <div className="mut" style={{ fontSize: 13 }}>Repos {tm.endAt ? 'en cours' : 'en pause'}</div>
            <div className="num" style={{ fontSize: 30, fontWeight: 700, lineHeight: 1.1 }}>{fmtSec(remaining(tm))}</div>
          </div>
          <span className="btn sm" onClick={(e) => { e.stopPropagation(); if (tm.endAt) pauseTimer(s); else startTimer(s, tm.left) }}>{tm.endAt ? 'Pause' : 'Reprendre'}</span>
        </button>
      )}

      {s.pause.on && (
        <div className="card row" style={{ gap: 14, marginBottom: 12 }}>
          <span className="sico"><Icon n="moon" s={18} /></span>
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 700 }}>Mode pause</div>
            <div className="mut" style={{ fontSize: 13 }}>{s.pause.until ? `Jusqu'au ${parseKey(s.pause.until).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}` : 'Ta série est protégée'}</div>
          </div>
          <button className="btn sm" onClick={endPause}>Reprendre</button>
        </div>
      )}

      {missed && (
        <div className="card" style={{ marginBottom: 12 }}>
          <div className="mut" style={{ fontSize: 13 }}>Séance ratée {missed.ago === 1 ? 'hier' : `il y a ${missed.ago} jours`}</div>
          <div style={{ fontWeight: 700, fontSize: 19, marginTop: 2 }}>{missed.label}</div>
          <div className="grid2" style={{ marginTop: 12 }}>
            {target && <button className="btn sm" onClick={() => { moveMissed(s, missed, target); toast(`Décalée à ${dayName(target.k)}`) }}>La faire {dayName(target.k)}</button>}
            <button className="btn ghost sm" onClick={() => skipMissed(missed)}>Laisser tomber</button>
          </div>
          <button className="joker" onClick={() => { if (!isPremium(s)) return openPaywall('joker'); if (!jokersLeft(s)) return toast('Plus de joker ce mois-ci'); spendJoker(missed.k); toast('Joker utilisé, ta série tient 🃏') }}>
            🃏 Utiliser un joker <span>{isPremium(s) ? `${jokersLeft(s)} restant${jokersLeft(s) > 1 ? 's' : ''}` : 'Grind+'}</span>
          </button>
        </div>
      )}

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

      {(() => { const y = wrappedYear(); const n = y ? Object.keys(s.done).filter((d) => d.startsWith(String(y))).length : 0; return y && n >= 5 ? (
        <button className="w-banner" onClick={() => set((x) => ({ ...x, wrappedOpen: y }))}>
          <span style={{ fontSize: 30 }}>🎁</span>
          <span style={{ flex: 1 }}><b>Ton année {y} est prête</b><small>{s.wrappedSeen === y ? 'Revois ton Wrapped et partage-le' : `${n} séances, ta série record, tes charges…`}</small></span>
          <span style={{ fontSize: 20 }}>›</span>
        </button>
      ) : null })()}

      <div className="sec">Aujourd'hui</div>
      <RiskCard s={s} onNegotiate={() => setNegoOpen(true)} />
      <DealBanner s={s} />
      <div className="card">
        {plan?.type === 'rest' && !done ? (
          <div className="row" style={{ gap: 14 }}>
            <span className="moonbadge" style={{ width: 40, height: 40 }}><Icon n="moon" s={19} w={2.2} /></span>
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 700, fontSize: 19, color: 'var(--rest2)' }}>Jour de repos</div>
              <div className="mut" style={{ fontSize: 13 }}>Ta série est protégée</div>
            </div>
            <button className="mut" style={{ fontSize: 13 }} onClick={() => set((x) => { const p = { ...x.plan }, t = x.weekTemplate[today.getDay()]; if (t && t !== 'rest') p[k] = { type: 'workout', label: t }; else delete p[k]; return { ...x, plan: p } })}>Annuler</button>
          </div>
        ) : done ? (
          <><div className="row" style={{ gap: 14 }}>
            <span className="okdot"><Icon n="check" s={20} w={2.6} /></span>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontWeight: 700, fontSize: 19 }}>{done.label}</div>
              <div className="mut" style={{ fontSize: 13 }}>Validée{done.time ? ` à ${done.time}` : ''}{s.live?.n > 1 ? ` · avec ${s.live.n - 1} autre${s.live.n > 2 ? 's' : ''} en ce moment 💪` : ''}</div>
            </div>
            <button className="mut" style={{ fontSize: 13 }} onClick={cancel}>Annuler</button>
          </div>
          {(() => { const d = dayStats(s); return (
            <button className="day-lifts" onClick={() => setExoOpen(true)}>
              <span>🏋️</span>
              <span style={{ flex: 1, textAlign: 'left' }}>{d.sets ? <><b>{d.exos} exo{d.exos > 1 ? 's' : ''} · {d.sets} séries{d.tonnage ? ` · ${fmtTon(d.tonnage)}` : ''}</b>{d.prs ? ` · 🏆 ${d.prs} record${d.prs > 1 ? 's' : ''}` : ''}</> : 'Note tes séries (poids, reps)'}</span>
              <Icon n="chevR" s={15} />
            </button>
          ) })()}
          </>
        ) : (
          <>
            <div className="mut" style={{ fontSize: 13 }}>{planned ? 'Prévu' : plan?.type === 'pause' ? 'Mode pause' : 'Rien de prévu'}</div>
            <div style={{ fontWeight: 700, fontSize: 24, marginTop: 2 }}>{planned || (plan?.type === 'pause' ? 'En pause' : 'Séance libre')}</div>
            {s.live?.n > 0 && <div className="live"><i /> {s.live.n} {s.live.n > 1 ? 'personnes sont' : 'personne est'} à la salle en ce moment</div>}
            <button className="btn white block" style={{ marginTop: 16 }} onClick={() => (planned ? validate(planned) : setOther(true))}>
              {planned ? "J'y suis allé" : "J'y suis allé quand même"}
            </button>
            <div className="row" style={{ justifyContent: 'center', gap: 22 }}>
              {planned && <button className="link" style={{ width: 'auto' }} onClick={() => setOther(true)}>Une autre séance</button>}
              <button className="link" style={{ width: 'auto', color: 'var(--rest2)' }} onClick={() => { markRest(k); toast('Jour de repos') }}>Je me repose aujourd'hui</button>
            </div>
            {plan?.type !== 'pause' && (
              <div className="grid2" style={{ marginTop: 12 }}>
                <button className="music-btn" style={{ marginTop: 0 }} onClick={() => setExoOpen(true)}>🏋️ Exos & séries</button>
                <MusicButton label={planned || ''} />
              </div>
            )}
            {plan?.type !== 'pause' && <button className="flemme" onClick={() => (s.why?.text || s.why?.photo ? setWhyOpen(true) : setNegoOpen(true))}><span>😮‍💨</span> J'ai la flemme</button>}
          </>
        )}
      </div>

      <PhotoPrompt s={s} onOpen={() => go('profile', 'photos')} />

      {isNative ? <StepsCard s={s} /> : (
        <>
          <div className="sec">Activité Apple</div>
          <div className="card list">
            <button className="srow" onClick={() => { location.href = 'activitytoday://' }}><span className="sico"><Icon n="walk" s={18} /></span><span className="sl">Mes pas dans Forme</span><Icon n="chevR" s={16} /></button>
            <button className="srow" onClick={() => { location.href = 'x-apple-health://' }}><span className="sico"><Icon n="fire" s={18} /></span><span className="sl">Ouvrir Santé</span><Icon n="chevR" s={16} /></button>
          </div>
        </>
      )}

      <LazyPlan />

      <Sheet open={other} onClose={() => setOther(false)}>
        <h2 style={{ fontSize: 22, marginBottom: 14 }}>Quelle séance ?</h2>
        <div className="card list" style={{ marginBottom: 0 }}>
          {sessionsOf(s).map((t) => (
            <button key={t} className="srow" onClick={() => validate(t)}><span className="sl">{t}</span><Icon n="check" s={16} /></button>
          ))}
        </div>
      </Sheet>
      <Exercises open={exoOpen} onClose={() => setExoOpen(false)} focus={musclesFor(planned || done?.label || '')} label={planned || done?.label} />
      <WhySheet open={whyOpen} onClose={() => setWhyOpen(false)} onCoach={() => setNegoOpen(true)} coachLabel="Toujours la flemme…" />
      <NegotiateSheet open={negoOpen} onClose={() => setNegoOpen(false)} onCoach={flemme} />
    </div>
  )
}
