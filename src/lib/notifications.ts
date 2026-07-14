// Browser notification manager for overdue pet activities
let permissionGranted = false

export function requestNotificationPermission() {
  if (!('Notification' in window)) return false
  if (Notification.permission === 'granted') { permissionGranted = true; return true }
  if (Notification.permission === 'denied') return false
  Notification.requestPermission().then((p) => { permissionGranted = p === 'granted' })
  return false
}

export function sendPetNotification(title: string, body: string) {
  if (!('Notification' in window) || Notification.permission !== 'granted') return
  try {
    new Notification(title, { body, icon: '/icon-192.png', tag: 'statpaw' })
  } catch { /* silent fail */ }
}

// Check overdue items and notify once per session
const notified = new Set<string>()

export function checkAndNotify(overdueItems: Array<{ petName: string; activity: string }>) {
  if (!permissionGranted && 'Notification' in window && Notification.permission === 'granted') permissionGranted = true
  if (!permissionGranted) return
  for (const item of overdueItems) {
    const key = `${item.petName}-${item.activity}`
    if (!notified.has(key)) {
      notified.add(key)
      sendPetNotification(`⏰ ${item.petName}`, `${item.activity} is overdue!`)
    }
  }
}

// Store overdue items in IndexedDB for the service worker to access
function storeOverdueForSW(items: Array<{ petName: string; activity: string }>) {
  try {
    const req = indexedDB.open('statpaw-sw', 1)
    req.onupgradeneeded = () => {
      const db = req.result
      if (!db.objectStoreNames.contains('overdue')) {
        db.createObjectStore('overdue', { keyPath: 'key' })
      }
    }
    req.onsuccess = () => {
      const db = req.result
      if (!db.objectStoreNames.contains('overdue')) return
      const tx = db.transaction('overdue', 'readwrite')
      const store = tx.objectStore('overdue')
      store.clear()
      items.forEach((item, i) => {
        store.put({ key: `${i}`, petName: item.petName, activity: item.activity })
      })
    }
  } catch {}
}

// Register periodic background sync
export async function registerBackgroundSync() {
  if (!('serviceWorker' in navigator)) return
  if (!('PeriodicSyncManager' in window)) return
  try {
    const reg = await navigator.serviceWorker.ready as ServiceWorkerRegistration & { periodicSync?: { getTags: () => Promise<Array<string>>; register: (tag: string, options?: { minInterval?: number }) => Promise<void> } }
    if (!reg.periodicSync) return
    const tags = await reg.periodicSync.getTags()
    if (!tags.includes('statpaw-check-overdue')) {
      await reg.periodicSync.register('statpaw-check-overdue', { minInterval: 6 * 60 * 60 * 1000 })
    }
  } catch {}
}

export { storeOverdueForSW }
