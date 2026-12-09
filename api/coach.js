// Grind Coach : IA qui répond avec les données de l'utilisateur (envoyées par l'appli)
// Passe par Vercel AI Gateway (authentification automatique sur Vercel, pas de clé à gérer)
import { streamText, generateText } from 'ai'

export const config = { maxDuration: 60 }

const MODEL = 'google/gemini-3-flash'

const SYSTEM = `Tu es Grind Coach, le coach sportif de l'appli Grind.
Tu parles français, de façon naturelle et motivante, en tutoyant, comme un pote coach qui s'y connaît.
Réponses courtes et concrètes (3 à 8 phrases max, ou une petite liste), lisibles sur un téléphone. Pas de titres markdown, pas de tableaux.
Tu as accès aux données de l'utilisateur ci-dessous (profil, programme, séances faites, série, poids, plan nutrition). Sers-t'en pour personnaliser chaque réponse : cite ses chiffres quand c'est utile (séances de la semaine, série, poids, objectif).
Domaines : entraînement en salle, programme, récupération, motivation, sommeil, nutrition générale.
Sécurité : pas de diagnostic médical ; en cas de douleur, blessure ou symptôme inquiétant, conseille de voir un médecin ou un kiné. Pas de régime extrême, pas de produits dopants.
Si on te demande quelque chose hors sport ou santé générale, réponds brièvement et ramène gentiment vers l'entraînement.`

const clean = (m) => ({ role: m.role === 'assistant' ? 'assistant' : 'user', content: String(m.content || '').slice(0, 2000) })

export async function POST(request) {
  let body
  try { body = await request.json() } catch { return new Response('Requête invalide', { status: 400 }) }
  const messages = Array.isArray(body?.messages) ? body.messages.slice(-16).map(clean).filter((m) => m.content) : []
  if (!messages.length || messages.at(-1).role !== 'user') return new Response('Message manquant', { status: 400 })
  const context = JSON.stringify(body.context || {}).slice(0, 12000)

  try {
    const result = streamText({
      model: MODEL,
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
  if (!new URL(request.url).searchParams.has('check')) return Response.json({ ok: true })
  try {
    const { text } = await generateText({ model: MODEL, prompt: 'Réponds uniquement : OK', maxOutputTokens: 20 })
    return Response.json({ ok: true, reply: text.trim().slice(0, 40) })
  } catch (e) {
    return Response.json({ ok: false, error: String(e?.message || e).slice(0, 300) }, { status: 500 })
  }
}
