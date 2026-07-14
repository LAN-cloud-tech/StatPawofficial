import { useState, useEffect } from 'react'
import { useTheme } from '~/lib/theme'

export function OnboardingWizard({ onComplete, petCount }: { onComplete: () => void; petCount: number }) {
  const { darkMode } = useTheme()
  const [dismissed, setDismissed] = useState(true)
  const [step, setStep] = useState(0)

  useEffect(() => {
    const d = typeof window !== 'undefined' && localStorage.getItem('statpaw-onboarding-done')
    setDismissed(!!d)
  }, [])

  if (dismissed || petCount > 0) return null

  const steps = [
    { icon: '🐾', title: 'Welcome to StatPaw!', text: 'Track feeding, walks, health, training, and more for all your pets. Free for cats and dogs (up to 2 pets).' },
    { icon: '➕', title: 'Add Your First Pet', text: 'Tap the + button to add a pet. Start with name, species, breed, age, and weight. You can always add more details later.' },
    { icon: '🍽️', title: 'Track Daily Care', text: 'Tap any activity button (Feed, Walk, Play, Water) to log it. The app reminds you when it\'s time for the next one.' },
    { icon: '🐶', title: 'Meet Sparky', text: 'Sparky is your AI pet care assistant. Ask about feeding, symptoms, training, or anything pet-related.' },
  ]

  const s = steps[step]
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-black/60 backdrop-blur-sm" onClick={() => { setStep(0); onComplete(); localStorage.setItem('statpaw-onboarding-done', 'true'); setDismissed(true) }} />
      <div className={`relative max-w-sm w-full rounded-2xl p-6 shadow-2xl animate-slideUp ${darkMode ? 'bg-gray-900' : 'bg-white'}`}>
        <div className="mb-4 text-center text-5xl">{s.icon}</div>
        <h3 className={`mb-2 text-center text-lg font-bold ${darkMode ? 'text-gray-100' : 'text-gray-900'}`}>{s.title}</h3>
        <p className={`text-center text-xs leading-relaxed ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>{s.text}</p>
        <div className="mt-5 flex items-center justify-between">
          <div className="flex gap-1.5">
            {steps.map((_, i) => <div key={i} className={`h-1.5 w-5 rounded-full ${i === step ? 'bg-blue-500' : darkMode ? 'bg-gray-700' : 'bg-gray-200'}`} />)}
          </div>
          <div className="flex gap-2">
            {step < steps.length - 1 ? (
              <>
                <button onClick={() => { setStep(0); onComplete(); localStorage.setItem('statpaw-onboarding-done', 'true'); setDismissed(true) }} className={`rounded-lg px-3 py-1.5 text-[11px] font-medium ${darkMode ? 'text-gray-400 hover:bg-gray-800' : 'text-gray-500 hover:bg-gray-100'}`}>Skip</button>
                <button onClick={() => setStep(s => s + 1)} className="rounded-lg bg-blue-500 px-4 py-1.5 text-[11px] font-bold text-white hover:bg-blue-600">Next</button>
              </>
            ) : (
              <button onClick={() => { onComplete(); localStorage.setItem('statpaw-onboarding-done', 'true'); setDismissed(true) }} className="rounded-lg bg-blue-500 px-4 py-1.5 text-[11px] font-bold text-white hover:bg-blue-600">Got it!</button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}