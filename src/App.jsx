import { useEffect, useRef, useState, lazy, Suspense } from 'react'
import { createPortal } from 'react-dom'
import Home from './components/Home'
import { ArrivalSheet } from './components/Gym'
import { Icon, Toaster } from './components/ui'
import { useStore, setState, getState, dkey, endPause, extendPlan } from './store'
import TimerSheet, { useTick } from './components/Timer'
import { finishTimer, remaining, fmtSec, dismissDone, startTimer, ackTimer, beep } from './timer'
import { autoCheckGym } from './sensors'
import { isNative, syncSteps, consumeArrival, watchGym, markDoneToday, onResume, consumeAction, onActionUrl, onNotifAction, sessionNotif, sessionNotifEnd, saveWorkoutToHealth, enableWorkoutWrite } from './native'
import { addSet, dayStats, fmtSet } from './lifts'
import { wrappedYear } from './wrapped'
import { syncPush } from './push'
import { syncMember, checkin, refreshLive } from './premium'
import { startAutoBackup } from './backup'
import { CodeWarning } from './components/Backup'
// Les autres onglets se chargent à part : l'accueil s'affiche plus vite, le reste arrive juste après
const load = {
  calendar: () => import('./components/Calendar'),
  coach: () => import('./components/Coach'),
  profile: () => import('./components/Profile'),
  premium: () => import('./components/Premium'),
}
const Calendar = lazy(load.calendar), Coach = lazy(load.coach), Profile = lazy(load.profile), Paywall = lazy(load.premium)
const Onboarding = lazy(() => import('./components/Onboarding'))
const Wrapped = lazy(() => import('./components/Wrapped'))

const TABS = [
  ['home', 'Accueil', 'home'],
  ['calendar', 'Planning', 'cal'],
  ['coach', 'IA', 'spark'],
  ['profile', 'Profil', 'user'],
]

