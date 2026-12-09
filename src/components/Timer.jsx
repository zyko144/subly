import { useEffect, useState } from 'react'
import { useStore } from '../store'
import { startTimer, pauseTimer, stopTimer, setDuration, adjustPaused, remaining, fmtSec } from '../timer'
import { enablePush, needsInstall } from '../push'
import { StepRing, Icon, Sheet, toast } from './ui'

const PRESETS = [30, 45, 60, 90, 120, 180]

// Rafraîchit l'affichage chaque seconde tant qu'un chrono tourne
export function useTick(active) {
  const [, setT] = useState(0)
  useEffect(() => {
    if (!active) return
    const id = setInterval(() => setT((x) => x + 1), 250)
    return () => clearInterval(id)
  }, [active])
}

export default function TimerSheet({ open, onClose }) {
  const [s] = useStore()
  const tm = s.timer
  const running = !!tm.endAt
  const paused = !running && tm.left != null
  useTick(running)
  const left = remaining(tm)
  const total = running || paused ? tm.total : tm.last

  const adjust = (d) => {
    if (running) { startTimer(s, Math.max(5, left + d)); return }
    if (paused) adjustPaused(d)
    else setDuration(Math.max(5, Math.min(1800, tm.last + d)))
  }
  const notifs = async () => {
    if (needsInstall()) return toast("Ajoute d'abord Grind à l'écran d'accueil")
    const r = await enablePush(s, { reminder: s.push?.reminder ?? false }).catch(() => ({ ok: false }))
    toast(r.ok ? 'Notifs activées' : r.error || 'Notifs refusées')
  }

  return (
    <Sheet open={open} onClose={onClose}>
      <h2 style={{ fontSize: 22, textAlign: 'center' }}>Repos</h2>
      <div style={{ display: 'grid', placeItems: 'center', margin: '18px 0 8px' }}>
        <StepRing ratio={total ? left / total : 0} size={230} stroke={16}>
          <div>
            <div className="num" style={{ fontSize: 56, fontWeight: 700, letterSpacing: '-.03em' }}>{fmtSec(left)}</div>
            <div className="mut" style={{ fontSize: 13 }}>{running ? 'en cours' : paused ? 'en pause' : 'prêt'}</div>
          </div>
        </StepRing>
      </div>

      <div className="row" style={{ justifyContent: 'center', gap: 12, marginBottom: 16 }}>
        <button className="gbtn glass" onClick={() => adjust(-15)} aria-label="Moins 15 secondes">−15</button>
        <button className="gbtn glass" onClick={() => adjust(15)} aria-label="Plus 15 secondes">+15</button>
      </div>

      {!running && !paused && (
        <div className="chips" style={{ justifyContent: 'center', marginBottom: 18 }}>
          {PRESETS.map((p) => <button key={p} className={`chip ${tm.last === p ? 'on' : ''}`} onClick={() => setDuration(p)}>{fmtSec(p)}</button>)}
        </div>
      )}

      {running ? (
        <div className="grid2">
          <button className="btn ghost" onClick={() => pauseTimer(s)}>Pause</button>
          <button className="btn ghost" onClick={() => stopTimer(s)}>Arrêter</button>
        </div>
      ) : paused ? (
        <div className="grid2">
          <button className="btn" onClick={() => startTimer(s, tm.left)}>Reprendre</button>
          <button className="btn ghost" onClick={() => stopTimer(s)}>Arrêter</button>
        </div>
      ) : (
        <button className="btn block" onClick={() => startTimer(s, tm.last)}><Icon n="timer" s={18} /> Lancer {fmtSec(tm.last)}</button>
      )}

      <p className="mut" style={{ fontSize: 12, textAlign: 'center', margin: '14px 0 0' }}>
        {s.push?.enabled ? 'Tu reçois une notif « Repos terminé » même téléphone verrouillé.'
            : <>Pour être prévenu téléphone verrouillé, <button className="o" style={{ textDecoration: 'underline', fontSize: 12 }} onClick={notifs}>active les notifs</button>.</>}
      </p>

    </Sheet>
  )
}
