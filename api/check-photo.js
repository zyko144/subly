// Vérifie qu'une photo « Mon pourquoi » montre bien un physique (une personne, son corps), pas n'importe quoi.
// La photo n'est pas stockée : elle est juste analysée puis oubliée.
import { generateText } from 'ai'
import { createGoogleGenerativeAI } from '@ai-sdk/google'

export const config = { maxDuration: 30 }
const KEYS = (process.env.GEMINI_API_KEY || '').split(/[;,\s]+/).map((k) => k.trim()).filter(Boolean)
const MODELS = (process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite;gemini-3.1-flash-lite').split(/[;,\s]+/).filter(Boolean)
const providers = KEYS.map((apiKey) => createGoogleGenerativeAI({ apiKey }))

const PROMPT = `Tu vérifies une photo pour une appli de musculation. L'utilisateur doit envoyer une photo de son physique (son corps) : selfie dans le miroir, photo torse, photo en tenue de sport, photo du corps entier, etc.
Réponds par un seul mot :
- OUI si la photo montre clairement le corps d'une vraie personne (au moins le buste), même habillée.
- NON si c'est autre chose : paysage, objet, animal, mème, capture d'écran, dessin, texte, visage seul en gros plan, photo floue où on ne voit personne, ou nudité explicite.`

export async function POST(request) {
  if (!providers.length) return Response.json({ ok: true, skipped: true })
  let body
  try { body = await request.json() } catch { return Response.json({ ok: false, error: 'Requête invalide' }, { status: 400 }) }
  const img = String(body?.image || '')
  const m = img.match(/^data:image\/(jpeg|png|webp);base64,(.+)$/)
  if (!m || m[2].length > 700000) return Response.json({ ok: false, error: 'Photo invalide ou trop lourde' }, { status: 400 })
  for (const provider of providers) for (const modelId of MODELS) {
    try {
      const { text, finishReason } = await generateText({
        model: provider(modelId), maxOutputTokens: 200, temperature: 0, maxRetries: 0,
        messages: [{ role: 'user', content: [{ type: 'text', text: PROMPT }, { type: 'image', image: m[2], mediaType: `image/${m[1]}` }] }],
      })
      if (!text.trim() && finishReason !== 'content-filter') throw new Error(`réponse vide (${finishReason})`) // coupé : on essaie la suite
      const yes = /^\s*oui/i.test(text)
      return Response.json({ ok: yes, error: yes ? null : "On ne voit pas ton physique sur cette photo. Prends-toi en photo (miroir, torse, corps entier)." })
    } catch (e) { console.error(`check-photo ${modelId}:`, String(e?.message || e).slice(0, 160)) }
  }
  // IA indisponible : on ne bloque pas l'utilisateur
  return Response.json({ ok: true, skipped: true })
}

// Appli native (iOS/Android) : autorise l'appel depuis capacitor://localhost
export function OPTIONS() { return new Response(null, { status: 204 }) }
