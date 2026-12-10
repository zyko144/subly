// Grind : service worker (v3) : notifications + l'appli marche sans réseau
const CACHE = 'grind-v5'
const SHELL = ['/', '/index.html', '/manifest.webmanifest', '/favicon.svg', '/icon-192.png', '/icon-512.png', '/apple-touch-icon.png']

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).catch(() => {}).then(() => self.skipWaiting()))
})
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('grind-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()))
})

// Stratégies de cache :
// - pages : réseau d'abord (toujours la dernière version), sinon la copie gardée -> l'appli s'ouvre sans réseau
// - fichiers de l'appli (/assets, images, polices) : copie gardée d'abord, mise à jour en fond
// - API (coach, serveur) : jamais en cache
self.addEventListener('fetch', (e) => {
  const req = e.request
  if (req.method !== 'GET') return
  const url = new URL(req.url)
  if (url.pathname.startsWith('/api/') || url.hostname.endsWith('supabase.co')) return
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then((r) => { const copy = r.clone(); if (r.ok && !/^\/(site|privacy)/.test(url.pathname)) caches.open(CACHE).then((c) => c.put('/index.html', copy)); return r })
      .catch(async () => (await caches.match(url.pathname.startsWith('/site') ? req : '/index.html')) || (await caches.match('/')) || Response.error()))
    return
  }
  const same = url.origin === self.location.origin
  const fonts = url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com'
  if (!same && !fonts) return
  e.respondWith(caches.match(req).then((hit) => {
    const net = fetch(req).then((r) => { if (r.ok || r.type === 'opaque') { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(req, copy)) } return r }).catch(() => hit)
    return hit || net
  }))
})

self.addEventListener('push', (e) => {
  let d = {}
  try { d = e.data ? e.data.json() : {} } catch { d = { body: e.data && e.data.text() } }
  // Pas de tag fixe : une notif qui en remplace une autre peut arriver sans son ni vibration
  e.waitUntil(self.registration.showNotification(d.title || 'Grind', {
    body: d.body || '', icon: '/icon-192.png', badge: '/icon-192.png', data: { url: d.url || '/' },
    tag: `${d.tag || 'grind'}-${Date.now()}`, renotify: true, silent: false, vibrate: [400, 150, 400],
  }))
})

self.addEventListener('notificationclick', (e) => {
  e.notification.close()
  const url = (e.notification.data && e.notification.data.url) || '/'
  e.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
    for (const c of all) { if ('focus' in c) { await c.navigate(url).catch(() => {}); return c.focus() } }
    return self.clients.openWindow(url)
  })())
})
