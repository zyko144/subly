import { useEffect, useState } from 'react'
import Home from './components/Home'
import { ArrivalSheet } from './components/Gym'
import Calendar from './components/Calendar'
import Progress from './components/Progress'
import Profile from './components/Profile'
import Onboarding from './components/Onboarding'
import { Icon, Toaster } from './components/ui'
import { useStore, setState, getState, dkey, endPause } from './store'
import TimerSheet, { useTick } from './components/Timer'
import { finishTimer, remaining, fmtSec, dismissDone, startTimer, ackTimer, beep } from './timer'
import { autoCheckGym } from './sensors'
import { syncPush } from './push'

const TABS = [
  ['home', 'Accueil', 'home'],
  ['calendar', 'Planning', 'cal'],
  ['progress', 'Progrès', 'chart'],
  ['profile', 'Profil', 'user'],
]

export default function App() {
  const q = new URLSearchParams(location.search)
  const [s] = useStore()
  const [nav, setNav] = useState({ tab: q.get('tab') || 'home', sub: q.get('sub') || undefined })
  const [arrive, setArrive] = useState(q.has('arrive'))
  const [timerOpen, setTimerOpen] = useState(false)
  useEffect(() => { if (q.has('skip') && !s.onboarded) setState((st) => ({ ...st, onboarded: true, profile: { ...st.profile, name: st.profile.name || 'Ath' } })) }, []) // eslint-disable-line
  useEffect(() => { window.scrollTo(0, 0) }, [nav])
  // À l'ouverture (et au retour sur l'appli) : si on est à la salle et que la séance n'est pas validée, on propose
  useEffect(() => {
    if (!s.onboarded || !s.gym) return
    const run = () => {
      const k = dkey()
      if (document.visibilityState !== 'visible' || s.done[k] || s.dismissed[k]) return
      autoCheckGym(s.gym).then((inside) => inside && setArrive(true))
    }
    run()
    document.addEventListener('visibilitychange', run)
    return () => document.removeEventListener('visibilitychange', run)
  }, [s.onboarded, s.gym, s.done, s.dismissed])

  // Heure, programme ou pause modifiés : on prévient le serveur des notifs
  useEffect(() => { syncPush(s) }, [s.profile.gymTime, s.profile.duration, JSON.stringify(s.weekTemplate), s.pause.on]) // eslint-disable-line
  // Pause terminée (date de reprise passée) : on reprend le programme
  useEffect(() => { if (s.pause.on && s.pause.until && s.pause.until < dkey()) endPause() }, []) // eslint-disable-line
  // Chrono de repos : fin détectée quand l'appli est ouverte
  const running = !!s.timer.endAt
  useTick(running)
  useEffect(() => {
    if (!running) return
    const id = setInterval(() => { if (Date.now() >= s.timer.endAt) finishTimer() }, 250)
    return () => clearInterval(id)
  }, [running, s.timer.endAt])
  // Écran « Repos terminé » : son + vibration (Android) qui se répètent jusqu'à validation
  useEffect(() => {
    if (!s.timer.doneAt) return
    const id = setInterval(() => {
      if (Date.now() - s.timer.doneAt > 60000) return dismissDone(s)
      beep(); navigator.vibrate?.([400, 150, 400])
    }, 2500)
    return () => clearInterval(id)
  }, [s.timer.doneAt]) // eslint-disable-line
  // Retour dans l'appli (ou tap sur la notif) après la fin : on arrête les rappels
  // (seulement à l'ouverture et au retour, pas quand le repos finit sous tes yeux : les rappels continuent jusqu'au OK)
  useEffect(() => {
    const run = () => { if (document.visibilityState === 'visible') ackTimer(getState()) }
    run()
    document.addEventListener('visibilitychange', run)
    return () => document.removeEventListener('visibilitychange', run)
  }, [])

  const go = (tab, sub) => setNav({ tab, sub })
  const onArrive = () => setArrive(true)
  const bg = <div className="bg"><i /><i /><i /><i /></div>

  if (!s.onboarded && !q.has('skip')) return <>{bg}<Onboarding /></>

  const screens = {
    home: <Home go={go} openTimer={() => setTimerOpen(true)} />,
    calendar: <Calendar />,
    progress: <Progress />,
    profile: <Profile initial={nav.sub} onArrive={onArrive} />,
  }

  return (
    <div className="app">
      {bg}
      <Toaster />
      <div key={nav.tab + (nav.sub || '')}>{screens[nav.tab] || screens.home}</div>
      <ArrivalSheet open={arrive} onClose={() => setArrive(false)} />
      <TimerSheet open={timerOpen} onClose={() => setTimerOpen(false)} />
      {s.timer.doneAt && Date.now() - s.timer.doneAt < 60000 && (
        <div className="done-flash" onClick={() => dismissDone(s)}>
          <div className="done-in">
            <div className="num" style={{ fontSize: 15, fontWeight: 600, opacity: 0.8 }}>Repos terminé</div>
            <div style={{ fontSize: 44, fontWeight: 800, letterSpacing: '-.03em', margin: '6px 0 26px' }}>C'est reparti</div>
            <div className="grid2" style={{ width: '100%' }}>
              <button className="btn dark" onClick={(e) => { e.stopPropagation(); dismissDone(s); startTimer(s, s.timer.last) }}>Relancer {fmtSec(s.timer.last)}</button>
              <button className="btn dark ghosty" onClick={() => dismissDone(s)}>OK</button>
            </div>
          </div>
        </div>
      )}
      <nav className="nav">
        <div className="nav-in">
          {TABS.slice(0, 2).map(([id, label, ic]) => (
            <button key={id} className={nav.tab === id ? 'on' : ''} onClick={() => go(id)}><Icon n={ic} s={22} />{label}</button>
          ))}
          <Fab running={running} left={remaining(s.timer)} total={s.timer.total || s.timer.last} onClick={() => setTimerOpen(true)} />
          {TABS.slice(2).map(([id, label, ic]) => (
            <button key={id} className={nav.tab === id ? 'on' : ''} onClick={() => go(id)}><Icon n={ic} s={22} />{label}</button>
          ))}
        </div>
      </nav>
    </div>
  )
}

// Bouton chrono au centre : pastille orange en relief, anneau de progression pendant le repos
function Fab({ running, left, total, onClick }) {
  const R = 33, L = 2 * Math.PI * R
  return (
    <button className={`fab ${running ? 'run' : ''}`} onClick={onClick} aria-label="Chrono de repos">
      <svg className="fab-ring" viewBox="0 0 74 74">
        <circle cx="37" cy="37" r={R} fill="none" stroke="rgba(255,255,255,.1)" strokeWidth="4" />
        {running && <circle cx="37" cy="37" r={R} fill="none" stroke="#ffb26b" strokeWidth="4" strokeLinecap="round"
          strokeDasharray={L} strokeDashoffset={L * (1 - Math.max(0, Math.min(1, left / total)))} transform="rotate(-90 37 37)" style={{ transition: 'stroke-dashoffset .3s linear' }} />}
      </svg>
      <span className="fab-core">
        {running ? <span className="num fab-time">{fmtSec(left)}</span> : (
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#1a0800" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
            <path d="M10 2.5h4M12 2.5v2.2" /><circle cx="12" cy="13.5" r="7.8" /><path d="M12 13.5V9.6M18.2 7.3l1.3-1.3" />
          </svg>
        )}
      </span>
    </button>
  )
}
