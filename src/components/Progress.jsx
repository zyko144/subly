import { useEffect, useRef, useState } from 'react'
import { useStore, parseKey, setState } from '../store'
import { savePhoto, deletePhoto, photoUrl, photoDue } from '../photos'
import { Sheet, Icon, toast } from './ui'

const fmtDay = (k, long) => parseKey(k).toLocaleDateString('fr-FR', long ? { day: 'numeric', month: 'long', year: 'numeric' } : { day: 'numeric', month: 'short' })
// Poids le plus proche de cette date (suivi du poids)
const weightAt = (s, k) => { const w = (s.weights || []).filter((x) => x.d && x.d <= k).at(-1); return w?.kg }

function Img({ id, className, style }) {
  const [u, setU] = useState(null)
  useEffect(() => { let on = true; photoUrl(id).then((x) => on && setU(x)); return () => { on = false } }, [id])
  return u ? <img className={className} style={style} src={u} alt="" draggable={false} /> : <div className={className} style={{ ...style, background: '#1a1816' }} />
}

/* ---------- Appareil photo avec la silhouette de la photo d'avant ---------- */
// La photo précédente s'affiche en transparence : tu te places pareil, même endroit, même pose.
export function CameraSheet({ open, onClose }) {
  const [s] = useStore()
  const video = useRef(null), stream = useRef(null), file = useRef(null)
  const [facing, setFacing] = useState('user')
  const [err, setErr] = useState(false)
  const [count, setCount] = useState(0)
  const [ghost, setGhost] = useState(true)
  const prev = (s.photos || []).at(-1)

  useEffect(() => {
    if (!open) return
    let off = false
    setErr(false)
    navigator.mediaDevices?.getUserMedia({ video: { facingMode: facing, height: { ideal: 1440 } }, audio: false })
      .then((st) => { if (off) return st.getTracks().forEach((t) => t.stop()); stream.current = st; if (video.current) { video.current.srcObject = st; video.current.play().catch(() => {}) } })
      .catch(() => setErr(true))
    return () => { off = true; stream.current?.getTracks().forEach((t) => t.stop()); stream.current = null }
  }, [open, facing])

  const done = () => { navigator.vibrate?.([20, 40, 20]); toast('Photo enregistrée 📸 Elle reste dans ton téléphone'); onClose() }
  const shoot = () => {
    // Retardateur de 3 s pour avoir le temps de se placer
    let n = 3; setCount(n)
    const iv = setInterval(async () => {
      n--; setCount(n)
      if (n > 0) return navigator.vibrate?.(10)
      clearInterval(iv)
      try { await savePhoto(video.current, facing === 'user'); done() } catch { toast('Impossible d\'enregistrer la photo') }
    }, 1000)
  }
  const fromFile = (e) => {
    const f = e.target.files?.[0]; e.target.value = ''
    if (!f) return
    const img = new Image()
    img.onload = async () => { try { await savePhoto(img); done() } catch { toast('Impossible d\'enregistrer la photo') } URL.revokeObjectURL(img.src) }
    img.onerror = () => toast('Image illisible')
    img.src = URL.createObjectURL(f)
  }

  return (
    <Sheet open={open} onClose={onClose}>
      <div className="cam">
        <div className="cam-view">
          {!err && <video ref={video} playsInline muted className={facing === 'user' ? 'mirror' : ''} />}
          {!err && prev && ghost && <Img id={prev.id} className="cam-ghost" />}
          {err && <div className="cam-err"><Icon n="camera" s={30} /><div style={{ marginTop: 10 }}>Caméra indisponible.<br />Choisis une photo à la place.</div></div>}
          {count > 0 && <div className="cam-count">{count}</div>}
          {!err && <div className="cam-tip">{prev ? 'Place-toi comme sur la photo d\'avant' : 'Même endroit, même lumière chaque mois'}</div>}
        </div>
        <div className="row between" style={{ marginTop: 14, gap: 10 }}>
          <button className="btn ghost sm" onClick={() => file.current?.click()}>Galerie</button>
          {!err && <button className="cam-shoot" disabled={count > 0} onClick={shoot} aria-label="Prendre la photo"><i /></button>}
          {!err && <button className="btn ghost sm" onClick={() => setFacing(facing === 'user' ? 'environment' : 'user')}>Retourner</button>}
        </div>
        {prev && !err && <button className="link" style={{ marginTop: 10 }} onClick={() => setGhost(!ghost)}>{ghost ? 'Cacher' : 'Afficher'} la silhouette d'avant</button>}
        <input ref={file} type="file" accept="image/*" hidden onChange={fromFile} />
      </div>
    </Sheet>
  )
}

/* ---------- Avant / après avec curseur ---------- */
function Compare({ a, b, s }) {
  const [x, setX] = useState(50)
  const box = useRef(null)
  const move = (e) => { const r = box.current.getBoundingClientRect(), cx = (e.touches?.[0] || e).clientX; setX(Math.max(0, Math.min(100, ((cx - r.left) / r.width) * 100))) }
  const days = Math.round((parseKey(b.day) - parseKey(a.day)) / 864e5)
  const wa = weightAt(s, a.day), wb = weightAt(s, b.day)
  return (
    <div className="card" style={{ padding: 10 }}>
      <div ref={box} className="cmp noswipe" onTouchStart={move} onTouchMove={move} onMouseDown={(e) => { move(e); const mm = (ev) => move(ev), up = () => { removeEventListener('mousemove', mm); removeEventListener('mouseup', up) }; addEventListener('mousemove', mm); addEventListener('mouseup', up) }}>
        <Img id={b.id} className="cmp-img" />
        <div className="cmp-top" style={{ clipPath: `inset(0 ${100 - x}% 0 0)` }}><Img id={a.id} className="cmp-img" /></div>
        <div className="cmp-line" style={{ left: `${x}%` }}><span>⟷</span></div>
        <div className="cmp-tag l">{fmtDay(a.day)}</div>
        <div className="cmp-tag r">{fmtDay(b.day)}</div>
      </div>
      <div className="row between" style={{ marginTop: 12, padding: '0 4px' }}>
        <div><div className="mut" style={{ fontSize: 12 }}>Écart</div><b>{days >= 60 ? `${Math.round(days / 30)} mois` : `${days} jours`}</b></div>
        {wa && wb && <div style={{ textAlign: 'right' }}><div className="mut" style={{ fontSize: 12 }}>Poids</div><b>{wa} → {wb} kg <span style={{ color: 'var(--o2)' }}>({wb - wa > 0 ? '+' : ''}{Math.round((wb - wa) * 10) / 10})</span></b></div>}
      </div>
    </div>
  )
}

/* ---------- Page « Photos de progrès » ---------- */
export function ProgressPhotos() {
  const [s] = useStore()
  const [cam, setCam] = useState(false)
  const [view, setView] = useState(null)
  const list = s.photos || []
  const [ai, setAi] = useState(0)
  const a = list[Math.min(ai, Math.max(0, list.length - 2))], b = list.at(-1)
  return (
    <>
      {list.length >= 2 ? <Compare key={a.id + b.id} a={a} b={b} s={s} /> : (
        <div className="card" style={{ textAlign: 'center', padding: '26px 18px' }}>
          <div style={{ fontSize: 40 }}>📸</div>
          <b style={{ display: 'block', marginTop: 8 }}>{list.length ? 'Plus qu\'une photo pour comparer' : 'Ta première photo de progrès'}</b>
          <div className="mut" style={{ fontSize: 13.5, marginTop: 6, lineHeight: 1.45 }}>Une photo par mois, au même endroit. Grind te montre l'avant / après, avec la silhouette de la dernière pour te placer pareil. Elles restent uniquement dans ton téléphone.</div>
        </div>
      )}
      <button className="btn block" style={{ marginTop: 14 }} onClick={() => setCam(true)}><Icon n="camera" s={18} /> {photoDue(s) ? 'Prendre la photo du mois' : 'Prendre une photo'}</button>
      {list.length > 0 && (
        <>
          <div className="sec">Toutes tes photos</div>
          {list.length >= 3 && <div className="mut" style={{ fontSize: 12.5, margin: '-4px 4px 10px' }}>Touche une photo pour la comparer à la dernière</div>}
          <div className="pp-grid">
            {[...list].reverse().map((p) => {
              const i = list.indexOf(p)
              return (
                <button key={p.id} className={`pp-cell ${list.length >= 2 && a?.id === p.id ? 'on' : ''}`} onClick={() => (i < list.length - 1 ? setAi(i) : null)} onContextMenu={(e) => { e.preventDefault(); setView(p) }}>
                  <Img id={p.id} className="pp-img" />
                  <span>{fmtDay(p.day)}</span>
                  <i className="pp-del" onClick={(e) => { e.stopPropagation(); setView(p) }}>⋯</i>
                </button>
              )
            })}
          </div>
        </>
      )}
      <CameraSheet open={cam} onClose={() => setCam(false)} />
      <Sheet open={!!view} onClose={() => setView(null)}>
        {view && (
          <div style={{ textAlign: 'center' }}>
            <Img id={view.id} className="pp-big" />
            <div className="mut" style={{ marginTop: 10 }}>{fmtDay(view.day, true)}</div>
            <button className="btn ghost block" style={{ marginTop: 14, color: '#ff6a4a' }} onClick={async () => { await deletePhoto(view.id); setView(null); setAi(0); toast('Photo supprimée') }}>Supprimer cette photo</button>
          </div>
        )}
      </Sheet>
    </>
  )
}

/* ---------- Rappel du mois sur l'accueil ---------- */
export function PhotoPrompt({ s, onOpen }) {
  const hide = s.photoSkip && Date.now() - s.photoSkip < 7 * 864e5
  if (!photoDue(s) || hide || Object.keys(s.done).length < 4) return null
  const first = !(s.photos || []).length
  return (
    <div className="card row" style={{ gap: 14, marginTop: 12 }}>
      <span style={{ fontSize: 30 }}>📸</span>
      <div style={{ flex: 1 }}>
        <b>{first ? 'Ta photo de départ' : 'La photo du mois'}</b>
        <div className="mut" style={{ fontSize: 13 }}>{first ? 'Dans 3 mois tu me remercieras.' : 'Compare avec le mois dernier.'}</div>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        <button className="btn sm" onClick={onOpen}>Go</button>
        <button className="link" style={{ fontSize: 12, margin: 0 }} onClick={() => setState((x) => ({ ...x, photoSkip: Date.now() }))}>Plus tard</button>
      </div>
    </div>
  )
}
