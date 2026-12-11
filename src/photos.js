// Photos de progrès : rangées dans le téléphone (IndexedDB), jamais envoyées sur Internet.
// L'état de l'appli garde seulement la liste (id + date), les images sont à part car trop lourdes pour localStorage.
import { setState, dkey } from './store'

const DB = 'grind-photos', STORE = 'p'
let dbp = null
const db = () => (dbp ||= new Promise((ok, ko) => {
  const r = indexedDB.open(DB, 1)
  r.onupgradeneeded = () => r.result.createObjectStore(STORE)
  r.onsuccess = () => ok(r.result)
  r.onerror = () => ko(r.error)
}))
const tx = async (mode, fn) => { const d = await db(); return new Promise((ok, ko) => { const t = d.transaction(STORE, mode); const req = fn(t.objectStore(STORE)); t.oncomplete = () => ok(req?.result); t.onerror = () => ko(t.error) }) }

export const getPhoto = (id) => tx('readonly', (st) => st.get(id))
const urls = new Map()
// URL affichable d'une photo (gardée en mémoire pour ne pas la recréer à chaque rendu)
export async function photoUrl(id) {
  if (urls.has(id)) return urls.get(id)
  const b = await getPhoto(id)
  if (!b) return null
  const u = URL.createObjectURL(b); urls.set(id, u); return u
}

// Réduit l'image (1080 px de haut max) et l'enregistre
export async function savePhoto(source, mirror = false) {
  const w0 = source.videoWidth || source.naturalWidth || source.width, h0 = source.videoHeight || source.naturalHeight || source.height
  const scale = Math.min(1, 1080 / h0)
  const c = document.createElement('canvas'); c.width = Math.round(w0 * scale); c.height = Math.round(h0 * scale)
  const g = c.getContext('2d')
  if (mirror) { g.translate(c.width, 0); g.scale(-1, 1) }
  g.drawImage(source, 0, 0, c.width, c.height)
  const blob = await new Promise((ok) => c.toBlob(ok, 'image/jpeg', 0.82))
  const id = 'p' + Date.now()
  await tx('readwrite', (st) => st.put(blob, id))
  setState((s) => ({ ...s, photos: [...(s.photos || []), { id, day: dkey(), at: Date.now() }] }))
  return id
}

export async function deletePhoto(id) {
  await tx('readwrite', (st) => st.delete(id))
  if (urls.has(id)) { URL.revokeObjectURL(urls.get(id)); urls.delete(id) }
  setState((s) => ({ ...s, photos: (s.photos || []).filter((p) => p.id !== id) }))
}

// Une photo par mois : on la propose si la dernière a plus de 28 jours
export const photoDue = (s) => { const last = (s.photos || []).at(-1); return !last || Date.now() - last.at > 28 * 864e5 }