export default function App() {
  const q = new URLSearchParams(location.search)
  const [s] = useStore()
  const [nav, setNav] = useState({ tab: q.get('tab') || 'home', sub: q.get('sub') || undefined })
  const [arrive, setArrive] = useState(q.has('arrive'))
  const [timerOpen, setTimerOpen] = useState(false)
  // Hors ligne : l'appli marche quand même (tout est gardé dans le téléphone), on l'indique juste
  const [offline, setOffline] = useState(!navigator.onLine)
  useEffect(() => { const on = () => setOffline(false), off = () => setOffline(true); addEventListener('online', on); addEventListener('offline', off); return () => { removeEventListener('online', on); removeEventListener('offline', off) } }, [])
  useEffect(() => { if (q.has('skip') && !s.onboarded) setState((st) => ({ ...st, onboarded: true, profile: { ...st.profile, name: st.profile.name || 'Ath' } })) }, []) // eslint-disable-line
  useEffect(() => { window.scrollTo(0, 0); document.getElementById('root')?.scrollTo(0, 0); const p = document.querySelector('.page'); if (p) { p.style.transform = ''; p.style.opacity = ''; p.style.transition = ''; p.style.animation = '' } }, [nav])
  // À l'ouverture (et au retour sur l'appli) : si on est à la salle et que la séance n'est pas validée, on propose
  useEffect(() => {
    if (!s.onboarded || !s.gym) return
    const run = () => {
      const k = dkey()
      if (document.visibilityState !== 'visible' || s.done[k] || s.dismissed[k]) return
      autoCheckGym(s.gym).then((inside) => { if (inside) { setArrive(true); checkin() } })
    }
    run()
    document.addEventListener('visibilitychange', run)
    return () => document.removeEventListener('visibilitychange', run)
  }, [s.onboarded, s.gym, s.done, s.dismissed])

  // Appli App Store : pas à jour, et arrivée à la salle détectée même appli fermée
  useEffect(() => {
    if (!isNative) return
    const run = () => {
      syncSteps()
      consumeArrival().then((arrived) => { const st = getState(), k = dkey(); if (arrived && st.onboarded && !st.done[k] && !st.dismissed[k]) { setArrive(true); checkin() } })
    }
    run()
    let off = () => {}
    onResume(run).then((f) => { off = f })
    return () => off()
  }, [])
  useEffect(() => { if (isNative && s.onboarded) watchGym(s.gym) }, [s.onboarded, s.gym?.lat, s.gym?.lng, s.gym?.radius]) // eslint-disable-line
  useEffect(() => { if (s.done[dkey()]) markDoneToday(); if (isNative) syncPush(getState()) }, [!!s.done[dkey()]]) // eslint-disable-line

  // Heure, programme ou pause modifiés : on prévient le serveur des notifs
  // Salle en direct : on se signale quand la séance du jour vient d'être validée, et on rafraîchit le compteur
  const todayDone = s.done[dkey()]
  useEffect(() => { if (todayDone && s.liveMe !== dkey()) { checkin(); setState((st) => ({ ...st, liveMe: dkey() })) } }, [!!todayDone]) // eslint-disable-line
  // Minuit passé appli ouverte (ou retour le lendemain) : on redessine pour changer de jour
  const [, setNow] = useState(0)
  useEffect(() => { const f = () => setNow(dkey()); const iv = setInterval(f, 30000); document.addEventListener('visibilitychange', f); return () => { clearInterval(iv); document.removeEventListener('visibilitychange', f) } }, [])
  useEffect(() => { refreshLive(); const iv = setInterval(() => document.visibilityState === 'visible' && refreshLive(), 60000); return () => clearInterval(iv) }, [])
  // Grind+ : membre / parrainage (au lancement et au retour sur l'appli)
  useEffect(() => { syncMember(); const v = () => document.visibilityState === 'visible' && syncMember(); document.addEventListener('visibilitychange', v); return () => document.removeEventListener('visibilitychange', v) }, [])
  useEffect(() => { syncPush(s) }, [s.profile.gymTime, s.profile.duration, JSON.stringify(s.weekTemplate), s.pause.on]) // eslint-disable-line
  // Pause terminée (date de reprise passée) : on reprend le programme
  useEffect(() => { if (s.pause.on && s.pause.until && s.pause.until < dkey()) endPause(); extendPlan() }, []) // eslint-disable-line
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

  const ORDER = ['home', 'calendar', 'coach', 'profile']
  const [dir, setDir] = useState('')
  const go = (tab, sub) => {
    const a = ORDER.indexOf(nav.tab), b = ORDER.indexOf(tab)
    setDir(b > a ? 'right' : b < a ? 'left' : '')
    setNav({ tab, sub })
  }
  // Raccourcis (appui long sur l'icône), Siri, et boutons de la notif de séance (téléphone ou montre)
  const goRef = useRef(go)
  goRef.current = go
  useEffect(() => {
    if (!isNative) return
    const act = (a) => {
      if (a === 'session') { goRef.current('home'); setState((st) => ({ ...st, act: 'exo' })) }
      else if (a === 'flemme') { goRef.current('home'); setState((st) => ({ ...st, act: 'nego' })) }
      else if (a === 'perfs') goRef.current('profile', a)
      else if (a === 'wrapped') setState((st) => ({ ...st, wrappedOpen: wrappedYear() || new Date().getFullYear() }))
    }
    const run = () => { consumeAction().then((a) => a && act(a)); if (getState().liftLast?.d !== dkey()) sessionNotifEnd() }
    run()
    const offs = []
    onResume(run).then((f) => offs.push(f))
    onActionUrl(act).then((f) => offs.push(f))
    onNotifAction((id) => {
      const st = getState()
      if (id === 'again' && st.liftLast?.d === dkey()) {
        const { name, kg, r } = st.liftLast
        const res = addSet(name, { kg, r })
        const n = getState().lifts[name][dkey()].length
        sessionNotif(`${name} · série ${n}`, `${fmtSet({ kg, r })}${res.pr ? ' 🏆 record' : ''} · ${dayStats(getState()).sets} séries aujourd'hui`)
      } else if (id === 'rest') startTimer(st, st.timer.last || 90)
    }).then((f) => offs.push(f))
    return () => offs.forEach((f) => f())
  }, [])
  // Séance validée → une séance « Musculation » dans Santé / Health Connect
  useEffect(() => { if (isNative && s.done[dkey()]) saveWorkoutToHealth(getState(), dkey()) }, [!!s.done[dkey()], s.native?.workouts]) // eslint-disable-line
  useEffect(() => { if (isNative && s.native?.steps && s.native?.workouts == null) enableWorkoutWrite() }, [s.native?.steps]) // eslint-disable-line

  // Barre du bas cachée (glisse vers le bas) quand le chrono est ouvert
  const flashOn = !!s.timer.doneAt && Date.now() - s.timer.doneAt < 60000
  useEffect(() => { document.documentElement.classList.toggle('navhide', timerOpen || flashOn) }, [timerOpen, flashOn])
  // Glisser le doigt : la page suit le doigt, puis glisse vers la page de gauche/droite
  const touch = useRef(null)
  useEffect(() => {
    const page = () => document.querySelector('.page')
    const start = (e) => {
      const t = e.touches[0]
      const el = e.target
      if (timerOpen || arrive || document.documentElement.classList.contains('kb') || el.closest('input, textarea, select, .sheet, .backdrop, .seg, .rng, .noswipe') || t.clientX < 20 || t.clientX > innerWidth - 20) { touch.current = null; return }
      touch.current = { x: t.clientX, y: t.clientY, t: Date.now(), lock: null, dx: 0 }
    }
    const move = (e) => {
      const st = touch.current; if (!st) return
      const t = e.touches[0]
      const dx = t.clientX - st.x, dy = t.clientY - st.y
      if (!st.lock) { if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return; st.lock = Math.abs(dx) > Math.abs(dy) * 1.3 ? 'x' : 'y' }
      if (st.lock !== 'x') return
      const i = ORDER.indexOf(nav.tab)
      const edge = (dx > 0 && i === 0) || (dx < 0 && i === ORDER.length - 1)
      st.dx = edge ? dx / 5 : dx * 0.55
      const p = page(); if (!p) return
      p.style.animation = 'none'; p.style.transition = 'none'
      p.style.transform = `translateX(${st.dx}px)`
      p.style.opacity = String(1 - Math.min(Math.abs(st.dx) / 500, 0.35))
    }
    const end = () => {
      const st = touch.current; touch.current = null
      if (!st || st.lock !== 'x') return
      const p = page()
      const i = ORDER.indexOf(nav.tab)
      const fast = Math.abs(st.dx) > 30 && Math.abs(st.dx) / (Date.now() - st.t) > 0.35
      const j = st.dx > 0 ? i - 1 : i + 1
      if ((Math.abs(st.dx) > 70 || fast) && j >= 0 && j < ORDER.length) {
        if (p) { p.style.transition = 'transform .28s cubic-bezier(.4,0,.2,1), opacity .28s'; p.style.transform = `translateX(${st.dx > 0 ? 120 : -120}px)`; p.style.opacity = '0' }
        navigator.vibrate?.(8)
        setTimeout(() => go(ORDER[j]), 200)
      } else snapBack()
    }
    // Remet la page bien en place (et nettoie les styles) si le geste est annulé ou trop court
    const snapBack = () => {
      const p = page(); if (!p) return
      p.style.transition = 'transform .45s cubic-bezier(.22,1,.36,1), opacity .45s'
      p.style.transform = 'translateX(0)'; p.style.opacity = '1'
      setTimeout(() => { if (touch.current?.lock !== 'x') { p.style.transition = ''; p.style.transform = ''; p.style.opacity = '' } }, 480)
    }
    const cancel = () => { const st = touch.current; touch.current = null; if (st && st.lock === 'x') snapBack() }
    addEventListener('touchstart', start, { passive: true })
    addEventListener('touchmove', move, { passive: true })
    addEventListener('touchend', end, { passive: true })
    addEventListener('touchcancel', cancel, { passive: true })
    return () => { removeEventListener('touchstart', start); removeEventListener('touchmove', move); removeEventListener('touchend', end); removeEventListener('touchcancel', cancel) }
  })

  const onArrive = () => setArrive(true)
  // Sauvegarde automatique du compte
  useEffect(() => (s.onboarded ? startAutoBackup() : undefined), [s.onboarded]) // eslint-disable-line
  // Une fois l'accueil affiché, on précharge les autres onglets en douce (changement d'onglet instantané)
  useEffect(() => {
    const go = () => Object.values(load).forEach((f) => f().catch(() => {}))
    const id = 'requestIdleCallback' in window ? requestIdleCallback(go, { timeout: 2500 }) : setTimeout(go, 1500)
    return () => ('cancelIdleCallback' in window ? cancelIdleCallback(id) : clearTimeout(id))
  }, [])
  const bg = <div className="bg"><i /><i /><i /><i /></div>

  if (!s.onboarded && !q.has('skip')) return <>{bg}<Suspense fallback={null}><Onboarding /></Suspense></>

  const screens = {
    home: <Home go={go} openTimer={() => setTimerOpen(true)} />,
    calendar: <Calendar />,
    coach: <Coach tab go={go} />,
    profile: <Profile initial={nav.sub} onArrive={onArrive} />,
  }

  return (
    <div className="app">
      {bg}
      <Toaster />
      {offline && createPortal(<div className="offline">Hors ligne · tout marche quand même</div>, document.body)}
      <div key={nav.tab + (nav.sub || '')} className={`page ${dir ? 'from-' + dir : ''}`}><Suspense fallback={null}>{screens[nav.tab] || screens.home}</Suspense></div>
      <ArrivalSheet open={arrive} onClose={() => setArrive(false)} />
      <TimerSheet open={timerOpen} onClose={() => setTimerOpen(false)} />
      <Suspense fallback={null}><Paywall /></Suspense>
      {s.wrappedOpen && <Suspense fallback={null}><Wrapped /></Suspense>}
      <CodeWarning />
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
      {createPortal(<nav className="nav">
        <div className="nav-in">
          {TABS.slice(0, 2).map(([id, label, ic]) => (
            <button key={id} className={nav.tab === id ? 'on' : ''} onClick={() => go(id)}><Icon n={ic} s={22} />{label}</button>
          ))}
          <Fab running={running} left={remaining(s.timer)} total={s.timer.total || s.timer.last} onClick={() => setTimerOpen(true)} />
          {TABS.slice(2).map(([id, label, ic]) => (
            <button key={id} className={nav.tab === id ? 'on' : ''} onClick={() => go(id)}><Icon n={ic} s={22} />{label}</button>
          ))}
        </div>
      </nav>, document.body)}
    </div>
  )
}

