import { useEffect, useState } from 'react'
import { useStore, setState, dkey } from '../store'
import { flemmeRisk, loadWeather } from '../risk'
import { Sheet, toast } from './ui'
import Mascot from './Mascot'

/* ---------- La négociation : « Pas 1h ? Ok, 30 min ? » ---------- */
// Chaque refus fait baisser la barre, jusqu'à « juste aller à la salle ». Y aller, ça compte.
export function NegotiateSheet({ open, onClose, onCoach }) {
  const [s] = useStore()
  const [step, setStep] = useState(0)
  useEffect(() => { if (open) setStep(0) }, [open])
  const full = Math.max(20, s.profile.duration || 60)
  const half = Math.max(15, Math.round(full / 2 / 5) * 5)
  const fmt = (m) => (m >= 60 ? `${Math.floor(m / 60)}h${m % 60 ? String(m % 60).padStart(2, '0') : ''}` : `${m} min`)
  const offers = [
    { m: half, ask: `Pas ${fmt(full)} aujourd'hui ? Ok. Et ${fmt(half)} ?`, sub: 'La moitié, c\'est déjà énorme par rapport à zéro.' },
    { m: 15, ask: 'Toujours pas ? Allez : 15 min.', sub: 'Échauffement + 2 exos. Personne n\'a jamais regretté 15 min.' },
    { m: 0, ask: 'Ok. Juste aller à la salle, et tu peux repartir direct.', sub: 'Ça compte quand même pour ta série. Le plus dur, c\'est de passer la porte.' },
  ]
  const deal = (m) => {
    setState((st) => ({ ...st, deal: { day: dkey(), min: m, at: Date.now() } }))
    navigator.vibrate?.([20, 40, 20])
    toast(m ? `Deal : ${fmt(m)} 🤝` : 'Deal : tu passes la porte 🤝')
    onClose()
  }
  const o = offers[step]
  return (
    <Sheet open={open} onClose={onClose}>
      <div className="nego">
        {o ? (
          <>
            <Mascot size={92} mood={step < 2 ? 'think' : 'cheer'} />
            <div className="nego-steps">{offers.map((_, i) => <i key={i} className={i <= step ? 'on' : ''} />)}</div>
            <div className="nego-ask">{o.ask}</div>
            <div className="mut nego-sub">{o.sub}</div>
            <button className="btn block" style={{ marginTop: 20 }} onClick={() => deal(o.m)}>{o.m ? `Deal, ${fmt(o.m)} 🤝` : 'Deal, j\'y vais juste 🚪'}</button>
            <button className="btn ghost block" style={{ marginTop: 10 }} onClick={() => setStep(step + 1)}>{step < 2 ? 'Même pas' : 'Non, vraiment pas'}</button>
          </>
        ) : (
          <>
            <Mascot size={92} mood="sad" />
            <div className="nego-ask">Ok, pas aujourd'hui.</div>
            <div className="mut nego-sub">Ça arrive. Parle au coach 1 minute avant de lâcher, ou repose-toi vraiment et on se rattrape.</div>
            <button className="btn block" style={{ marginTop: 20 }} onClick={() => { onClose(); onCoach() }}>Parler au coach</button>
            <button className="btn ghost block" style={{ marginTop: 10 }} onClick={onClose}>Fermer</button>
          </>
        )}
      </div>
    </Sheet>
  )
}

// Rappel du deal sur l'accueil
export function DealBanner({ s }) {
  const d = s.deal
  if (!d || d.day !== dkey() || s.done[dkey()]) return null
  return (
    <div className="deal">
      <span>🤝</span>
      <div style={{ flex: 1 }}>
        <b>{d.min ? `Deal : ${d.min >= 60 ? '1h' : d.min + ' min'}` : 'Deal : tu passes la porte'}</b>
        <div className="mut" style={{ fontSize: 12.5 }}>Une fois à la salle, c'est gagné. Valide en arrivant.</div>
      </div>
    </div>
  )
}

/* ---------- Grind sent ta flemme arriver ---------- */
export function RiskCard({ s, onNegotiate }) {
  const [, force] = useState(0)
  useEffect(() => { loadWeather().then(() => force((x) => x + 1)) }, [])
  const r = flemmeRisk(s)
  if (!r || r.score < 50) return null
  const k = dkey()
  const [h, m] = (s.profile.gymTime || '18:00').split(':').map(Number)
  const now = new Date()
  if (now.getHours() * 60 + now.getMinutes() > h * 60 + (m || 0) + 120) return null // l'heure est passée
  const lvl = r.score >= 75 ? 'high' : 'mid'
  return (
    <div className={`risk ${lvl}`}>
      <div className="row between">
        <div className="risk-t">⚠️ Risque de flemme aujourd'hui</div>
        <div className="risk-n">{r.score}%</div>
      </div>
      <div className="risk-bar"><i style={{ width: `${r.score}%` }} /></div>
      {r.reasons.length > 0 && <div className="risk-why">{r.reasons.map((x) => <span key={x}>{x}</span>)}</div>}
      <div className="mut" style={{ fontSize: 13, marginTop: 10 }}>C'est typiquement le genre de jour où tu lâches. Anticipe maintenant.</div>
      <div className="row" style={{ gap: 8, marginTop: 12 }}>
        {s.bagReady === k
          ? <button className="btn ghost sm" disabled>Sac prêt ✓</button>
          : <button className="btn sm" onClick={() => { setState((st) => ({ ...st, bagReady: k })); navigator.vibrate?.(20); toast('Sac prêt 🎒 Le plus dur est fait') }}>🎒 Sac prêt</button>}
        {s.deal?.day !== k && <button className="btn ghost sm" onClick={onNegotiate}>Négocier maintenant</button>}
      </div>
    </div>
  )
}
