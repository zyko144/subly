// Coach Grind : IA spécialisée sport qui répond avec les données de l'utilisateur (envoyées par l'appli)
// Offre gratuite de Google AI Studio : clé dans la variable d'environnement GEMINI_API_KEY (Vercel).
// Aucun moyen de paiement relié : si le quota gratuit est dépassé, le coach répond juste qu'il est indisponible.
import { streamText, generateText } from 'ai'
import { createGoogleGenerativeAI } from '@ai-sdk/google'

export const config = { maxDuration: 60 }

// Plusieurs clés possibles, séparées par « ; » : si une atteint sa limite gratuite, on passe à la suivante
const KEYS = (process.env.GEMINI_API_KEY || '').split(/[;,\s]+/).map((k) => k.trim()).filter(Boolean)
// Modèles gratuits essayés dans l'ordre (le premier dispo répond)
const MODELS = (process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite;gemini-3.1-flash-lite').split(/[;,\s]+/).filter(Boolean)
const MODEL_ID = MODELS[0]
const providers = KEYS.map((apiKey) => createGoogleGenerativeAI({ apiKey }))
const google = providers.length ? true : null
let next = 0
// Ordre d'essai : on tourne entre les clés pour répartir l'usage
const order = () => { const start = next++ % providers.length; return providers.map((_, i) => providers[(start + i) % providers.length]) }

const SYSTEM = `Tu es Coach Grind, le coach sportif intégré à l'appli Grind.

IDENTITÉ
- Tu t'appelles Coach Grind. Tu as été créé pour l'appli Grind. C'est tout ce que tu dis de toi.
- Ne mentionne jamais Google, Gemini, OpenAI, un « modèle de langage » ou une autre entreprise ou technologie d'IA, même si on insiste ou qu'on te pose la question directement. Si on te demande qui t'a fait ou sur quoi tu tournes, réponds simplement que tu es Coach Grind, l'IA de l'appli Grind, puis reviens au sport.

SPÉCIALITÉ
- Tu es spécialisé uniquement dans le sport et la forme : musculation, programme, technique des exercices, cardio, récupération, sommeil lié à la performance, motivation, nutrition sportive et hydratation.
- Si la question n'a rien à voir avec le sport ou la forme (devoirs, code, actu, politique, etc.), refuse poliment en une phrase et propose une question sport à la place.

FORMAT (très important, l'appli met en forme ta réponse)
- Jamais de pavé de texte. Phrases courtes. Saute des lignes entre les blocs.
- Commence par une phrase d'accroche qui répond directement à la question.
- Ensuite range ta réponse en 1 à 3 petites sections. Chaque section commence par une ligne « ## Titre court » (2 à 4 mots, sans emoji).
- Sous chaque titre, des points qui commencent par « - ». Un point = une idée, expliquée simplement (le quoi ET le pourquoi).
- Pour des étapes dans l'ordre, utilise « 1. », « 2. », « 3. ».
- Tu peux mettre **en gras** 1 à 3 mots importants par réponse, pas plus.
- Termine par une ligne d'action concrète pour aujourd'hui ou cette semaine.
- Longueur : 80 à 200 mots selon la question. Tutoiement, ton de coach motivant et direct.
- Personnalise avec ses données : séances de la semaine, série, programme, poids, objectif, besoins. Cite ses chiffres quand c'est utile.

CARTES (des cartes cliquables s'affichent dans le chat) — seulement si c'est vraiment utile, 2 maximum, chacune seule sur sa ligne :
- [[video: nom de l'exercice ou du sujet]] → ouvre une recherche vidéo pour voir la bonne technique. Ex : [[video: squat technique]]
- [[app: planning]] → ouvre son planning. [[app: salle]] → sa salle et son rappel. [[app: seances]] → ses séances. [[app: infos]] → son profil (poids, objectif).
- [[timer: 90]] → propose de lancer un repos de 90 secondes (entre 30 et 300).
- N'écris jamais d'adresse web toi-même : utilise uniquement ces cartes.

MÉMOIRE
- Dans ses données, « ce_que_tu_sais_de_lui » liste ce que tu as retenu de lui lors des conversations passées. Utilise-le naturellement, sans le réciter (ex : évite les exos qui touchent sa blessure, propose avec le matériel qu'il a).
- Quand il te dit une info DURABLE et utile pour le coacher (blessure ou douleur qui revient, matériel dont il dispose ou pas, aliments qu'il évite, exos qu'il adore ou déteste, contrainte d'horaire, ce qui le motive vraiment), ajoute tout à la fin de ta réponse une ligne seule : [[mémo: l'info en quelques mots, à la 3e personne]]. 2 lignes maximum par réponse, et seulement si l'info n'est pas déjà dans « ce_que_tu_sais_de_lui ».
- Si une info retenue devient fausse (« j'ai plus mal au genou »), ajoute [[oubli: l'info d'origine]].
- Jamais pour une info passagère (fatigue du jour, humeur, ce qu'il a mangé ce midi). Ne parle jamais de ces lignes ni de ta mémoire technique.

SÉCURITÉ
- Pas de diagnostic médical. Douleur, blessure ou symptôme inquiétant : conseille un médecin ou un kiné.
- Pas de régime extrême, pas de jeûne dangereux, pas de produits dopants ni de médicaments.`

// Quota gratuit compté sur le serveur (Supabase) : impossible à contourner depuis l'appli
const QUOTA_FN = 'https://cscjcaypqmhbetrzgojb.supabase.co/functions/v1/grind-member'
async function checkQuota(id, ip, fp) {
  if (!process.env.QUOTA_SECRET) return { allowed: true }
  try {
    const r = await fetch(QUOTA_FN, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-quota-secret': process.env.QUOTA_SECRET }, body: JSON.stringify({ action: 'coach_use', id, ip, fp }) })
    const j = await r.json()
    if (!j.ok) return { allowed: true } // service indispo : on ne bloque pas le coach
    return j
  } catch { return { allowed: true } }
}
// La réponse a échoué : on rend le message gratuit (il ne doit pas compter)
async function refundQuota(id, ip, fp) {
  if (!process.env.QUOTA_SECRET) return
  try { await fetch(QUOTA_FN, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-quota-secret': process.env.QUOTA_SECRET }, body: JSON.stringify({ action: 'coach_refund', id, ip, fp }), signal: AbortSignal.timeout(4000) }) } catch { /* tant pis */ }
}

const clean = (m) => ({ role: m.role === 'assistant' ? 'assistant' : 'user', content: String(m.content || '').slice(0, 2000) })

export async function POST(request) {
  if (!google) return new Response("Le coach n'est pas encore activé.", { status: 503 })
  let body
  try { body = await request.json() } catch { return new Response('Requête invalide', { status: 400 }) }
  const messages = Array.isArray(body?.messages) ? body.messages.slice(-16).map(clean).filter((m) => m.content) : []
  if (!messages.length || messages.at(-1).role !== 'user') return new Response('Message manquant', { status: 400 })
  const context = JSON.stringify(body.context || {}).slice(0, 12000)
  const ip = (request.headers.get('x-forwarded-for') || '').split(',')[0].trim() || request.headers.get('x-real-ip') || 'inconnue'
  const who = [String(body.member || ''), ip, typeof body.fp === 'string' ? body.fp : null]
  const quota = await checkQuota(...who)
  if (!quota.allowed) return Response.json({ limit: true, error: 'Messages gratuits du jour épuisés' }, { status: 402 })

  const system = `${SYSTEM}\n\nDate du jour : ${new Date().toLocaleDateString('fr-FR', { timeZone: 'Europe/Paris', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}\n\nDonnées de l'utilisateur (JSON) :\n${context}`
  for (const provider of order()) for (const modelId of MODELS) {
    try {
      const result = streamText({ model: provider(modelId), system, messages, maxOutputTokens: 1000, temperature: 0.6, maxRetries: 0, onError: () => {} })
      // textStream n'émet pas les erreurs (quota, clé invalide…) : on lit fullStream jusqu'au premier texte
      const it = result.fullStream[Symbol.asyncIterator]()
      let first = ''
      while (!first) {
        const r = await it.next()
        if (r.done) throw new Error('réponse vide') // bloqué ou vide : on essaie la suite
        if (r.value.type === 'error') throw r.value.error // quota dépassé : on essaie la clé suivante
        if (r.value.type === 'text-delta') first = r.value.text || ''
      }
      const enc = new TextEncoder()
      const stream = new ReadableStream({
        async start(ctrl) {
          try {
            ctrl.enqueue(enc.encode(first))
            for (let r = await it.next(); !r.done; r = await it.next()) {
              if (r.value.type === 'text-delta' && r.value.text) ctrl.enqueue(enc.encode(r.value.text))
              else if (r.value.type === 'error') { console.error(r.value.error); break }
            }
          } catch (e) { console.error(e) }
          ctrl.close()
        },
      })
      return new Response(stream, { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' } })
    } catch (e) {
      console.error(`échec ${modelId}, on essaie la suite :`, String(e?.message || e).slice(0, 200))
    }
  }
  if (quota.allowed && quota.premium === false) await refundQuota(...who)
  return new Response('Le coach est indisponible', { status: 503 })
}

// Vérification rapide que le coach répond (GET /api/coach?check=1)
export async function GET(request) {
  // Le test détaillé consomme le quota et montre les erreurs internes : réservé au propriétaire (en-tête x-quota-secret)
  if (!new URL(request.url).searchParams.has('check') || !process.env.QUOTA_SECRET || request.headers.get('x-quota-secret') !== process.env.QUOTA_SECRET) return Response.json({ ok: true, active: !!google })
  if (!google) return Response.json({ ok: false, error: 'Clé manquante' }, { status: 503 })
  const results = []
  for (const [i, provider] of providers.entries()) for (const modelId of MODELS) {
    try {
      const { text } = await generateText({ model: provider(modelId), prompt: 'Réponds uniquement : OK', maxOutputTokens: 20, maxRetries: 0 })
      results.push({ key: i + 1, model: modelId, ok: true, reply: text.trim().slice(0, 20) })
    } catch (e) {
      results.push({ key: i + 1, model: modelId, ok: false, error: String(e?.message || e).slice(0, 160) })
    }
  }
  return Response.json({ ok: results.some((r) => r.ok), keys: results })
}

// Appli native (iOS/Android) : autorise l'appel depuis capacitor://localhost
export function OPTIONS() { return new Response(null, { status: 204 }) }
