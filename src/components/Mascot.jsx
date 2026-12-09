// Mascotte de Coach Grind : un kettlebell orange avec un bandeau de sport
// mood : 'happy' (par défaut), 'think' (il écrit), 'cheer' (bras levés), 'sad' (déçu)
export default function Mascot({ size = 120, mood = 'happy', still = false }) {
  const id = `m${size}${mood}`
  const cheer = mood === 'cheer'
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" className={`mascot ${still ? '' : 'live'} ${mood}`} role="img" aria-label="Coach Grind">
      <defs>
        <radialGradient id={`${id}b`} cx="38%" cy="32%" r="75%">
          <stop offset="0" stopColor="#ffc884" /><stop offset=".35" stopColor="#ff8a1f" /><stop offset=".72" stopColor="#ff5e00" /><stop offset="1" stopColor="#c23a00" />
        </radialGradient>
        <linearGradient id={`${id}h`} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#ff9d3d" /><stop offset="1" stopColor="#d64600" /></linearGradient>
      </defs>

      <ellipse cx="60" cy="113" rx="30" ry="4.5" fill="rgba(0,0,0,.35)" className="m-shadow" />
      <g className="m-body">
        {/* poignée */}
        <path d="M38 50 C36 20, 84 20, 82 50" fill="none" stroke={`url(#${id}h)`} strokeWidth="12" strokeLinecap="round" />
        <path d="M41 46 C41 26, 79 26, 79 46" fill="none" stroke="rgba(255,255,255,.25)" strokeWidth="2.5" strokeLinecap="round" />

        {/* bras */}
        {cheer ? (
          <>
            <path d="M27 72 C16 64, 14 52, 18 44" fill="none" stroke="#e85200" strokeWidth="8" strokeLinecap="round" />
            <circle cx="18" cy="41" r="6" fill="#ff8a1f" />
            <path d="M93 72 C104 64, 106 52, 102 44" fill="none" stroke="#e85200" strokeWidth="8" strokeLinecap="round" />
            <circle cx="102" cy="41" r="6" fill="#ff8a1f" />
          </>
        ) : (
          <>
            <path d="M25 78 C14 78, 12 66, 18 60" fill="none" stroke="#e85200" strokeWidth="8" strokeLinecap="round" />
            <circle cx="19" cy="58" r="6" fill="#ff8a1f" />
            <path d="M95 78 C106 78, 108 66, 102 60" fill="none" stroke="#e85200" strokeWidth="8" strokeLinecap="round" className="m-arm" />
            <circle cx="101" cy="58" r="6" fill="#ff8a1f" className="m-arm" />
          </>
        )}

        {/* corps */}
        <rect x="40" y="100" width="40" height="8" rx="4" fill="#a83300" />
        <circle cx="60" cy="72" r="36" fill={`url(#${id}b)`} />
        <ellipse cx="46" cy="52" rx="13" ry="7" fill="rgba(255,255,255,.3)" transform="rotate(-25 46 52)" />

        {/* bandeau */}
        <path d="M25.5 60 Q60 48 94.5 60 L95.5 68 Q60 56 24.5 68 Z" fill="#160800" />
        <path d="M26 63.5 Q60 52 94 63.5" fill="none" stroke="#ffb26b" strokeWidth="1.6" />
        <path d="M94 62 l9 -4 -3 7 4 5 -9 -2 Z" fill="#160800" />

        {/* yeux */}
        <g className="m-eyes">
          <ellipse cx="48" cy="77" rx="6.5" ry={mood === 'think' ? 3 : 7.5} fill="#fff" />
          <ellipse cx="72" cy="77" rx="6.5" ry={mood === 'think' ? 3 : 7.5} fill="#fff" />
          {mood !== 'think' && <>
            <circle cx="49.5" cy="78" r="3.6" fill="#160800" /><circle cx="73.5" cy="78" r="3.6" fill="#160800" />
            <circle cx="51" cy="76.3" r="1.3" fill="#fff" /><circle cx="75" cy="76.3" r="1.3" fill="#fff" />
          </>}
        </g>
        {/* sourcils */}
        <path d={mood === 'sad' ? 'M42 66.5 Q48 66 54 69.5' : 'M42 68.5 Q48 65.5 54 68.5'} fill="none" stroke="#160800" strokeWidth="2.6" strokeLinecap="round" transform={mood === 'sad' ? 'rotate(-12 48 68)' : undefined} />
        <path d={mood === 'sad' ? 'M66 69.5 Q72 66 78 66.5' : 'M66 68.5 Q72 65.5 78 68.5'} fill="none" stroke="#160800" strokeWidth="2.6" strokeLinecap="round" transform={mood === 'sad' ? 'rotate(12 72 68)' : undefined} />
        {/* joues */}
        <ellipse cx="39" cy="88" rx="5" ry="3" fill="rgba(255,60,60,.35)" />
        <ellipse cx="81" cy="88" rx="5" ry="3" fill="rgba(255,60,60,.35)" />
        {/* bouche */}
        {mood === 'sad'
          ? <><path d="M52 94 Q60 87 68 94" fill="none" stroke="#160800" strokeWidth="2.8" strokeLinecap="round" /><path d="M43 84 q-2 5 0 7 q3 0 2 -7 z" fill="#7cc4ff" /></>
          : mood === 'think'
          ? <path d="M54 91 Q60 89 66 91" fill="none" stroke="#160800" strokeWidth="2.6" strokeLinecap="round" />
          : <><path d="M51 88 Q60 99 69 88 Z" fill="#160800" /><path d="M55 92.5 Q60 96 65 92.5 Q60 90.5 55 92.5" fill="#ff6b6b" /></>}
      </g>
    </svg>
  )
}
