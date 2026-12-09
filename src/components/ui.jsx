import { useEffect, useState } from 'react'

const P = {
  search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4',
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

export function Sheet({ open, onClose, children }) {
  if (!open) return null
  return (
    <>
      <div className="backdrop" onClick={onClose} />
      <div className="sheet"><div className="grab" />{children}</div>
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
  useEffect(() => { toastFn = (x) => { setM(x); setTimeout(() => setM(null), 2200) } }, [])
  return m ? <div className="toast">{m}</div> : null
}

export const fmt = (n) => n.toLocaleString('fr-FR')
export const MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre']
export const DOW = ['L', 'M', 'M', 'J', 'V', 'S', 'D']
