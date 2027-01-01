// Zmień wersję przy każdej zmianie plików aplikacji.
const prefix = 'cele-assets-'
const cacheName = prefix + '0.13.0'
const assets = [
  'index.html', 'i18n.js', 'en.js', 'manifest-en.webmanifest', 'art/instalacja-en.png', 'proba.html', 'proba.js', 'trial-store.js', 'cele.css', 'app.js', 'feedback.js', 'notebook.js', 'organize.js', 'dictation.js', 'icon.js', 'share.js', 'goals.js', 'tasks.js', 'task-move.js', 'planner.js', 'projects.js', 'weekly.js', 'relations.js', 'search.js', 'pages.js', 'task-form.js', 'journal.js', 'reading.js', 'store.js', 'pwa.js', 'manifest.webmanifest',
  'font/Inter.woff2', 'font/OFL.txt', 'art/gory.webp', 'art/jezioro.webp',
  'art/instalacja.png', 'art/szlak.svg', 'art/rejs.svg', 'art/cele.svg', 'art/cele-180.png', 'art/cele-192.png', 'art/cele-512.png'
].map(path => new URL(path, self.registration.scope).href)

self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache =>
    cache.addAll(assets.map(url => new Request(url, {cache:'reload'})))
  ))
})

self.addEventListener('message', event => {
  if (event.data === 'activate') event.waitUntil(self.skipWaiting())
})

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys()
    await Promise.all(keys.filter(key => key.startsWith(prefix) && key !== cacheName)
      .map(key => caches.delete(key)))
    await self.clients.claim()
  })())
})

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return
  const url = new URL(event.request.url)
  url.search = ''
  url.hash = ''
  const key = url.href === self.registration.scope ? assets[0] : url.href
  if (!assets.includes(key)) return
  event.respondWith(caches.open(cacheName)
    .then(cache => cache.match(key))
    .catch(() => undefined)
    .then(cached => cached || fetch(event.request)))
})
