// Trade Journal Service Worker — offline support + fast icon updates.
// Strategy: stale-while-revalidate.

const CACHE_NAME = 'trade-journal-v2'
const STATIC_ASSETS = [
  '/', '/dashboard', '/login', '/signup',
  '/icon.svg', '/apple-icon.png', '/manifest.json',
  '/privacy-policy.html', '/terms-of-service.html',
]

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(STATIC_ASSETS).catch(() => {})))
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => Promise.all(cacheNames.filter((name) => name !== CACHE_NAME).map((name) => caches.delete(name))))
  )
  self.clients.claim()
})

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET' || event.request.url.includes('/api/')) return
  event.respondWith(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.match(event.request).then((cached) => {
        const networkFetch = fetch(event.request)
          .then((response) => {
            if (response && response.status === 200 && response.type === 'basic') {
              const responseClone = response.clone()
              cache.put(event.request, responseClone)
            }
            return response
          })
          .catch(() => {
            if (event.request.mode === 'navigate') return cache.match('/')
            return cached
          })
        return cached || networkFetch
      })
    })
  )
})
