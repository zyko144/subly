import { useEffect, useRef, useState } from 'react'

const P = {
  search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4',
  drop: 'M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z',
  chart: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
  book: 'M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 19V5M8 7h7',
  camera: 'M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1zM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',
  scale: 'M5 4h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1zM8.5 9a4 4 0 0 1 7 0L12 12z',
  spark: 'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z',
  send: 'M5 12l15-7-6 15-2.5-6.5z',
  hist: 'M3 12a9 9 0 1 0 3-6.7M3 4v4h4M12 7v5l3 2',
  edit: 'M4 20h4L19 9l-4-4L4 16zM14 6l4 4',
  home: 'M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',
  cal: 'M7 3v3M17 3v3M4 8h16M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z',
  pin: 'M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21zM12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
  dumb: 'M6 7v10M3 9v6M18 7v10M21 9v6M6 12h12',
  grid: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0',
  plus: 'M12 5v14M5 12h14',
  check: 'M5 12.5l4.5 4.5L19 7',
  moon: 'M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z',
  fire: 'M12 22c4 0 7-2.8 7-7 0-4.5-4-6.5-4-11-3 2-5 5-5 8-1-1-2-2-2-4-2 2-3 4.5-3 7 0 4.2 3 7 7 7z',
  walk: 'M13 4a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zM10 22l2-7 3 3v6M8 12l2-5 4 1 2 4M10 7l-3 2-1 4',
  chevL: 'M15 6l-6 6 6 6', chevR: 'M9 6l6 6-6 6',
  x: 'M6 6l12 12M18 6L6 18',
  timer: 'M12 8v5l3 2M9 2h6M12 22a8 8 0 1 0 0-16 8 8 0 0 0 0 16z',
  bell: 'M6 8a6 6 0 1 1 12 0c0 7 3 8 3 8H3s3-1 3-8M10 20a2 2 0 0 0 4 0',
  trash: 'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3',
  trophy: 'M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4',
}

export function Icon({ n, s = 22, w = 1.9 }) {
  return (
    <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={w} strokeLinecap="round" strokeLinejoin="round">
      <path d={P[n]} />
    </svg>
  )
}

export function Rings({ values, size = 168, stroke = 16, gap = 4 }) {
  // values: [{ v: 0..n (ratio), c1, c2 }]
  const c = size / 2
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ flex: 'none' }}>
      <defs>
        {values.map((r, i) => (
          <linearGradient key={i} id={`rg${i}${size}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor={r.c1} /><stop offset="1" stopColor={r.c2} />
          </linearGradient>
        ))}
        <filter id={`gl${size}`} x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="3" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
      </defs>
      {values.map((r, i) => {
        const rad = c - stroke / 2 - i * (stroke + gap)
        const L = 2 * Math.PI * rad
        const p = Math.min(r.v, 1)
        return (
          <g key={i} transform={`rotate(-90 ${c} ${c})`}>
            <circle cx={c} cy={c} r={rad} fill="none" stroke={r.c1} strokeOpacity=".16" strokeWidth={stroke} />
            <circle cx={c} cy={c} r={rad} fill="none" stroke={`url(#rg${i}${size})`} strokeWidth={stroke} strokeLinecap="round"
              strokeDasharray={L} strokeDashoffset={L * (1 - p)} filter={`url(#gl${size})`}
              style={{ transition: 'stroke-dashoffset 1.2s cubic-bezier(.2,.9,.3,1)' }} />
            {r.v > 1 && <circle cx={c} cy={c} r={rad} fill="none" stroke={r.c2} strokeWidth={stroke} strokeLinecap="round"
              strokeDasharray={L} strokeDashoffset={L * (1 - (r.v - 1))} opacity=".55" />}
          </g>
        )
      })}
    </svg>
  )
}

export const RING_COLORS = [
  { c1: '#ff4d00', c2: '#ff9a3c' }, // pas
  { c1: '#ffb000', c2: '#ffe08a' }, // kcal
  { c1: '#ff2e63', c2: '#ff8aa8' }, // minutes
]

