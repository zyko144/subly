import { useState } from 'react'
import { useStore, getState, setState, dkey } from '../store'
import { MUSCLES } from '../exercises'
import { isBodyweight, exoInfo, days, lastTime, best, trained, addSet, removeSet, dayStats, dayLabel, fmtSet, shortSet, fmtKg, fmtTon, score } from '../lifts'
import { sessionNotif } from '../native'
import { Sheet, toast } from './ui'

const nowTime = () => new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })

function Step({ value, onChange, step, unit, min = 0 }) {
  return (
    <div className="st-box">
      <button onClick={() => onChange(Math.max(min, Math.round((value - step) * 10) / 10))}>−</button>
      <label>
        <input type="number" inputMode="decimal" value={value} onChange={(e) => onChange(Math.max(min, Number(e.target.value.replace(',', '.')) || 0))} />
        <small>{unit}</small>
      </label>
      <button onClick={() => onChange(Math.round((value + step) * 10) / 10)}>+</button>
    </div>
  )
}

/* ---------- Dans la fiche d'un exo : noter ses séries ---------- */
export function SetLogger({ x, label }) {
  const [s] = useStore()
  const name = x.t, bw = isBodyweight(x)
  const today = s.lifts?.[name]?.[dkey()] || []
  const last = lastTime(s, name)
  const rec = best(s, name)
  const seed = today.at(-1) || last?.sets[0] || { kg: bw ? 0 : 20, r: 10 }
  const [kg, setKg] = useState(seed.kg)
  const [r, setR] = useState(seed.r)
  const add = () => {
    if (r < 1) return toast('Mets au moins 1 répétition')
    const res = addSet(name, { kg, r })
    navigator.vibrate?.(res.pr ? [30, 60, 30, 60, 90] : 20)
    const st = getState()
    let auto = false
    if (!st.done[dkey()]) { auto = true; setState((y) => ({ ...y, done: { ...y.done, [dkey()]: { label: label || x.muscle?.name || 'Séance', note: '', time: nowTime(), source: 'séries' } } })) }
    setState((y) => ({ ...y, liftLast: { name, kg, r, d: dkey() } }))
    toast(res.pr ? `🏆 Nouveau record : ${fmtSet({ kg, r })}` : auto ? 'Série notée · séance du jour validée ✓' : `Série ${today.length + 1} notée`)
    const d = dayStats(getState())
    sessionNotif(`${name} · série ${today.length + 1}`, `${fmtSet({ kg, r })}${res.pr ? ' 🏆 record' : ''} · ${d.sets} séries aujourd'hui`)
  }
  return (
    <div className="slog">
      <div className="slog-top">
        <b>Tes séries</b>
        {rec && <span className="slog-rec">🏆 {shortSet(rec)}</span>}
      </div>
      {today.map((st, i) => (
        <div key={i} className="slog-row">
          <span className="slog-n">{i + 1}</span>
          <span style={{ flex: 1 }}>{fmtSet(st)}{st.pr ? ' 🏆' : ''}</span>
          <button className="slog-x" aria-label="Supprimer" onClick={() => removeSet(name, i)}>✕</button>
        </div>
      ))}
      <div className="slog-in">
        {!bw && <Step value={kg} onChange={setKg} step={2.5} unit="kg" />}
        <Step value={r} onChange={setR} step={1} unit="reps" min={1} />
        <button className="btn sm slog-add" onClick={add}>✓</button>
      </div>
      {bw && <div className="mut" style={{ fontSize: 11.5, marginTop: 6 }}>Poids du corps : note juste tes répétitions</div>}
      {last && <div className="slog-last">Dernière fois ({dayLabel(last.d)}) : {last.sets.map(shortSet).join(' · ')}</div>}
    </div>
  )
}

