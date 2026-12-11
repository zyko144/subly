import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useStore, setState } from '../store'
import { yearStats, tonFun, MONTHS, MONTHS_FULL } from '../wrapped'
import { fmtKg, fmtSet } from '../lifts'
import Mascot from './Mascot'
import { toast } from './ui'

const DUR = 5200
const nf = (n) => Math.round(n).toLocaleString('fr-FR')

// Chiffre qui défile jusqu'à sa valeur
function Count({ to, dec = 0, delay = 250 }) {
  const [v, setV] = useState(0)
  useEffect(() => {
    let raf, t0
    const tick = (t) => { t0 ??= t + delay; const p = Math.min(1, Math.max(0, (t - t0) / 1100)); setV(to * (1 - Math.pow(1 - p, 3))); if (p < 1) raf = requestAnimationFrame(tick) }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [to, delay])
  return <>{dec ? v.toFixed(dec).replace('.', ',') : nf(v)}</>
}

function slides(st, name) {
  const out = []
  out.push({ bg: 'w-bg0', body: (
    <div className="w-center">
      <div className="w-kicker w-in" style={{ '--d': '.1s' }}>Grind Wrapped</div>
      <div className="w-year w-in" style={{ '--d': '.25s' }}>{st.year}</div>
      <div className="w-in" style={{ '--d': '.55s' }}><Mascot size={120} mood="cheer" /></div>
      <div className="w-sub w-in" style={{ '--d': '.8s' }}>{name ? `${name}, voilà` : 'Voilà'} ton année à la salle.</div>
    </div>
  ) })
  out.push({ bg: 'w-bg1', body: (
    <div className="w-center">
      <div className="w-kicker w-in">Cette année, t'es allé à la salle</div>
      <div className="w-huge w-in" style={{ '--d': '.15s' }}><Count to={st.sessions} /></div>
      <div className="w-big w-in" style={{ '--d': '.3s' }}>fois</div>
      <div className="w-sub w-in" style={{ '--d': '1.2s' }}>Ça fait <b>{nf(st.minutes / 60)} heures</b> d'entraînement.<br />{st.weeksActive} semaines sur 52 où t'as pas lâché.</div>
    </div>
  ) })
  if (st.bestStreak > 1) out.push({ bg: 'w-bg2', body: (
    <div className="w-center">
      <div className="w-kicker w-in">Ta plus longue série</div>
      <div className="w-in" style={{ '--d': '.1s' }}><div className="w-fire">🔥</div></div>
      <div className="w-huge w-in" style={{ '--d': '.2s' }}><Count to={st.bestStreak} /></div>
      <div className="w-big w-in" style={{ '--d': '.35s' }}>jours d'affilée</div>
      {st.streakEnd && <div className="w-sub w-in" style={{ '--d': '1.1s' }}>Jusqu'au {new Date(st.streakEnd).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}. Personne t'a arrêté.</div>}
    </div>
  ) })
  const max = Math.max(...st.byMonth, 1)
  out.push({ bg: 'w-bg3', body: (
    <div className="w-col">
      <div className="w-kicker w-in">Ton mois le plus fort</div>
      <div className="w-big w-in" style={{ '--d': '.15s', textTransform: 'capitalize' }}>{MONTHS_FULL[st.topMonth]}</div>
      <div className="w-sub w-in" style={{ '--d': '.3s', marginTop: 4 }}>{st.byMonth[st.topMonth]} séances en un mois.</div>
      <div className="w-bars">
        {st.byMonth.map((n, i) => (
          <div key={i} className={`w-bar ${i === st.topMonth ? 'top' : ''}`}>
            <i style={{ height: `${(n / max) * 100}%`, '--d': `${0.5 + i * 0.06}s` }}><em>{n || ''}</em></i>
            <span>{MONTHS[i].slice(0, 1).toUpperCase()}</span>
          </div>
        ))}
      </div>
    </div>
  ) })
  out.push({ bg: 'w-bg4', body: (
    <div className="w-center">
      <div className="w-kicker w-in">Ton jour préféré</div>
      <div className="w-big w-in" style={{ '--d': '.15s', fontSize: 64 }}>Le {st.topDay}</div>
      <div className="w-sub w-in" style={{ '--d': '.4s' }}>{st.topDayN} séances le {st.topDay}{st.avgHour != null ? <>, en général vers <b>{Math.round(st.avgHour)}h</b></> : ''}.</div>
      {st.fav && <div className="w-chip w-in" style={{ '--d': '1s' }}>Séance n°1 : <b>{st.fav[0]}</b> × {st.fav[1]}</div>}
    </div>
  ) })
  if (st.tonnage > 0) {
    const f = tonFun(st.tonnage)
    out.push({ bg: 'w-bg5', body: (
      <div className="w-center">
        <div className="w-kicker w-in">T'as soulevé au total</div>
        <div className="w-huge w-in" style={{ '--d': '.15s' }}><Count to={st.tonnage / 1000} dec={st.tonnage < 100000 ? 1 : 0} /></div>
        <div className="w-big w-in" style={{ '--d': '.3s' }}>tonnes</div>
        <div className="w-emo w-in" style={{ '--d': '1s' }}>{f.e.repeat(Math.min(5, Math.max(1, Math.round(f.n))))}</div>
        <div className="w-sub w-in" style={{ '--d': '1.2s' }}>L'équivalent de <b>{String(f.n).replace('.', ',')} {f.w}</b>.<br />{nf(st.sets)} séries · {nf(st.reps)} répétitions · {st.prs} records 🏆</div>
      </div>
    ) })
  }
  if (st.growth.length) out.push({ bg: 'w-bg6', body: (
    <div className="w-col">
      <div className="w-kicker w-in">Là où t'as le plus progressé</div>
      {st.growth.map((g, i) => (
        <div key={g.name} className="w-grow w-in" style={{ '--d': `${0.2 + i * 0.35}s` }}>
          <div className="w-grow-n">{i + 1}</div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <b>{g.name}</b>
            <small>{fmtSet(g.first)} → {fmtSet(g.last)}</small>
          </div>
          <div className="w-grow-p">+{g.pct}%</div>
        </div>
      ))}
    </div>
  ) })
  if (st.steps > 50000) out.push({ bg: 'w-bg7', body: (
    <div className="w-center">
      <div className="w-kicker w-in">Et en dehors de la salle</div>
      <div className="w-huge w-in" style={{ '--d': '.15s', fontSize: st.steps >= 1e6 ? 96 : 110 }}><Count to={st.steps >= 1e6 ? st.steps / 1e6 : st.steps / 1000} dec={1} /></div>
      <div className="w-big w-in" style={{ '--d': '.3s' }}>{st.steps >= 1e6 ? 'millions de pas' : 'mille pas'}</div>
      <div className="w-sub w-in" style={{ '--d': '1.1s' }}>Environ <b>{nf(st.steps * 0.00075)} km</b> à pied. {st.steps * 0.00075 > 900 ? 'Paris → Marseille, aller simple.' : st.steps * 0.00075 > 280 ? 'Dunkerque → Paris, à pied.' : ''}</div>
    </div>
  ) })
  out.push({ bg: 'w-bg8', body: (
    <div className="w-center">
      <div className="w-kicker w-in">Ton profil {st.year}</div>
      <div className="w-in" style={{ '--d': '.15s' }}><div className="w-persona-e">{st.persona.e}</div></div>
      <div className="w-big w-in" style={{ '--d': '.35s', fontSize: 50 }}>{st.persona.t}</div>
      <div className="w-sub w-in" style={{ '--d': '.6s' }}>{st.persona.d}</div>
    </div>
  ) })
  out.push({ bg: 'w-bg9', final: true })
  return out
}

/* ---------- Image à partager (1080×1920) dessinée au canvas ---------- */
async function shareImage(st, name) {
  await document.fonts?.ready
  const c = document.createElement('canvas'); c.width = 1080; c.height = 1920
  const x = c.getContext('2d')
  const g = x.createLinearGradient(0, 0, 1080, 1920); g.addColorStop(0, '#1a0a00'); g.addColorStop(0.55, '#4a1600'); g.addColorStop(1, '#ff5e00')
  x.fillStyle = g; x.fillRect(0, 0, 1080, 1920)
  const glow = x.createRadialGradient(840, 300, 0, 840, 300, 700); glow.addColorStop(0, 'rgba(255,140,40,.45)'); glow.addColorStop(1, 'rgba(255,140,40,0)')
  x.fillStyle = glow; x.fillRect(0, 0, 1080, 1920)
  const F = (w, s) => `${w} ${s}px "Space Grotesk", "Inter", sans-serif`
  x.fillStyle = '#ffb27a'; x.font = F(700, 40); x.fillText('GRIND WRAPPED', 90, 170)
  x.fillStyle = '#fff'; x.font = F(700, 230); x.fillText(String(st.year), 80, 400)
  x.font = F(600, 52); x.fillStyle = 'rgba(255,255,255,.85)'; x.fillText(name ? `L'année de ${name}` : 'Mon année à la salle', 90, 490)
  const rows = [
    [nf(st.sessions), 'séances'],
    [`${st.bestStreak} j`, 'plus longue série'],
    st.tonnage > 0 ? [`${fmtKg(Math.round(st.tonnage / 100) / 10)} t`, 'soulevées'] : [`${nf(st.minutes / 60)} h`, "d'entraînement"],
    [MONTHS_FULL[st.topMonth].replace(/^./, (c) => c.toUpperCase()), 'mois le plus fort'],
  ]
  rows.forEach(([v, l], i) => {
    const y = 640 + i * 230
    x.fillStyle = 'rgba(0,0,0,.28)'; x.beginPath(); x.roundRect(80, y, 920, 190, 40); x.fill()
    x.fillStyle = '#fff'; x.font = F(700, 96); x.fillText(v, 130, y + 125)
    x.fillStyle = 'rgba(255,255,255,.7)'; x.font = F(500, 40); x.textAlign = 'right'; x.fillText(l, 950, y + 115); x.textAlign = 'left'
  })
  x.font = '110px sans-serif'; x.fillText(st.persona.e, 90, 1700)
  x.fillStyle = '#fff'; x.font = F(700, 64); x.fillText(st.persona.t, 240, 1660)
  x.fillStyle = 'rgba(255,255,255,.75)'; x.font = F(500, 36); x.fillText(st.persona.d, 240, 1715)
  x.fillStyle = 'rgba(255,255,255,.6)'; x.font = F(600, 34); x.fillText('getgrind.vercel.app', 90, 1840)
  const blob = await new Promise((r) => c.toBlob(r, 'image/png'))
  const file = new File([blob], `grind-wrapped-${st.year}.png`, { type: 'image/png' })
  try {
    if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], title: `Mon Grind Wrapped ${st.year}` }); return }
  } catch (e) { if (e?.name === 'AbortError') return }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.name; a.click()
  toast('Image enregistrée')
}

