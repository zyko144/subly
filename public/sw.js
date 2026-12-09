// Grind : service worker pour les notifications (v2)
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()))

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