/* ---------- Petite courbe ---------- */
function Line({ pts, h = 120, w = 320, dots = true }) {
  if (pts.length < 2) return null
  const min = Math.min(...pts), max = Math.max(...pts), span = max - min || 1
  const X = (i) => 8 + (i * (w - 16)) / (pts.length - 1), Y = (v) => h - 10 - ((v - min) / span) * (h - 24)
  const d = pts.map((v, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)},${Y(v).toFixed(1)}`).join(' ')
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="lc" preserveAspectRatio="none">
      <defs><linearGradient id="lcg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="var(--o1)" stopOpacity=".35" /><stop offset="1" stopColor="var(--o1)" stopOpacity="0" /></linearGradient></defs>
      <path d={`${d} L${X(pts.length - 1)},${h} L${X(0)},${h} Z`} fill="url(#lcg)" />
      <path d={d} fill="none" stroke="var(--o1)" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
      {dots && pts.map((v, i) => <circle key={i} cx={X(i)} cy={Y(v)} r="3" fill="var(--o1)" />)}
    </svg>
  )
}

// Meilleure perf de chaque séance (de la plus ancienne à la plus récente)
const curve = (s, n) => days(s, n).slice().reverse().map((x) => Math.max(...x.sets.map(score)))

/* ---------- Profil › Mes perfs ---------- */
export function Perfs() {
  const [s] = useStore()
  const [sel, setSel] = useState(null)
  const names = trained(s)
  const week = (() => { const t = { sets: 0, tonnage: 0, prs: 0 }; for (let i = 0; i < 7; i++) { const d = new Date(); d.setDate(d.getDate() - i); const x = dayStats(s, dkey(d)); t.sets += x.sets; t.tonnage += x.tonnage; t.prs += x.prs } return t })()
  if (!names.length) return (
    <div className="card" style={{ textAlign: 'center', padding: 24 }}>
      <div style={{ fontSize: 36 }}>🏋️</div>
      <div style={{ fontWeight: 700, marginTop: 6 }}>Pas encore de séries</div>
      <div className="mut" style={{ fontSize: 13.5, marginTop: 6, lineHeight: 1.45 }}>Sur l'accueil, ouvre <b>Exos & séries</b>, choisis un exo et note tes séries (poids × reps). Tes records et ta progression apparaissent ici.</div>
    </div>
  )
  const groups = MUSCLES.map((m) => ({ m, list: names.filter((n) => (exoInfo(n)?.muscle.id || 'autre') === m.id) })).filter((g) => g.list.length)
  const cur = sel && exoInfo(sel)
  return (
    <>
      <div className="card pf-week">
        <div><b>{week.sets}</b><small>séries</small></div>
        <div><b>{fmtTon(week.tonnage)}</b><small>soulevés</small></div>
        <div><b>{week.prs}</b><small>records</small></div>
        <span className="mut">7 derniers jours</span>
      </div>
      {groups.map(({ m, list }) => (
        <div key={m.id}>
          <div className="sec">{m.e} {m.name}</div>
          <div className="card list">
            {list.map((n) => {
              const b = best(s, n), c = curve(s, n), up = c.length > 1 ? Math.round(((c.at(-1) - c[0]) / c[0]) * 100) : null
              return (
                <button key={n} className="srow" onClick={() => setSel(n)}>
                  <span className="sl" style={{ minWidth: 0 }}>
                    <span style={{ display: 'block', overflow: 'hidden', textOverflow: 'ellipsis' }}>{n}</span>
                    <small className="mut">🏆 {fmtSet(b)}{up ? <span className={up > 0 ? 'pf-up' : 'pf-down'}> · {up > 0 ? '+' : ''}{up}%</span> : ''}</small>
                  </span>
                  <span className="pf-spark"><Line pts={c.slice(-8)} h={30} w={70} dots={false} /></span>
                </button>
              )
            })}
          </div>
        </div>
      ))}
      <Sheet open={!!sel} onClose={() => setSel(null)}>
        {sel && (() => {
          const b = best(s, sel), c = curve(s, sel), hist = days(s, sel)
          return (
            <div>
              <div className="mut" style={{ fontSize: 12.5 }}>{cur?.muscle.e} {cur?.muscle.name}{cur?.z ? ` · ${cur.z}` : ''}</div>
              <h2 style={{ fontSize: 21, marginTop: 2 }}>{sel}</h2>
              <div className="pf-rec">
                <span>🏆</span>
                <div><b>{fmtSet(b)}</b><small className="mut">Record · {dayLabel(b.d)}{b.kg > 0 ? ` · ~${fmtKg(Math.round(b.e))} kg sur 1 rép.` : ''}</small></div>
              </div>
              {c.length > 1 ? <><div className="mut" style={{ fontSize: 12, margin: '14px 2px 4px' }}>Ta meilleure série à chaque séance</div><Line pts={c} /></> : <div className="mut" style={{ fontSize: 12.5, margin: '12px 2px' }}>La courbe apparaît dès ta 2e séance sur cet exo.</div>}
              <div className="sec" style={{ marginTop: 14 }}>Historique</div>
              <div className="card list" style={{ marginBottom: 0 }}>
                {hist.map((h) => (
                  <div key={h.d} className="srow" style={{ alignItems: 'flex-start' }}>
                    <span className="mut" style={{ width: 92, flexShrink: 0, fontSize: 13, textTransform: 'capitalize' }}>{dayLabel(h.d)}</span>
                    <span className="sl" style={{ whiteSpace: 'normal', fontSize: 14 }}>{h.sets.map((x) => shortSet(x) + (x.pr ? '🏆' : '')).join(' · ')}</span>
                  </div>
                ))}
              </div>
            </div>
          )
        })()}
      </Sheet>
    </>
  )
}
