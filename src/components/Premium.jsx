import { useState } from 'react'
import { useStore, setState, isPremium, PRICES, FREE_COACH, streak, parseKey, dkey, addDays } from '../store'
import { shareInvite, redeemCode, inviteLink } from '../premium'
import { Sheet, Icon, toast } from './ui'
import Mascot from './Mascot'

const FEATURES = [
  ['spark', 'Coach Grind illimité', `Pose-lui toutes tes questions. Sans Grind+ : ${FREE_COACH} messages par jour.`],
  ['fire', '« J\'ai la flemme » illimité', 'Une mini-séance de 20 min dès que t\'as pas envie.'],
  ['moon', 'Jokers de série', '2 par mois : tu rates un jour, ta série tient.'],
  ['chart', 'Mes stats', 'Meilleure série, séances par mois, ton jour le plus fort.'],
  ['scale', 'Suivi de ton poids', 'Ta courbe, ta tendance et combien il te reste avant ton objectif.'],
]
const WHY = {
  coach: 'Tu as utilisé tes messages gratuits du jour.',
  joker: 'Les jokers de série sont réservés à Grind+.',
  stats: 'Tes stats détaillées sont réservées à Grind+.',
  weight: 'Le suivi du poids est réservé à Grind+.',
}

// Bloc parrainage : 1 pote = 1 semaine offerte, 2 potes = 1 mois en plus
export function InviteCard() {
  const [s] = useStore()
  const m = s.member || {}
  const n = Math.min(2, m.invites || 0)
  const share = async () => {
    if (!m.code) return toast('Connexion en cours, réessaie dans un instant')
    const r = await shareInvite(m.code)
    if (r === 'copied') toast('Lien copié, envoie-le à un pote')
    else if (r === 'fail') toast(`Ton lien : ${inviteLink(m.code)}`)
  }
  return (
    <div className="card invite">
      <div className="row" style={{ gap: 12, alignItems: 'flex-start' }}>
        <span className="inv-ico">🎁</span>
        <div style={{ flex: 1 }}>
          <div style={{ fontWeight: 700, fontSize: 17 }}>Invite tes potes, gagne Grind+</div>
          <div className="mut" style={{ fontSize: 13, marginTop: 2, lineHeight: 1.45 }}>1er pote : <b style={{ color: 'var(--txt)' }}>1 semaine offerte</b>. 2e pote : <b style={{ color: 'var(--txt)' }}>1 mois offert</b>. Et ton pote gagne 7 jours lui aussi.</div>
        </div>
      </div>
      <div className="inv-steps">
        {[['1 semaine', 1], ['1 mois', 2]].map(([l, i]) => (
          <div key={i} className={`inv-step ${n >= i ? 'on' : ''}`}><span>{n >= i ? '✓' : i}</span>{l}</div>
        ))}
      </div>
      <div className="inv-code"><span className="mut" style={{ fontSize: 12 }}>Ton code</span><b className="mono">{m.code || '······'}</b></div>
      <button className="btn block" onClick={share}><Icon n="send" s={18} /> Inviter un pote</button>
      {!m.referred && <HaveCode />}
    </div>
  )
}

function HaveCode() {
  const [open, setOpen] = useState(false), [v, setV] = useState(''), [busy, setBusy] = useState(false)
  if (!open) return <button className="link" onClick={() => setOpen(true)}>Un pote t'a invité ? Entre son code</button>
  const go = async () => { setBusy(true); const r = await redeemCode(v); setBusy(false); toast(r.ok ? 'Code validé : 7 jours de Grind+ offerts 🎁' : r.error); if (r.ok) setOpen(false) }
  return (
    <div className="row" style={{ marginTop: 12, gap: 8 }}>
      <input className="mono" maxLength={6} placeholder="CODE" value={v} onChange={(e) => setV(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))} style={{ letterSpacing: 4, textAlign: 'center' }} />
      <button className="btn ghost sm" style={{ height: 46 }} disabled={v.length !== 6 || busy} onClick={go}>{busy ? '…' : 'Valider'}</button>
    </div>
  )
}