export default function Wrapped() {
  const [s] = useStore()
  const year = s.wrappedOpen
  const st = useMemo(() => (year ? yearStats(s, year) : null), [year]) // eslint-disable-line
  const list = useMemo(() => (st ? slides(st, s.profile.name) : []), [st]) // eslint-disable-line
  const [i, setI] = useState(0)
  const [paused, setPaused] = useState(false)
  const prog = useRef({ i: -1, ms: 0 })
  const close = () => { setState((x) => ({ ...x, wrappedOpen: null, wrappedSeen: year })); setI(0) }
  useEffect(() => { setI(0) }, [year])
  // Avance auto ; appui long = pause (le temps déjà passé sur la slide est gardé)
  useEffect(() => {
    if (!year || paused || list[i]?.final) return
    if (prog.current.i !== i) prog.current = { i, ms: 0 }
    const start = Date.now()
    const id = setTimeout(() => setI((n) => Math.min(n + 1, list.length - 1)), Math.max(50, DUR - prog.current.ms))
    return () => { clearTimeout(id); if (prog.current.i === i) prog.current.ms += Date.now() - start }
  }, [i, paused, year, list])
  if (!year || !st) return null
  const cur = list[i]
  const tap = (e) => {
    if (e.target.closest('button')) return
    const left = e.clientX < window.innerWidth * 0.3
    setI((n) => (left ? Math.max(0, n - 1) : Math.min(list.length - 1, n + 1)))
  }
  return createPortal(
    <div className={`wrapped ${cur.bg}`} onClick={tap}
      onPointerDown={() => setPaused(true)} onPointerUp={() => setPaused(false)} onPointerCancel={() => setPaused(false)}>
      <div className="w-prog">
        {list.map((_, k) => <span key={k}><i className={k < i ? 'full' : k === i && !cur.final ? (paused ? 'run paused' : 'run') : k === i ? 'full' : ''} style={{ animationDuration: `${DUR}ms` }} key={k === i ? `r${i}` : k} /></span>)}
      </div>
      <button className="w-close" onClick={close} aria-label="Fermer">✕</button>
      <div className="w-slide" key={i}>
        {cur.final ? (
          <div className="w-col">
            <div className="w-card w-in">
              <div className="w-card-k">GRIND WRAPPED</div>
              <div className="w-card-y">{st.year}</div>
              <div className="w-card-n">{s.profile.name ? `L'année de ${s.profile.name}` : 'Mon année à la salle'}</div>
              <div className="w-card-g">
                <div><b>{nf(st.sessions)}</b><small>séances</small></div>
                <div><b>{st.bestStreak} j</b><small>plus longue série</small></div>
                <div><b>{st.tonnage > 0 ? `${fmtKg(Math.round(st.tonnage / 100) / 10)} t` : `${nf(st.minutes / 60)} h`}</b><small>{st.tonnage > 0 ? 'soulevées' : "d'entraînement"}</small></div>
                <div><b style={{ textTransform: 'capitalize' }}>{MONTHS[st.topMonth]}</b><small>mois le plus fort</small></div>
              </div>
              <div className="w-card-p"><span>{st.persona.e}</span><div><b>{st.persona.t}</b><small>{st.persona.d}</small></div></div>
            </div>
            <button className="btn block w-in" style={{ '--d': '.3s', marginTop: 18 }} onClick={() => shareImage(st, s.profile.name)}>Partager mon année</button>
            <button className="btn ghost block w-in" style={{ '--d': '.4s', marginTop: 10 }} onClick={() => { setI(0) }}>Revoir</button>
          </div>
        ) : cur.body}
      </div>
    </div>,
    document.body,
  )
}
