const CACHE_NAME = 'petkind-v1'
const STATIC_ASSETS = [
  '/',
  '/manifest.json',
  '/icon-192.png',
  '/icon-512.png',
  '/apple-touch-icon.png',
  '/favicon.ico',
]

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(STATIC_ASSETS)).catch(() => {})
  )
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  )
  self.clients.claim()
})

// Periodic background sync for overdue activity notifications
self.addEventListener('periodicsync', (event) => {
  if (event.tag === 'petkind-check-overdue') {
    event.waitUntil(checkOverdueAndNotify())
  }
})

async function checkOverdueAndNotify() {
  try {
    const allClients = await self.clients.matchAll({ type: 'window' })
    if (allClients.length > 0) return // app is open, let it handle notifications

    const stored = await new Promise((resolve) => {
      const req = indexedDB.open('petkind-sw')
      req.onsuccess = () => {
        const db = req.result
        if (!db.objectStoreNames.contains('overdue')) { resolve([]); return }
        const tx = db.transaction('overdue', 'readonly')
        const store = tx.objectStore('overdue')
        const getAll = store.getAll()
        getAll.onsuccess = () => resolve(getAll.result || [])
        getAll.onerror = () => resolve([])
      }
      req.onerror = () => resolve([])
      req.onupgradeneeded = () => { req.result.createObjectStore('overdue', { keyPath: 'key' }) }
    })

    for (const item of stored) {
      if (item && item.petName && item.activity) {
        self.registration.showNotification(`⏰ ${item.petName}`, {
          body: `${item.activity} is overdue!`,
          icon: '/icon-192.png',
          tag: `petkind-${item.key}`,
          vibrate: [200, 100, 200],
        })
      }
    }
  } catch {}
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET') return

  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((res) => {
          const copy = res.clone()
          caches.open(CACHE_NAME).then((cache) => cache.put('/', copy))
          return res
        })
        .catch(() => caches.match('/').then((r) => r || caches.match('/index.html')))
    )
    return
  }

  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached
      return fetch(request).then((res) => {
        if (res.ok && res.type === 'basic') {
          const copy = res.clone()
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy))
        }
        return res
      }).catch(() => cached)
    })
  )
})
