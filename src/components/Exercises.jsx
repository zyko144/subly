import { useState } from 'react'
import { MUSCLES, EXOS, videoUrl } from '../exercises'
import { Sheet, Icon } from './ui'
import { useStore, dkey } from '../store'
import { best, shortSet, dayStats, fmtTon } from '../lifts'
import { SetLogger } from './Lifts'

const LV = ['', 'Débutant', 'Intermédiaire', 'Avancé']

// Vidéo intégrée : miniature d'abord (léger), le lecteur ne se charge qu'au tap
function Video({ id, title }) {
  const [play, setPlay] = useState(false)
  const off = typeof navigator !== 'undefined' && !navigator.onLine
  return (
    <div className="vid">
      {play ? (
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&playsinline=1&rel=0&modestbranding=1`}
          title={title}
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
        />
      ) : (
        <button className="vid-thumb" onClick={() => !off && setPlay(true)} style={{ backgroundImage: `url(https://i.ytimg.com/vi/${id}/hqdefault.jpg)` }}>
          <span className="vid-play">{off ? 'Hors ligne' : '▶'}</span>
          <span className="vid-lbl">Voir la technique</span>
        </button>
      )}
    </div>
  )
}

// Bibliothèque d'exercices : choisis un muscle, ouvre un exercice pour voir les 3 points clés et la vidéo
export default function Exercises({ open, onClose, focus = [], label }) {
  const [s] = useStore()
  const day = dayStats(s)
  const first = focus[0] || 'pecs'
  const [m, setM] = useState(first)
  const [openI, setOpenI] = useState(null)
  const order = [...MUSCLES].sort((a, b) => (focus.includes(b.id) ? 1 : 0) - (focus.includes(a.id) ? 1 : 0))
  const cur = MUSCLES.find((x) => x.id === m) || MUSCLES[0]
  return (
    <Sheet open={open} onClose={onClose}>
      <div className="exo">
        <div style={{ fontWeight: 700, fontSize: 22 }}>Exercices</div>
        <div className="mut" style={{ fontSize: 13, marginTop: 2 }}>{day.sets ? <>Aujourd'hui : <b style={{ color: 'var(--txt)' }}>{day.exos} exo{day.exos > 1 ? 's' : ''} · {day.sets} séries{day.tonnage ? ` · ${fmtTon(day.tonnage)}` : ''}</b>{day.prs ? ` · 🏆 ${day.prs}` : ''}</> : 'Ouvre un exo pour noter tes séries'}</div>
        <div className="exo-tabs">
          {order.map((x) => (
            <button key={x.id} className={`chip ${m === x.id ? 'on' : ''}`} onClick={() => { setM(x.id); setOpenI(null) }}>
              {x.e} {x.name}{focus.includes(x.id) ? ' •' : ''}
            </button>
          ))}
        </div>
        <div className="exo-list">
          {[...new Set(EXOS[cur.id].map((x) => x.z))].map((zone) => (
            <div key={zone}>
              <div className="exo-zone">{zone}</div>
              {EXOS[cur.id].map((x, i) => x.z !== zone ? null : (() => {
                const on = openI === i
                const rec = cur.id !== 'cardio' && best(s, x.t)
                const doneToday = s.lifts?.[x.t]?.[dkey()]?.length
                return (
                  <div key={x.t} className={`exo-card ${on ? 'on' : ''}`}>
                    <button className="exo-head" onClick={() => setOpenI(on ? null : i)}>
                      <span style={{ flex: 1, textAlign: 'left' }}>
                        <b>{x.t}</b>
                        <span className="mut exo-meta">{x.m} · {x.s} · {LV[x.n]}</span>
                        {(rec || doneToday) && <span className="exo-perf">{doneToday ? `✓ ${doneToday} série${doneToday > 1 ? 's' : ''} aujourd'hui` : ''}{doneToday && rec ? ' · ' : ''}{rec ? `🏆 ${shortSet(rec)}` : ''}</span>}
                      </span>
                      <Icon n="chevR" s={16} />
                    </button>
                    {on && (
                      <div className="exo-body">
                        {cur.id !== 'cardio' && <SetLogger key={x.t} x={{ ...x, muscle: cur }} label={label} />}
                        {x.p.map((t, k) => <div key={k} className="r-li"><span className="r-dot" /><span>{t}</span></div>)}
                        {x.v ? <Video id={x.v} title={x.t} /> : (
                          <a className="embed" href={videoUrl(x)} target="_blank" rel="noreferrer" style={{ marginTop: 10 }}>
                            <span className="embed-ico">▶</span>
                            <span className="embed-txt"><b>Voir la technique en vidéo</b><small>{x.t}</small></span>
                            <Icon n="chevR" s={16} />
                          </a>
                        )}
                      </div>
                    )}
                  </div>
                )
              })())}
            </div>
          ))}
        </div>
      </div>
    </Sheet>
  )
}
