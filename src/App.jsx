import { useEffect, useState } from 'react'
import Home from './components/Home'
import Gym, { ArrivalSheet } from './components/Gym'
import Calendar from './components/Calendar'
import Workouts from './components/Workouts'
import Widgets from './components/Widgets'
import Profile from './components/Profile'
import { Icon, Toaster } from './components/ui'

const TABS = [
  ['home', 'Accueil', 'home'],
  ['calendar', 'Calendrier', 'cal'],
  ['workouts', 'Séances', 'dumb'],
  ['gym', 'Salle', 'pin'],
  ['profile', 'Profil', 'user'],
]

export default function App() {
  const initial = new URLSearchParams(location.search).get('tab') || 'home'
  const [tab, setTab] = useState(initial)
  const [arrive, setArrive] = useState(new URLSearchParams(location.search).has('arrive'))
  useEffect(() => { window.scrollTo(0, 0) }, [tab])

  const screens = {
    home: <Home go={setTab} />, calendar: <Calendar />, workouts: <Workouts />,
    gym: <Gym onArrive={() => setArrive(true)} />, widgets: <Widgets />, profile: <Profile />,
  }

  return (
    <div className="app">
      <div className="bg"><i /><i /><i /><i /></div>
      <Toaster />
      {screens[tab]}
      <ArrivalSheet open={arrive} onClose={() => setArrive(false)} />
      <nav className="nav">
        <div className="nav-in">
          {TABS.map(([id, label, ic]) => (
            <button key={id} className={tab === id || (id === 'home' && tab === 'widgets') ? 'on' : ''} onClick={() => setTab(id)}>
              <Icon n={ic} s={22} />{label}
            </button>
          ))}
        </div>
      </nav>
    </div>
  )
}
