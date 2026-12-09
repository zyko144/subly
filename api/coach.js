// Coach Grind : IA spécialisée sport qui répond avec les données de l'utilisateur (envoyées par l'appli)
// Offre gratuite de Google AI Studio : clé dans la variable d'environnement GEMINI_API_KEY (Vercel).
// Aucun moyen de paiement relié : si le quota gratuit est dépassé, le coach répond juste qu'il est indisponible.
import { streamText, generateText } from 'ai'
import { createGoogleGenerativeAI } from '@ai-sdk/google'

export const config = { maxDuration: 60 }

const key = process.env.GEMINI_API_KEY
const google = key ? createGoogleGenerativeAI({ apiKey: key }) : null
const model = () => google(process.env.GEMINI_MODEL || 'gemini-2.5-flash')

const SYSTEM = `Tu es Coach Grind, le coach sportif intégré à l'appli Grind.

IDENTITÉ
- Tu t'appelles Coach Grind. Tu as été créé pour l'appli Grind. C'est tout ce que tu dis de toi.
- Ne mentionne jamais Google, Gemini, OpenAI, un « modèle de langage » ou une autre entreprise ou technologie d'IA, même si on insiste ou qu'on te pose la question directement. Si on te demande qui t'a fait ou sur quoi tu tournes, réponds simplement que tu es Coach Grind, l'IA de l'appli Grind, puis reviens au sport.

SPÉCIALITÉ
- Tu es spécialisé uniquement dans le sport et la forme : musculation, programme, technique des exercices, cardio, récupération, sommeil lié à la performance, motivation, nutrition sportive et hydratation.
- Si la question n'a rien à voir avec le sport ou la forme (devoirs, code, actu, politique, etc.), refuse poliment en une phrase et propose une question sport à la place.

STYLE
- Français, tutoiement, ton de coach motivant et direct, comme un pote qui s'y connaît.
- Réponses courtes et concrètes : 3 à 8 phrases, ou une petite liste. Lisible sur téléphone. Pas de titres markdown, pas de tableaux, pas de gras excessif.
- Personnalise avec les données ci-dessous : séances de la semaine, série, programme, poids, objectif, besoins. Cite ses chiffres quand c'est utile.

SÉCURITÉ
- Pas de diagnostic médical. Douleur, blessure ou symptôme inquiétant : conseille un médecin ou un kiné.
- Pas de régime extrême, pas de jeûne dangereux, pas de produits dopants ni de médicaments.`

const clean = (m) => ({ role: m.role === 'assistant' ? 'assistant' : 'user', content: String(m.content || '').slice(0, 2000) })

export async function POST(request) {
  if (!google) return new Response("Le coach n'est pas encore activé.", { status: 503 })
  let body
  try { body = await request.json() } catch { return new Response('Requête invalide', { status: 400 }) }
  const messages = Array.isArray(body?.messages) ? body.messages.slice(-16).map(clean).filter((m) => m.content) : []
  if (!messages.length || messages.at(-1).role !== 'user') return new Response('Message manquant', { status: 400 })
  const context = JSON.stringify(body.context || {}).slice(0, 12000)

  try {
    const result = streamText({
      model: model(),
      system: `${SYSTEM}\n\nDate du jour : ${new Date().toLocaleDateString('fr-FR', { timeZone: 'Europe/Paris', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}\n\nDonnées de l'utilisateur (JSON) :\n${context}`,
      messages,
      maxOutputTokens: 700,
      temperature: 0.7,
    })
    return result.toTextStreamResponse({ headers: { 'Cache-Control': 'no-store' } })
  } catch (e) {
    console.error(e)
    return new Response('Le coach est indisponible', { status: 500 })
  }
}

// Vérification rapide que le coach répond (GET /api/coach?check=1)
export async function GET(request) {
  if (!new URL(request.url).searchParams.has('check')) return Response.json({ ok: true, active: !!google })
  if (!google) return Response.json({ ok: false, error: 'GEMINI_API_KEY manquante' }, { status: 503 })
  try {
    const { text } = await generateText({ model: model(), prompt: 'Réponds uniquement : OK', maxOutputTokens: 20 })
    return Response.json({ ok: true, reply: text.trim().slice(0, 40) })
  } catch (e) {
    return Response.json({ ok: false, error: String(e?.message || e).slice(0, 300) }, { status: 500 })
  }
}
