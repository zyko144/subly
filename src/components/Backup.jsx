import { useState } from 'react'
import { useStore } from '../store'
import { backupNow, restoreFromCode } from '../backup'
import { Sheet, toast } from './ui'

const ago = (iso) => {
  if (!iso) return null
  const m = Math.round((Date.now() - new Date(iso).getTime()) / 60000)
  return m < 1 ? "à l'instant" : m < 60 ? `il y a ${m} min` : m < 1440 ? `il y a ${Math.round(m / 60)} h` : `le ${new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}`
}

/* ---------- Récupérer son compte avec le code (nouveau téléphone) ---------- */
export function RestoreSheet({ open, onClose, warn }) {
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const clean = code.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12)
  const pretty = clean.replace(/(.{4})(?=.)/g, '$1-')
  const go = async () => {
    setBusy(true); setErr('')
    const r = await restoreFromCode(clean)
    setBusy(false)
    if (!r.ok) return setErr(r.error === 'Code inconnu' ? 'Ce code ne correspond à aucun compte' : r.error)
    navigator.vibrate?.([20, 40, 20])
    toast('Compte récupéré 🔥 Bon retour')
    onClose()
    setTimeout(() => location.reload(), 900)
  }
  return (
    <Sheet open={open} onClose={onClose}>
      <div style={{ textAlign: 'center' }}>
        <div style={{ fontSize: 40 }}>🔐</div>
        <h2 style={{ fontSize: 22, marginTop: 8 }}>Récupérer mon compte</h2>
        <div className="mut" style={{ fontSize: 13.5, marginTop: 6, lineHeight: 1.45 }}>Entre ton code de récupération (Profil › Sauvegarde sur ton ancien téléphone).</div>
        <input className="big-input code-input" value={pretty} onChange={(e) => { setCode(e.target.value); setErr('') }} placeholder="XXXX-XXXX-XXXX" autoCapitalize="characters" autoComplete="off" spellCheck={false} inputMode="text" />
        {warn && <div className="mut" style={{ fontSize: 12.5, marginTop: 10 }}>⚠️ Les données actuelles de ce téléphone seront remplacées.</div>}
        {err && <div style={{ color: '#ff8a8a', fontSize: 13.5, marginTop: 10 }}>{err}</div>}
        <button className="btn block" style={{ marginTop: 16 }} disabled={clean.length !== 12 || busy} onClick={go}>{busy ? 'Récupération…' : 'Récupérer'}</button>
      </div>
    </Sheet>
  )
}

/* ---------- Profil › Sauvegarde ---------- */
export function BackupPage() {
  const [s] = useStore()
  const [busy, setBusy] = useState(false)
  const [restore, setRestore] = useState(false)
  const b = s.backup || {}
  const now = async () => { setBusy(true); const ok = await backupNow(true); setBusy(false); toast(ok ? 'Sauvegardé ✓' : navigator.onLine ? 'Sauvegarde impossible, réessaie' : 'Pas de connexion') }
  const copy = async () => { try { await navigator.clipboard.writeText(b.code); toast('Code copié') } catch { toast(b.code) } }
  return (
    <>
      <div className="card" style={{ textAlign: 'center', padding: '22px 18px' }}>
        <div style={{ fontSize: 38 }}>{b.at ? '☁️' : '⏳'}</div>
        <b style={{ display: 'block', marginTop: 6 }}>{b.at ? `Sauvegardé ${ago(b.at)}` : 'Pas encore sauvegardé'}</b>
        <div className="mut" style={{ fontSize: 13, marginTop: 6, lineHeight: 1.45 }}>Séances, série, planning, profil, pourquoi, coach : tout se sauvegarde tout seul. Les photos de progrès restent seulement dans ce téléphone.</div>
        <button className="btn ghost sm" style={{ marginTop: 14 }} disabled={busy} onClick={now}>{busy ? 'Sauvegarde…' : 'Sauvegarder maintenant'}</button>
      </div>

      <div className="sec">Ton code de récupération</div>
      <div className="card" style={{ textAlign: 'center' }}>
        {b.code ? (
          <>
            <div className="code-box">{b.code}</div>
            <div className="warn-box">⚠️ <b>Note-le quelque part</b> (notes, capture d'écran). C'est le seul moyen de tout retrouver si tu changes de téléphone ou supprimes l'appli. Ne le donne à personne.</div>
            <button className="btn sm" style={{ marginTop: 12 }} onClick={copy}>Copier le code</button>
          </>
        ) : <div className="mut" style={{ fontSize: 13.5 }}>Ton code apparaît après la première sauvegarde (il faut être connecté à Internet).</div>}
      </div>

      <button className="link" style={{ marginTop: 18 }} onClick={() => setRestore(true)}>J'ai un code d'un autre téléphone</button>
      <RestoreSheet open={restore} onClose={() => setRestore(false)} warn />
    </>
  )
}

/* ---------- Avertissement : bien noter son code (affiché une fois, dès que le code existe) ---------- */
export function CodeWarning() {
  const [s, set] = useStore()
  const [ok, setOk] = useState(false)
  const code = s.backup?.code
  const open = !!code && !s.backupAck && s.onboarded
  const copy = async () => { try { await navigator.clipboard.writeText(code); toast('Code copié, colle-le dans tes notes') } catch { toast(code) } setOk(true) }
  return (
    <Sheet open={open} onClose={() => {}} locked>
      <div style={{ textAlign: 'center' }}>
        <div style={{ fontSize: 42 }}>⚠️</div>
        <h2 style={{ fontSize: 22, marginTop: 6 }}>Note bien ce code</h2>
        <div className="mut" style={{ fontSize: 13.5, marginTop: 8, lineHeight: 1.5 }}>C'est <b style={{ color: 'var(--txt)' }}>le seul moyen</b> de récupérer ta série, tes séances et ton compte si tu changes de téléphone ou supprimes l'appli. Sans lui, tout est perdu.</div>
        <div className="code-box" style={{ marginTop: 16 }}>{code}</div>
        <button className="btn block" style={{ marginTop: 14 }} onClick={copy}>Copier le code</button>
        <div className="mut" style={{ fontSize: 12.5, marginTop: 10 }}>Colle-le dans tes notes ou fais une capture d'écran. Ne le donne à personne.</div>
        <label className="ack-row">
          <input type="checkbox" checked={ok} onChange={(e) => setOk(e.target.checked)} />
          <span>Je l'ai noté quelque part</span>
        </label>
        <button className="btn ghost block" style={{ marginTop: 10 }} disabled={!ok} onClick={() => set((x) => ({ ...x, backupAck: Date.now() }))}>C'est bon</button>
        <div className="mut" style={{ fontSize: 12, marginTop: 10 }}>Tu le retrouves aussi dans Profil › Sauvegarde.</div>
      </div>
    </Sheet>
  )
}
