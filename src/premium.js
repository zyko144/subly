// Grind+ : identifiant de membre, code de parrainage et semaines offertes (serveur Supabase)
import { getState, setState } from './store'
const FN = 'https://cscjcaypqmhbetrzgojb.supabase.co/functions/v1/grind-member'
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : 'g' + Date.now().toString(36) + Math.random().toString(36).slice(2, 14) + Math.random().toString(36).slice(2, 10))

async function call(body) {
  const r = await fetch(FN, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
  const j = await r.json().catch(() => ({}))
  if (!r.ok || !j.ok) throw new Error(j.error || 'erreur')
  return j
}
function apply(j) {
  setState((st) => ({ ...st, member: { ...st.member, code: j.code, invites: j.invites, premiumUntil: j.premium_until, referred: j.referred } }))
}
// Au lancement : on crée le membre (avec le code du parrain s'il y en a un dans le lien) ou on rafraîchit son statut
export async function syncMember() {
  let s = getState()
  if (!s.member?.id) { setState((st) => ({ ...st, member: { ...st.member, id: uid() } })); s = getState() }
  const ref = new URLSearchParams(location.search).get('ref')
  try {
    if (!s.member.code) apply(await call({ action: 'register', id: s.member.id, ref }))
    else apply(await call({ action: 'status', id: s.member.id }))
  } catch { /* hors ligne : on réessaiera */ }
}
export function inviteLink(code) { return `https://grind-wsdf.vercel.app/?ref=${code}` }
export async function shareInvite(code) {
  const url = inviteLink(code), text = `Je me motive à aller à la salle avec Grind 🔥 Avec mon lien (code ${code}) t’as 7 jours de Grind+ offerts :`
  try {
    if (navigator.share) { await navigator.share({ title: 'Grind', text, url }); return 'shared' }
    await navigator.clipboard.writeText(`${text} ${url}`); return 'copied'
  } catch { return 'cancel' }
}
// Code de parrainage saisi à la main (inscription ou profil)
export async function redeemCode(code) {
  const ref = String(code || '').trim().toUpperCase()
  if (!/^[A-Z0-9]{6}$/.test(ref)) return { ok: false, error: 'Le code fait 6 caractères' }
  let s = getState()
  if (!s.member?.id) { setState((st) => ({ ...st, member: { ...st.member, id: uid() } })); s = getState() }
  try {
    // pas encore inscrit : on s'inscrit directement avec ce code
    if (!s.member.code) { const j = await call({ action: 'register', id: s.member.id, ref }); apply(j); return j.referred ? { ok: true } : { ok: false, error: "Ce code n'existe pas" } }
    apply(await call({ action: 'redeem', id: s.member.id, ref }))
    return { ok: true }
  } catch (e) { return { ok: false, error: e.message === 'erreur' ? 'Pas de connexion, réessaie' : e.message } }
}
