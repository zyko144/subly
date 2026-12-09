import { useEffect, useState } from 'react'
import Home from './components/Home'
import { ArrivalSheet } from './components/Gym'
import Calendar from './components/Calendar'
import Progress from './components/Progress'
import Profile from './components/Profile'
import Onboarding from './components/Onboarding'
import { Icon, Toaster } from './components/ui'
import { useStore, setState, dkey } from './store'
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

  // Heure ou programme modifiés : on prévient le serveur des notifs
  useEffect(() => { syncPush(s) }, [s.profile.gymTime, s.profile.duration, JSON.stringify(s.weekTemplate)]) // eslint-disable-line

  const go = (tab, sub) => setNav({ tab, sub })
  const onArrive = () => setArrive(true)
  const bg = <div className="bg"><i /><i /><i /><i /></div>

  if (!s.onboarded && !q.has('skip')) return <>{bg}<Onboarding /></>

  const screens = {
    home: <Home go={go} />,
    calendar: <Calendar />,
    progress: <Progress initial={nav.sub} />,
    profile: <Profile initial={nav.sub} onArrive={onArrive} />,
  }

  return (
    <div className="app">
      {bg}
      <Toaster />
      <div key={nav.tab + (nav.sub || '')}>{screens[nav.tab] || screens.home}</div>
      <ArrivalSheet open={arrive} onClose={() => setArrive(false)} />
      <nav className="nav">
        <div className="nav-in">
          {TABS.map(([id, label, ic]) => (
            <button key={id} className={nav.tab === id ? 'on' : ''} onClick={() => go(id)}>
              <Icon n={ic} s={22} />{label}
            </button>
          ))}
        </div>
      </nav>
    </div>
  )
}