export default function Paywall() {
  const [s] = useStore()
  const [plan, setPlan] = useState('year')
  const open = !!s.paywall
  const close = () => setState((x) => ({ ...x, paywall: null }))
  const prem = isPremium(s)
  const until = prem ? new Date(s.member.premiumUntil).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' }) : null
  const buy = () => toast('Le paiement arrive à la sortie de l\'appli. En attendant, invite des potes pour l\'avoir gratuit 🎁')
  return (
    <Sheet open={open} onClose={close}>
      <div className="pw">
        <div className="pw-head">
          <Mascot size={92} mood="cheer" />
          <div className="pw-title">Grind<span>+</span></div>
          <div className="mut" style={{ fontSize: 14 }}>{prem ? `Actif jusqu'au ${until} 🔥` : (WHY[s.paywall] || 'Pour ceux qui y vont même quand ils ont pas envie.')}</div>
        </div>
        <div className="pw-list">
          {FEATURES.map(([ic, t, d]) => (
            <div key={t} className="pw-f"><span className="sico"><Icon n={ic} s={18} /></span><div><b>{t}</b><div className="mut" style={{ fontSize: 13 }}>{d}</div></div></div>
          ))}
        </div>
        {!prem && (
          <>
            <div className="pw-plans">
              <button className={`pw-plan ${plan === 'year' ? 'on' : ''}`} onClick={() => setPlan('year')}>
                <span className="pw-badge">-37 %</span>
                <div className="mut" style={{ fontSize: 13 }}>Annuel</div>
                <div className="pw-price">{PRICES.year}<small>/an</small></div>
                <div className="mut" style={{ fontSize: 12 }}>soit {PRICES.yearPerMonth}/mois</div>
              </button>
              <button className={`pw-plan ${plan === 'month' ? 'on' : ''}`} onClick={() => setPlan('month')}>
                <div className="mut" style={{ fontSize: 13 }}>Mensuel</div>
                <div className="pw-price">{PRICES.month}<small>/mois</small></div>
                <div className="mut" style={{ fontSize: 12 }}>sans engagement</div>
              </button>
            </div>
            <button className="btn white block" onClick={buy}>Passer à Grind+</button>
            <div className="mut" style={{ fontSize: 12, textAlign: 'center', margin: '10px 0 18px' }}>Annulable à tout moment</div>
            <div className="pw-or"><span>ou gratuitement</span></div>
          </>
        )}
        <InviteCard />
      </div>
    </Sheet>
  )
}

// Statistiques détaillées (Grind+)
export function Stats() {
  const [s] = useStore()
  const keys = Object.keys(s.done).sort()
  const total = keys.length
  // meilleure série (jours consécutifs avec séance ou repos déclaré)
  let best = 0, cur = 0
  if (total) for (let d = parseKey(keys[0]), end = new Date(); d <= end; d = addDays(d, 1)) { const k = dkey(d), r = s.plan[k]; if (s.done[k]) best = Math.max(best, ++cur); else if (!(r?.type === 'rest' || r?.type === 'pause' || (!r && s.weekTemplate[d.getDay()] === 'rest'))) cur = 0 }
  best = Math.max(best, streak(s))
  const days = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'], byDay = Array(7).fill(0)
  keys.forEach((k) => byDay[parseKey(k).getDay()]++)
  const fav = total ? days[byDay.indexOf(Math.max(...byDay))] : '—'
  const months = [...Array(6)].map((_, i) => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - 5 + i); const m = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; return [d.toLocaleDateString('fr-FR', { month: 'short' }).replace('.', ''), keys.filter((k) => k.startsWith(m)).length] })
  const mx = Math.max(1, ...months.map((m) => m[1]))
  const labels = {}; keys.forEach((k) => { const l = s.done[k].label; labels[l] = (labels[l] || 0) + 1 })
  const top = Object.entries(labels).sort((a, b) => b[1] - a[1]).slice(0, 3)
  return (
    <>
      <div className="card summary">
        <div><b className="num">{total}</b><span>séances</span></div>
        <div><b className="num">{best}</b><span>meilleure série</span></div>
        <div><b className="num">{streak(s)}</b><span>série actuelle</span></div>
      </div>
      <div className="sec">6 derniers mois</div>
      <div className="card">
        <div className="bars">{months.map(([l, n], i) => <div key={i}><i className={n ? 'hit' : ''} style={{ height: `${(n / mx) * 100}%` }} /><span>{l}</span></div>)}</div>
      </div>
      <div className="sec">Ton profil d'athlète</div>
      <div className="card list">
        <div className="srow"><span className="sico"><Icon n="cal" s={18} /></span><span className="sl">Ton jour le plus fort</span><span className="sv" style={{ textTransform: 'capitalize' }}>{fav}</span></div>
        {top.map(([l, n]) => <div key={l} className="srow"><span className="sico"><Icon n="dumb" s={18} /></span><span className="sl">{l}</span><span className="sv">{n} fois</span></div>)}
      </div>
    </>
  )
}