export function Sheet({ open, onClose, children, locked }) {
  // locked : impossible à fermer en glissant ou en tapant à côté (il faut répondre)
  // Fenêtre du bas : s'ouvre et se ferme en glissant, et se ferme en la tirant vers le bas
  const [show, setShow] = useState(open)
  const [leaving, setLeaving] = useState(false)
  const kept = useRef(children)
  if (open) kept.current = children
  const ref = useRef(null)
  const closeRef = useRef(onClose)
  const lockRef = useRef(locked)
  lockRef.current = locked
  closeRef.current = onClose
  useEffect(() => {
    const sc = ref.current
    if (open) { if (sc) { sc.style.transform = ''; sc.style.transition = '' } setShow(true); setLeaving(false); return }
    if (!show) return
    setLeaving(true)
    // Fenêtre déjà tirée puis relâchée : son animation est coupée, on la fait descendre en transition
    if (sc?.style.transform) { sc.style.transition = 'transform .42s cubic-bezier(.4,0,.2,1)'; sc.style.transform = 'translate(-50%, 110%)' }
    const t = setTimeout(() => { setShow(false); setLeaving(false) }, 420)
    return () => clearTimeout(t)
  }, [open]) // eslint-disable-line

  // Tant qu'une fenêtre est ouverte, la barre du bas glisse et disparaît
  useEffect(() => {
    if (!open) return
    const h = document.documentElement
    h.dataset.sheets = String((+h.dataset.sheets || 0) + 1)
    h.classList.add('sheeton')
    return () => {
      const n = Math.max(0, (+h.dataset.sheets || 0) - 1)
      h.dataset.sheets = String(n)
      if (!n) h.classList.remove('sheeton')
    }
  }, [open])

  // Glisser vers le bas : écouteurs natifs (non passifs) pour bloquer le défilement/rebond pendant qu'on tire
  useEffect(() => {
    const sc = ref.current
    if (!sc) return
    let d = null
    const start = (e) => {
      if (lockRef.current) return
      if (e.target.closest('input, textarea, select, .rng')) { d = null; return }
      d = { y: e.touches[0].clientY, t: Date.now(), dy: 0, on: false, top: sc.scrollTop <= 0 }
    }
    const move = (e) => {
      if (!d) return
      const dy = e.touches[0].clientY - d.y
      if (!d.on) {
        if (!d.top || dy < 6) { if (dy < -6) d = null; return } // on fait défiler le contenu normalement
        d.on = true; d.y = e.touches[0].clientY
        sc.style.setProperty('animation', 'none', 'important')
        sc.style.transition = 'none'
      }
      e.preventDefault()
      d.dy = Math.max(0, e.touches[0].clientY - d.y)
      sc.style.transform = `translate(-50%, ${d.dy}px)`
    }
    const end = () => {
      if (!d || !d.on) { d = null; return }
      const fast = d.dy > 50 && d.dy / (Date.now() - d.t) > 0.5
      sc.style.transition = 'transform .42s cubic-bezier(.22,1,.36,1)'
      if (d.dy > 120 || fast) {
        sc.style.transform = 'translate(-50%, 110%)'
        setLeaving(true)
        setTimeout(() => closeRef.current?.(), 200)
      } else sc.style.transform = 'translate(-50%, 0)'
      d = null
    }
    sc.addEventListener('touchstart', start, { passive: true })
    sc.addEventListener('touchmove', move, { passive: false })
    sc.addEventListener('touchend', end)
    sc.addEventListener('touchcancel', end)
    return () => { sc.removeEventListener('touchstart', start); sc.removeEventListener('touchmove', move); sc.removeEventListener('touchend', end); sc.removeEventListener('touchcancel', end) }
  }, [show])

  if (!show) return null
  return (
    <>
      <div className={`backdrop ${leaving ? 'out' : ''}`} onClick={locked ? undefined : onClose} onTouchMove={(e) => e.preventDefault()} />
      <div ref={ref} className={`sheet ${leaving ? 'out' : ''}`}>
        {!locked && <div className="grab" />}{open ? children : kept.current}
      </div>
    </>
  )
}

export function Toggle({ on, onChange }) {
  return <button className={`toggle ${on ? 'on' : ''}`} onClick={() => onChange(!on)} aria-pressed={on} />
}

let toastFn = null
export function toast(msg) { toastFn?.(msg) }
export function Toaster() {
  const [m, setM] = useState(null)
  useEffect(() => { let t; toastFn = (x) => { clearTimeout(t); setM(x); t = setTimeout(() => setM(null), 2200) }; return () => clearTimeout(t) }, [])
  return m ? <div className="toast">{m}</div> : null
}

export const fmt = (n) => n.toLocaleString('fr-FR')
export const MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre']
export const DOW = ['L', 'M', 'M', 'J', 'V', 'S', 'D']

export function Seg({ tabs, v, set }) {
  return (
    <div className="seg glass">
      {tabs.map(([id, l]) => <button key={id} className={v === id ? 'on' : ''} onClick={() => set(id)}>{l}</button>)}
    </div>
  )
}

export function Header({ sub, title, right }) {
  return (
    <div className="top">
      <div>{sub && <div className="sub">{sub}</div>}<h1>{title}</h1></div>
      {right}
    </div>
  )
}

