// Grind+ : identifiant de membre, code de parrainage et semaines offertes (serveur Supabase)
import { getState, setState } from './store'
const FN = 'https://cscjcaypqmhbetrzgojb.supabase.co/functions/v1/grind-member'
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : 'g' + Date.now().toString(36) + Math.random().toString(36).slice(2, 14) + Math.random().toString(36).slice(2, 10))

// Empreinte simple du téléphone (modèle d'écran, langue, fuseau, puce graphique…). Pas fiable à 100 %.
let _fp = null
export async function deviceFp() {
  if (_fp) return _fp
  let gl = ''
  try { const c = document.createElement('canvas').getContext('webgl'); const d = c && c.getExtension('WEBGL_debug_renderer_info'); gl = d ? c.getParameter(d.UNMASKED_RENDERER_WEBGL) : (c ? c.getParameter(c.RENDERER) : '') } catch { /* ignore */ }
  const traits = [screen.width, screen.height, devicePixelRatio, screen.colorDepth, Intl.DateTimeFormat().resolvedOptions().timeZone, navigator.language, (navigator.languages || []).join(','), navigator.platform, navigator.hardwareConcurrency, navigator.maxTouchPoints, gl, navigator.userAgent.replace(/Version\/[\d.]+ |Safari\/[\d.]+/g, '')].join('|')
  try { const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(traits)); _fp = [...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, '0')).join('') } catch { _fp = null }
  return _fp
}

async function call(body) {
  const r = await fetch(FN, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...body, fp: await deviceFp() }) })
  const j = await r.json().catch(() => ({}))
  if (!r.ok || !j.ok) throw new Error(j.error || 'erreur')
  return j
}
function apply(j) {
  setState((st) => ({ ...st, member: { ...st.member, ...(j.id ? { id: j.id } : {}), code: j.code, invites: j.invites, premiumUntil: j.premium_until, referred: j.referred } }))
  // Ce téléphone avait déjà un compte : on le reprend au lieu d'en créer un nouveau
  if (j.existing) setTimeout(() => import('./components/ui').then((u) => u.toast('Tu as déjà un compte sur ce téléphone, on t’a reconnecté 👋')), 600)
}
// Au lancement : on crée le membre (avec le code du parrain s'il y en a un dans le lien) ou on rafraîchit son statut
export async function syncMember() {
  let s = getState()
  if (!s.member?.id) { setState((st) => ({ ...st, member: { ...st.member, id: uid() } })); s = getState() }
  const ref = new URLSearchParams(location.search).get('ref')
  try {
    if (!s.member.code) apply(await call({ action: 'register', id: s.member.id, ref }))
    else apply(await call({ action: 'status', id: s.member.id }))
  } catch (e) { if (e.message === 'Inconnu') setState((st) => ({ ...st, member: { ...st.member, code: null } })) /* hors ligne : on réessaiera */ }
}
export function inviteLink(code) { return `https://getgrind.vercel.app/?ref=${code}` }
export async function shareInvite(code) {
  const url = inviteLink(code), text = `Je me motive à aller à la salle avec Grind 🔥 Avec mon lien (code ${code}) t’as 7 jours de Grind+ offerts :`
  try {
    if (navigator.share) { await navigator.share({ title: 'Grind', text, url }); return 'shared' }
  } catch (e) { if (e?.name === 'AbortError') return 'cancel' }
  try { await navigator.clipboard.writeText(`${text} ${url}`); return 'copied' } catch { return 'fail' }
}
// Code de parrainage saisi à la main (inscription ou profil)
export async function redeemCode(code) {
  const ref = String(code || '').trim().toUpperCase()
  if (!/^[A-Z0-9]{6}$/.test(ref)) return { ok: false, error: 'Le code fait 6 caractères' }
  let s = getState()
  if (!s.member?.id) { setState((st) => ({ ...st, member: { ...st.member, id: uid() } })); s = getState() }
  try {
    // pas encore inscrit : on s'inscrit directement avec ce code
    if (!s.member.code) {
      const j = await call({ action: 'register', id: s.member.id, ref }); apply(j)
      if (j.referred) return { ok: true }
      if (!j.existing) return { ok: false, error: "Ce code n'existe pas" }
    }
    apply(await call({ action: 'redeem', id: s.member.id, ref }))
    return { ok: true }
  } catch (e) { return { ok: false, error: e.message === 'erreur' || e instanceof TypeError ? 'Pas de connexion, réessaie' : e.message } }
}

// ---- « X personnes sont à la salle en ce moment » ----
export async function checkin() {
  const s = getState()
  if (!s.member?.id) return
  try { const j = await call({ action: 'checkin', id: s.member.id }); setState((st) => ({ ...st, live: { n: j.live, at: Date.now() } })) } catch { /* hors ligne */ }
}
export async function refreshLive() {
  try {
    const r = await fetch(FN, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'live' }) })
    const j = await r.json(); if (j.ok) setState((st) => ({ ...st, live: { n: j.live, at: Date.now() } }))
  } catch { /* hors ligne */ }
}