// Bouton chrono au centre, en forme de chronomètre : boîtier orange, couronne, cadran gradué
function Fab({ running, left, total, onClick }) {
  const frac = running ? Math.max(0, Math.min(1, left / total)) : 0
  const R = 21, L = 2 * Math.PI * R
  const ang = running ? 360 * (1 - frac) : 0 // l'aiguille avance pendant le repos
  return (
    <button className={`fab ${running ? 'run' : ''}`} onClick={onClick} aria-label="Chrono de repos">
      <svg viewBox="0 0 80 86" className="fab-svg">
        <defs>
          <radialGradient id="fabBody" cx="35%" cy="30%" r="75%">
            <stop offset="0" stopColor="#ffc27a" /><stop offset=".38" stopColor="#ff8a1f" /><stop offset=".7" stopColor="#ff5e00" /><stop offset="1" stopColor="#c93d00" />
          </radialGradient>
          <linearGradient id="fabMetal" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#ffd2a1" /><stop offset="1" stopColor="#e05a00" /></linearGradient>
          <filter id="fabGlow" x="-40%" y="-40%" width="180%" height="180%"><feDropShadow dx="0" dy="6" stdDeviation="6" floodColor="#ff5e00" floodOpacity=".55" /></filter>
        </defs>
        {/* couronne et poussoirs */}
        <rect x="33" y="3" width="14" height="7" rx="2.5" fill="url(#fabMetal)" />
        <rect x="37.5" y="9" width="5" height="6" fill="#b84000" />
        <rect x="60" y="15" width="9" height="6" rx="2" fill="url(#fabMetal)" transform="rotate(45 64.5 18)" />
        <rect x="11" y="15" width="9" height="6" rx="2" fill="url(#fabMetal)" transform="rotate(-45 15.5 18)" />
        {/* boîtier */}
        <circle cx="40" cy="49" r="33" fill="#0c0c0e" />
        <circle cx="40" cy="49" r="30" fill="url(#fabBody)" filter="url(#fabGlow)" />
        <ellipse cx="40" cy="31" rx="17" ry="7" fill="rgba(255,255,255,.35)" />
        {/* cadran */}
        <circle cx="40" cy="49" r="23.5" fill="#1a0b03" />
        {[...Array(12)].map((_, i) => {
          const a = (i * 30 * Math.PI) / 180, r1 = i % 3 ? 20.5 : 18.5
          return <line key={i} x1={40 + Math.sin(a) * r1} y1={49 - Math.cos(a) * r1} x2={40 + Math.sin(a) * 22} y2={49 - Math.cos(a) * 22} stroke={i % 3 ? 'rgba(255,170,90,.55)' : '#ffb26b'} strokeWidth={i % 3 ? 1.2 : 2} strokeLinecap="round" />
        })}
        {running && <circle cx="40" cy="49" r={R} fill="none" stroke="#ff7a12" strokeWidth="2.6" strokeLinecap="round" strokeDasharray={L} strokeDashoffset={L * (1 - frac)} transform="rotate(-90 40 49)" opacity=".9" />}
        {!running && <>
          <line x1="40" y1="49" x2={40 + Math.sin((ang * Math.PI) / 180) * 15} y2={49 - Math.cos((ang * Math.PI) / 180) * 15} stroke="#fff" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="40" cy="49" r="2.6" fill="#ff8a1f" stroke="#fff" strokeWidth="1.2" />
        </>}
        {running && <text x="40" y="53.5" textAnchor="middle" className="fab-time">{fmtSec(left)}</text>}
      </svg>
    </button>
  )
}
