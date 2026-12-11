// Sauvegarde du compte : tes données partent automatiquement sur le serveur (liées à ton compte),
// et un code de récupération permet de tout retrouver sur un nouveau téléphone.
// Les photos de progrès ne sont pas sauvegardées : elles restent uniquement dans le téléphone.
import { getState, setState } from './store'

const FN = 'https://cscjcaypqmhbetrzgojb.supabase.co/functions/v1/grind-member'
// Ce qui ne part pas dans la sauvegarde : propre à ce téléphone ou temporaire
const SKIP = ['member', 'backup', 'paywall', 'coachAsk', 'live', 'weather', 'timer', 'push', 'native', 'photos', 'photoSkip', 'bagReady', 'wrappedOpen', 'act', 'liftLast']

export function snapshot(s = getState()) {
  const out = {}
  for (const [k, v] of Object.entries(s)) if (!SKIP.includes(k)) out[k] = v
  // Les conversations du coach pèsent lourd : on garde les 15 dernières, 40 messages max chacune
  out.chats = (s.chats || []).slice(-15).map((c) => ({ ...c, messages: (c.messages || []).slice(-40).map(({ role, content }) => ({ role, content })) }))
  if (out.why?.photo) out.why = { ...out.why, photo: null }
  return out
}
const hash = (t) => { let h = 5381; for (let i = 0; i < t.length; i++) h = ((h << 5) + h + t.charCodeAt(i)) | 0; return h }

async function post(body) {
  const r = await fetch(FN, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
  const j = await r.json().catch(() => ({}))
  if (!r.ok || !j.ok) throw new Error(j.error || (r.ok ? 'erreur' : 'Pas de connexion'))
  return j
}

let last = null, busy = false
export async function backupNow(force = false) {
  const s = getState()
  if (busy || !s.onboarded || !s.member?.id || !s.member?.code || !navigator.onLine) return false
  const data = snapshot(s), h = hash(JSON.stringify(data))
  if (!force && h === last && s.backup?.code) return true
  busy = true
  try {
    const j = await post({ action: 'backup', id: s.member.id, data, newCode: !s.backup?.code })
    last = h
    setState((st) => ({ ...st, backup: { at: j.at, code: j.code || st.backup?.code || null } }))
    return true
  } catch { return false } finally { busy = false }
}

// Sauvegarde auto : toutes les 2 minutes si quelque chose a changé, et quand on quitte l'appli
export function startAutoBackup() {
  const iv = setInterval(() => backupNow(), 120000)
  const onHide = () => { if (document.visibilityState === 'hidden') backupNow() }
  document.addEventListener('visibilitychange', onHide)
  setTimeout(() => backupNow(), 8000)
  return () => { clearInterval(iv); document.removeEventListener('visibilitychange', onHide) }
}

// Nouveau téléphone : on récupère tout avec le code
export async function restoreFromCode(code) {
  try {
    const j = await post({ action: 'restore', code })
    const cur = getState()
    setState({
      ...cur, ...j.data, onboarded: true,
      member: j.member ? { ...cur.member, id: j.member.id, code: j.member.code, invites: j.member.invites, premiumUntil: j.member.premium_until, referred: j.member.referred } : cur.member,
      backup: { at: j.at, code: String(code).toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/(.{4})(.{4})(.{4})/, '$1-$2-$3') },
      paywall: null, coachAsk: null,
    })
    return { ok: true }
  } catch (e) {
    return { ok: false, error: e instanceof TypeError ? 'Pas de connexion, réessaie' : e.message === 'Pas de connexion' ? 'Pas de connexion, réessaie' : e.message }
  }
}