// Suivi du poids (Grind+) : pesées, courbe, tendance, distance à l'objectif
export function Weight() {
  const [s] = useStore()
  const [kg, setKg] = useState(s.weights.at(-1)?.kg || s.profile.weight)
  const W = [...s.weights].sort((a, b) => a.date.localeCompare(b.date))
  const target = s.profile.targetWeight, last = W.at(-1)?.kg, first = W[0]?.kg
  const save = () => {
    const v = Math.round(Number(kg) * 10) / 10
    if (!(v > 25 && v < 300)) return toast('Poids invalide')
    setState((x) => ({ ...x, weights: [...x.weights.filter((w) => w.date !== dkey()), { date: dkey(), kg: v }].sort((a, b) => a.date.localeCompare(b.date)), profile: { ...x.profile, weight: v } }))
    toast('Pesée enregistrée')
  }
  // tendance sur ~30 jours
  const ago = W.filter((w) => (Date.now() - parseKey(w.date)) / 864e5 <= 31)
  const trend = ago.length >= 2 ? Math.round((ago.at(-1).kg - ago[0].kg) * 10) / 10 : null
  const left = last != null && target ? Math.round((last - target) * 10) / 10 : null
  // courbe
  const pts = W.slice(-20), w = 320, h = 140
  const vals = [...pts.map((p) => p.kg), target].filter(Boolean), mn = Math.min(...vals) - 1, mx = Math.max(...vals) + 1
  const X = (i) => (pts.length < 2 ? w / 2 : 14 + (i * (w - 28)) / (pts.length - 1)), Y = (v) => h - 12 - ((v - mn) / (mx - mn || 1)) * (h - 24)
  const path = pts.map((p, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)} ${Y(p.kg).toFixed(1)}`).join(' ')
  return (
    <>
      <div className="card summary">
        <div><b className="num">{last ?? '—'}</b><span>kg actuel</span></div>
        <div><b className="num">{trend == null ? '—' : (trend > 0 ? '+' : '') + trend}</b><span>kg sur 30 j</span></div>
        <div><b className="num">{left == null ? '—' : Math.abs(left)}</b><span>{left == null ? 'objectif' : left > 0 ? 'kg à perdre' : left < 0 ? 'kg à prendre' : 'objectif atteint'}</span></div>
      </div>
      <div className="card">
        {pts.length >= 2 ? (
          <svg viewBox={`0 0 ${w} ${h}`} width="100%" style={{ display: 'block' }}>
            {target && <><line x1="0" x2={w} y1={Y(target)} y2={Y(target)} stroke="rgba(255,255,255,.25)" strokeDasharray="4 5" /><text x={w - 4} y={Y(target) - 6} textAnchor="end" fontSize="11" fill="#8b8790">objectif {target} kg</text></>}
            <path d={path} fill="none" stroke="var(--o1)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
            {pts.map((p, i) => <circle key={p.date} cx={X(i)} cy={Y(p.kg)} r={i === pts.length - 1 ? 5 : 3} fill={i === pts.length - 1 ? 'var(--o2)' : 'var(--o1)'} />)}
          </svg>
        ) : <div className="mut" style={{ fontSize: 14, textAlign: 'center', padding: '20px 0' }}>Ajoute au moins 2 pesées pour voir ta courbe.</div>}
        {first != null && last != null && W.length >= 2 && <div className="mut" style={{ fontSize: 13, textAlign: 'center', marginTop: 8 }}>Depuis le début : {(last - first > 0 ? '+' : '') + (Math.round((last - first) * 10) / 10)} kg</div>}
      </div>
      <div className="sec">Pesée du jour</div>
      <div className="card row" style={{ gap: 10 }}>
        <input type="number" inputMode="decimal" step="0.1" value={kg} onChange={(e) => setKg(e.target.value)} style={{ fontSize: 22, fontWeight: 700, textAlign: 'center' }} />
        <span className="mut">kg</span>
        <button className="btn" onClick={save}>Enregistrer</button>
      </div>
      <p className="mut" style={{ fontSize: 12, textAlign: 'center' }}>Conseil : pèse-toi le matin, à jeun, une fois par semaine.</p>
    </>
  )
}
