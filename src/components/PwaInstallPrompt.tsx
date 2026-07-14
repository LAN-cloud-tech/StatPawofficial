import { useState, useEffect } from 'react'
import { useTheme } from '~/lib/theme'

type Platform = 'android' | 'ios' | 'desktop'

function detectPlatform(): Platform {
  if (typeof window === 'undefined') return 'desktop'
  const ua = navigator.userAgent.toLowerCase()
  if (ua.includes('iphone') || ua.includes('ipad') || (ua.includes('mac') && 'ontouchend' in document)) return 'ios'
  if (ua.includes('android')) return 'android'
  return 'desktop'
}

function isStandalone() {
  if (typeof window === 'undefined') return false
  return window.matchMedia('(display-mode: standalone)').matches || (navigator as any).standalone === true
}

export function PwaInstallPrompt() {
  const { darkMode } = useTheme()
  const [platform, setPlatform] = useState<Platform>('desktop')
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null)
  const [show, setShow] = useState(false)

  useEffect(() => {
    if (isStandalone()) return
    if (localStorage.getItem('statpaw-pwa-dismissed')) return

    const plat = detectPlatform()
    setPlatform(plat)

    if (plat === 'ios') {
      const timer = setTimeout(() => setShow(true), 3000)
      return () => clearTimeout(timer)
    }

    const handler = (e: Event) => {
      e.preventDefault()
      setDeferredPrompt(e)
      setShow(true)
    }
    window.addEventListener('beforeinstallprompt', handler)
    return () => window.removeEventListener('beforeinstallprompt', handler)
  }, [])

  const install = async () => {
    if (!deferredPrompt) return
    deferredPrompt.prompt()
    const result = await deferredPrompt.userChoice
    if (result.outcome === 'accepted') setShow(false)
    setDeferredPrompt(null)
  }

  const dismiss = () => {
    setShow(false)
    localStorage.setItem('statpaw-pwa-dismissed', 'true')
  }

  if (!show) return null

  const cardBg = darkMode ? 'bg-gray-800 ring-1 ring-gray-700' : 'bg-white ring-1 ring-gray-200'

  return (
    <div className="fixed bottom-24 left-4 right-4 z-50 mx-auto max-w-md animate-slideUp safe-left safe-right">
      <div className={`flex items-start gap-3 rounded-2xl p-4 shadow-xl ${cardBg}`}>
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-500 text-lg text-white">🐾</div>
        <div className="flex-1 min-w-0">
          <p className="text-xs font-bold">Install StatPaw</p>
          {platform === 'ios' ? (
            <>
              <p className={`text-[10px] mt-0.5 ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                Tap <span className="font-bold">Share</span> <span className="inline-block px-1">⎋</span> then <span className="font-bold">Add to Home Screen</span> <span className="inline-block px-1">＋</span>
              </p>
              <p className={`text-[10px] mt-0.5 ${darkMode ? 'text-gray-500' : 'text-gray-400'}`}>
                Works offline, full-screen, like a native app
              </p>
            </>
          ) : (
            <p className={`text-[10px] mt-0.5 ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>
              <span className="font-medium">FREE</span> pet care, right on your home screen
            </p>
          )}
        </div>
        {platform !== 'ios' && (
          <button onClick={install} className="rounded-lg bg-blue-500 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-blue-600 active:scale-95 transition-all">Install</button>
        )}
        <button onClick={dismiss} className={`rounded-lg px-2 py-1.5 text-[11px] font-medium ${darkMode ? 'text-gray-400 hover:bg-gray-700' : 'text-gray-500 hover:bg-gray-100'}`}>✕</button>
      </div>
    </div>
  )
}
