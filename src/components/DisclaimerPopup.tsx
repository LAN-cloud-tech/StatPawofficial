import { useState, useEffect } from 'react'
import { useTheme } from '~/lib/theme'

export function DisclaimerPopup() {
  const { darkMode } = useTheme()
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const dismissed = localStorage.getItem('statpaw-disclaimer-dismissed')
    if (!dismissed) setVisible(true)
  }, [])

  const dismiss = () => {
    localStorage.setItem('statpaw-disclaimer-dismissed', 'true')
    setVisible(false)
  }

  if (!visible) return null

  const bg = darkMode ? 'bg-gray-900' : 'bg-white'

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-black/60 backdrop-blur-sm" onClick={dismiss} />
      <div className={`relative max-w-md rounded-2xl p-6 shadow-2xl animate-slideUp ${bg}`}>
        <div className="mb-3 text-center text-3xl">⚠️</div>
        <h3 className={`mb-2 text-center text-lg font-bold ${darkMode ? 'text-gray-100' : 'text-gray-900'}`}>⚠️ Please Read</h3>
        <p className={`text-xs leading-relaxed ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>
          StatPaw provides general care information and is <strong>not a substitute for professional veterinary advice</strong>.
          Always consult your veterinarian for medical decisions. We are not liable for any misuse of information provided here.
          If your pet shows signs of illness or injury, <strong>seek veterinary care immediately</strong>.
        </p>
        <button onClick={dismiss}
          className="mt-5 w-full rounded-xl bg-blue-500 py-3 text-sm font-bold text-white transition-colors hover:bg-blue-600"
        >Got it</button>
      </div>
    </div>
  )
}