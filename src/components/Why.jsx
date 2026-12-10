import { API } from '../native'
import { useRef, useState } from 'react'
import { useStore, setState } from '../store'
import { Sheet, Icon, toast } from './ui'
import Mascot from './Mascot'

export const WHY_IDEAS = ["Pour l'été", 'Pour ma santé', 'Prendre du muscle', 'Me sentir bien dans ma peau', 'Prouver que je peux', 'Avoir plus confiance']

// Réduit la photo (640 px max, JPEG) pour la garder dans le téléphone et l'envoyer vite à la vérification
function shrink(file) {
  return new Promise((ok, ko) => {
    const img = new Image(), url = URL.createObjectURL(file)
    img.onload = () => {
      const k = Math.min(1, 640 / Math.max(img.width, img.height)), c = document.createElement('canvas')
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k)
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height)
      URL.revokeObjectURL(url); ok(c.toDataURL('image/jpeg', 0.8))
    }
    img.onerror = () => { URL.revokeObjectURL(url); ko(new Error('photo')) }
    img.src = url
  })
}

// Édition de « Mon pourquoi » : une phrase + une photo de son physique (vérifiée par l'IA)
export function WhyEditor({ value, onChange }) {
  const v = value || { text: '', photo: null }
  const [checking, setChecking] = useState(false)
  const [err, setErr] = useState(null)
  const input = useRef(null)
  const latest = useRef(v)
  latest.current = v
  const pick = async (e) => {
    const f = e.target.files?.[0]; e.target.value = ''
    if (!f) return
    setErr(null); setChecking(true)
    try {
      const photo = await shrink(f)
      const r = await fetch(API + '/api/check-photo', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ image: photo }) })
      const j = await r.json().catch(() => ({ ok: true }))
      if (j.ok) { onChange({ ...latest.current, photo }); toast('Photo validée 💪') } else setErr(j.error || 'Photo refusée')
    } catch { setErr(navigator.onLine ? "Impossible de lire cette photo" : "Pas de réseau : réessaie quand t'as du réseau") }
    setChecking(false)
  }
  return (
    <div>
      <div className="chips" style={{ marginBottom: 12 }}>
        {WHY_IDEAS.map((t) => <button key={t} className={`chip ${v.text === t ? 'on' : ''}`} onClick={() => onChange({ ...v, text: t })}>{t}</button>)}
      </div>
      <textarea rows={2} maxLength={140} placeholder="Ou écris ton pourquoi à toi…" value={v.text} onChange={(e) => onChange({ ...v, text: e.target.value })} style={{ resize: 'none', fontSize: 16 }} />
      <div className="why-photo">
        {v.photo ? (
          <div className="why-img"><img src={v.photo} alt="" /><button onClick={() => onChange({ ...v, photo: null })} aria-label="Enlever"><Icon n="x" s={16} /></button></div>
        ) : (
          <button className="why-add" disabled={checking} onClick={() => input.current?.click()}>
            {checking ? <><span className="why-spin" /> Vérification de la photo…</> : <><Icon n="plus" s={18} /> Ajouter une photo de ton physique</>}
          </button>
        )}
        <input ref={input} type="file" accept="image/*" hidden onChange={pick} />
        {err && <p className="why-err">{err}</p>}
        <p className="mut" style={{ fontSize: 12, marginTop: 8, lineHeight: 1.4 }}>Ta photo reste sur ton téléphone. Elle est juste vérifiée (pour voir que c'est bien un physique), puis oubliée.</p>
      </div>
    </div>
  )
}

// Ce qui s'affiche quand on appuie sur « J'ai la flemme »
export function WhySheet({ open, onClose, onCoach, coachLabel = "J'ai besoin du coach" }) {
  const [s] = useStore()
  const w = s.why || {}
  return (
    <Sheet open={open} onClose={onClose}>
      <div className="why-sheet">
        {w.photo ? <img className="why-big" src={w.photo} alt="" /> : <Mascot size={110} mood="think" />}
        <div className="mut" style={{ fontSize: 13, marginTop: 14 }}>Rappelle-toi pourquoi t'as commencé</div>
        <div className="why-quote">« {w.text || 'Pour devenir la meilleure version de toi'} »</div>
        {s.live?.n > 0 && <div className="live" style={{ justifyContent: 'center', marginTop: 12 }}><i /> {s.live.n} {s.live.n > 1 ? 'personnes y sont' : 'personne y est'} en ce moment</div>}
        <button className="btn white block" style={{ marginTop: 18 }} onClick={() => { onClose(); navigator.vibrate?.(20); toast('Allez, vas-y 🔥') }}>Ok, j'y vais 💪</button>
        <button className="link" onClick={() => { onClose(); onCoach() }}>{coachLabel}</button>
      </div>
    </Sheet>
  )
}

export const saveWhy = (why) => setState((x) => ({ ...x, why }))