// Un seul cercle de pas. Au-delà de 100 %, un nouveau tour d'une autre couleur repasse par-dessus.
export const LAP_COLORS = [
  ['#ff5e00', '#ffa040'], // 1er tour : orange
  ['#a82e00', '#e04800'], // 2e tour : orange foncé
  ['#6e1c00', '#a82e00'], // 3e tour : orange brûlé
  ['#4a1200', '#7a2200'], // 4e tour et + : braise
]
export function StepRing({ ratio, size = 180, stroke = 18, children }) {
  const c = size / 2, r = c - stroke / 2 - 4, L = 2 * Math.PI * r
  const lap = Math.floor(Math.max(0, ratio))
  const part = ratio - lap
  const col = (i) => LAP_COLORS[Math.min(i, LAP_COLORS.length - 1)]
  const id = `sr${size}`
  const cur = col(lap), prev = lap > 0 ? col(lap - 1) : null
  return (
    <div style={{ position: 'relative', width: size, height: size, flex: 'none' }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <defs>
          <linearGradient id={`${id}a`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={cur[0]} /><stop offset="1" stopColor={cur[1]} /></linearGradient>
          {prev && <linearGradient id={`${id}b`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={prev[0]} /><stop offset="1" stopColor={prev[1]} /></linearGradient>}
          <filter id={`${id}g`} x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="3.5" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
          <filter id={`${id}s`} x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="0" stdDeviation="2.5" floodColor="#000" floodOpacity=".7" /></filter>
        </defs>
        <g transform={`rotate(-90 ${c} ${c})`}>
          <circle cx={c} cy={c} r={r} fill="none" stroke="#fff" strokeOpacity=".08" strokeWidth={stroke} />
          {prev && <circle cx={c} cy={c} r={r} fill="none" stroke={`url(#${id}b)`} strokeWidth={stroke} filter={`url(#${id}g)`} />}
          {(lap === 0 || part > 0.002) && (
            <circle cx={c} cy={c} r={r} fill="none" stroke={`url(#${id}a)`} strokeWidth={stroke} strokeLinecap="round"
              strokeDasharray={L} strokeDashoffset={L * (1 - (lap === 0 ? Math.min(part, 1) : part))}
              filter={prev ? `url(#${id}s)` : `url(#${id}g)`} style={{ transition: 'stroke-dashoffset 1.2s cubic-bezier(.2,.9,.3,1)' }} />
          )}
        </g>
      </svg>
      <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', textAlign: 'center' }}>{children}</div>
    </div>
  )
}

// Icônes des succès, dessinées dans le style de l'appli (trait + dégradé orange)
const BADGE_PATHS = {
  target: ['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z', 'M12 16.5a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9z', 'M12 12l7-7M16 5h3v3'],
  ten: ['M6 8l2-1.5V17', 'M13 7h4a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1h-4a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1z'],
  medal: ['M8 3l2.5 6M16 3l-2.5 6', 'M12 21a6 6 0 1 0 0-12 6 6 0 0 0 0 12z', 'M12 12.5l1 2 2.2.3-1.6 1.5.4 2.2-2-1-2 1 .4-2.2-1.6-1.5 2.2-.3z'],
  crown: ['M4 17l-1-9 5 4 4-7 4 7 5-4-1 9z', 'M5 20.5h14'],
  flame: ['M12 22c4 0 7-2.8 7-7 0-4.5-4-6.5-4-11-3 2-5 5-5 8-1-1-2-2-2-4-2 2-3 4.5-3 7 0 4.2 3 7 7 7z', 'M12 19a2.5 2.5 0 0 0 2.5-2.5c0-1.8-2.5-3.5-2.5-3.5s-2.5 1.7-2.5 3.5A2.5 2.5 0 0 0 12 19z'],
  comet: ['M15 15.5a4 4 0 1 0 0-.01', 'M12 12L3 3M13.5 9.5L7 3M9.5 13.5L3 7'],
  shoe: ['M3 16v-4l4-6 3 2c1 2 3 3 6 3.5 3 .5 5 1.5 5 3.5v1H3z', 'M3 19h18', 'M8 9.5l1.5 1M10 8l1.5 1'],
  rocket: ['M12 15l-3-3c1.5-4.5 4.5-8 10-9-1 5.5-4.5 8.5-9 10z', 'M9 12l-4 .5L3 15l4 .5M12 15l-.5 4L9 21l-.5-4', 'M15.5 9.5a1 1 0 1 0 0-.01', 'M5 19c0-1.5 1-2.5 2.5-2.5'],
  pin: ['M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z', 'M9.5 9.5l2 2 3.5-3.5'],
  weight: ['M7 8h10l2.5 12h-15z', 'M9.5 8a2.5 2.5 0 1 1 5 0', 'M10 14h4'],
  drop: ['M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z', 'M9.5 14.5a2.5 2.5 0 0 0 2.5 2.5'],
}

export function BadgeIcon({ n, on, s = 30 }) {
  const id = `bg-${n}`
  return (
    <div className={`bico ${on ? 'on' : ''}`}>
      <svg width={s} height={s} viewBox="0 0 24 24" fill="none" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <defs><linearGradient id={id} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ffb547" /><stop offset="1" stopColor="#ff5e00" /></linearGradient></defs>
        {(BADGE_PATHS[n] || BADGE_PATHS.target).map((d, i) => <path key={i} d={d} stroke={on ? `url(#${id})` : 'rgba(255,255,255,.35)'} />)}
      </svg>
    </div>
  )
}
