import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useTheme } from '~/lib/theme'
import { BREEDS, getBreedNotes } from '~/lib/breeds'
import { addPet } from '~/lib/db'
import { haptic } from '~/lib/haptic'

interface AddPetModalProps { isOpen: boolean; onClose: () => void; ownerId: string; purchasedUpgrade: boolean; petCount: number }

const SPECIES = [
  { value: 'cat', label: 'Cat', icon: '🐱', free: true },
  { value: 'dog', label: 'Dog', icon: '🐶', free: true },
  { value: 'bird', label: 'Bird', icon: '🐦', free: false },
  { value: 'fish', label: 'Fish', icon: '🐟', free: false },
  { value: 'reptile', label: 'Reptile', icon: '🦎', free: false },
  { value: 'small_mammal', label: 'Small Mammal', icon: '🐹', free: false },
  { value: 'spider', label: 'Spider', icon: '🕷️', free: false },
]

export function AddPetModal({ isOpen, onClose, ownerId, purchasedUpgrade, petCount }: AddPetModalProps) {
  const { darkMode } = useTheme()
  const queryClient = useQueryClient()
  const addPetMut = useMutation({
    mutationFn: (args: Parameters<typeof addPet>[0]) => addPet(args),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['pets', ownerId] }),
  })
  const [step, setStep] = useState(1)
  const [name, setName] = useState('')
  const [species, setSpecies] = useState('cat')
  const [breed, setBreed] = useState('')
  const [gender, setGender] = useState<'male' | 'female' | ''>('')
  const [age, setAge] = useState('')
  const [weight, setWeight] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const atFreeLimit = !purchasedUpgrade && petCount >= 2

  const breedList = BREEDS[species] ?? []
  const breedNote = breed ? getBreedNotes(species, breed) : null

  if (!isOpen) return null

  const reset = () => { setName(''); setSpecies('cat'); setBreed(''); setGender(''); setAge(''); setWeight(''); setStep(1); setError('') }

  const handleClose = () => { reset(); onClose() }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return
    if (atFreeLimit) { setError('Free limit reached! Upgrade to Premium to add unlimited pets.'); return }
    setSubmitting(true); setError('')
    try {
      await addPetMut.mutateAsync({ name: name.trim(), species, breed: breed || undefined, gender: gender || undefined, age: age ? parseFloat(age) : undefined, weight: weight ? parseFloat(weight) : undefined, ownerId })
      haptic('success')
      reset(); onClose()
    } catch (err: any) { setError(err.message || 'Failed to add pet') }
    finally { setSubmitting(false) }
  }

  const bg = darkMode ? 'bg-gray-900' : 'bg-white'
  const text = darkMode ? 'text-gray-100' : 'text-gray-900'
  const inputBg = darkMode ? 'bg-gray-800 border-gray-700' : 'bg-gray-50 border-gray-200'
  const labelText = darkMode ? 'text-gray-300' : 'text-gray-700'
  const muted = darkMode ? 'text-gray-400' : 'text-gray-500'

  const canProceed = step === 1 ? name.trim().length > 0 : true

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="fixed inset-0 bg-black/50 backdrop-blur-sm" onClick={handleClose} />
      <div className={`relative w-full max-w-md rounded-t-2xl sm:rounded-2xl p-5 shadow-xl max-h-[92vh] overflow-y-auto animate-slideUp ${bg} ${text}`} style={{ paddingBottom: 'calc(1.25rem + env(safe-area-inset-bottom))' }}>
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            {step > 1 && (
              <button onClick={() => { setStep(step - 1); setError('') }} className={`rounded-lg p-2 ${darkMode ? 'hover:bg-gray-800' : 'hover:bg-gray-100'}`}>
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
              </button>
            )}
            <h2 className="text-xl font-bold">Add New Pet</h2>
          </div>
          <button onClick={handleClose} className={`rounded-lg p-2 ${darkMode ? 'hover:bg-gray-800' : 'hover:bg-gray-100'}`}>
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>

        {/* Progress dots */}
        <div className="mb-5 flex justify-center gap-2">
          {[1, 2, 3].map(s => (
            <div key={s} className={`h-1.5 rounded-full transition-all ${s === step ? 'w-8 bg-blue-500' : s < step ? 'w-1.5 bg-blue-400' : 'w-1.5 ' + (darkMode ? 'bg-gray-700' : 'bg-gray-200')}`} />
          ))}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Step 1: Name & Species */}
          {step === 1 && (
            <>
              <div>
                <label className={`mb-1.5 block text-sm font-medium ${labelText}`}>Pet Name *</label>
                <input value={name} onChange={(e) => setName(e.target.value)} autoFocus
                  className={`w-full rounded-xl border px-4 py-3 text-base ${inputBg} ${text} focus:outline-none focus:ring-2 focus:ring-blue-500`}
                  placeholder="Enter pet name" required />
              </div>
              <div>
                <label className={`mb-1.5 block text-sm font-medium ${labelText}`}>Species *</label>
                <div className="grid grid-cols-4 gap-2">
                  {SPECIES.map((s) => (
                    <button key={s.value} type="button" onClick={() => { haptic('light'); setSpecies(s.value); setBreed('') }}
                      className={`flex flex-col items-center gap-1 rounded-xl border p-2.5 transition-all ${species === s.value ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/30 scale-105' : darkMode ? 'border-gray-700 hover:bg-gray-800' : 'border-gray-200 hover:bg-gray-50'}`}>
                      <span className="text-2xl">{s.icon}</span>
                      <span className={`text-[10px] font-medium ${species === s.value ? 'text-blue-600 dark:text-blue-400' : muted}`}>{s.label}</span>
                      {!s.free && <span className="text-[8px] text-amber-500">★</span>}
                    </button>
                  ))}
                </div>
              </div>
              <button type="button" onClick={() => { if (canProceed) { haptic('light'); setStep(2) } }} disabled={!canProceed}
                className={`w-full rounded-xl py-3.5 text-sm font-bold text-white transition-all ${canProceed ? 'bg-blue-600 hover:bg-blue-500 active:scale-95' : 'bg-blue-300 cursor-not-allowed'}`}>
                Continue →
              </button>
            </>
          )}

          {/* Step 2: Breed & Gender */}
          {step === 2 && (
            <>
              <div>
                <label className={`mb-1.5 block text-sm font-medium ${labelText}`}>Breed</label>
                <select value={breed} onChange={(e) => setBreed(e.target.value)}
                  className={`w-full rounded-xl border px-4 py-3 ${inputBg} ${text} focus:outline-none focus:ring-2 focus:ring-blue-500`}>
                  <option value="">Select a breed (optional)...</option>
                  {breedList.map((b) => <option key={b.breed} value={b.breed}>{b.breed}</option>)}
                </select>
                {breedNote && (
                  <div className={`mt-2 rounded-lg p-2.5 text-xs leading-relaxed ${darkMode ? 'bg-blue-900/20 text-blue-200' : 'bg-blue-50 text-blue-700'}`}>
                    💡 {breedNote}
                  </div>
                )}
              </div>
              <div>
                <label className={`mb-1.5 block text-sm font-medium ${labelText}`}>Gender</label>
                <div className="grid grid-cols-3 gap-2">
                  <button type="button" onClick={() => { haptic('light'); setGender('male') }}
                    className={`rounded-xl border py-3 text-sm font-medium transition-all ${gender === 'male' ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/30' : darkMode ? 'border-gray-700 hover:bg-gray-800' : 'border-gray-200 hover:bg-gray-50'}`}>
                    ♂ Male
                  </button>
                  <button type="button" onClick={() => { haptic('light'); setGender('female') }}
                    className={`rounded-xl border py-3 text-sm font-medium transition-all ${gender === 'female' ? 'border-pink-500 bg-pink-50 dark:bg-pink-900/30' : darkMode ? 'border-gray-700 hover:bg-gray-800' : 'border-gray-200 hover:bg-gray-50'}`}>
                    ♀ Female
                  </button>
                  <button type="button" onClick={() => { haptic('light'); setGender('') }}
                    className={`rounded-xl border py-3 text-sm font-medium transition-all ${gender === '' ? 'border-gray-400 bg-gray-50 dark:bg-gray-800' : darkMode ? 'border-gray-700 hover:bg-gray-800' : 'border-gray-200 hover:bg-gray-50'}`}>
                    ? Skip
                  </button>
                </div>
              </div>
              <button type="button" onClick={() => { haptic('light'); setStep(3) }}
                className="w-full rounded-xl py-3.5 text-sm font-bold text-white bg-blue-600 hover:bg-blue-500 active:scale-95 transition-all">
                Continue →
              </button>
            </>
          )}

          {/* Step 3: Age & Weight */}
          {step === 3 && (
            <>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={`mb-1.5 block text-sm font-medium ${labelText}`}>Age (years)</label>
                  <input type="number" min="0" step="0.5" value={age} onChange={(e) => setAge(e.target.value)} autoFocus
                    className={`w-full rounded-xl border px-4 py-3 ${inputBg} ${text} focus:outline-none focus:ring-2 focus:ring-blue-500`} placeholder="0" />
                </div>
                <div>
                  <label className={`mb-1.5 block text-sm font-medium ${labelText}`}>Weight (kg)</label>
                  <input type="number" min="0" step="0.1" value={weight} onChange={(e) => setWeight(e.target.value)}
                    className={`w-full rounded-xl border px-4 py-3 ${inputBg} ${text} focus:outline-none focus:ring-2 focus:ring-blue-500`} placeholder="0" />
                </div>
              </div>
              <p className={`text-xs ${muted}`}>Both fields are optional — you can update them later in your pet's profile.</p>
              {atFreeLimit && (
                <div className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-center dark:border-amber-600 dark:bg-amber-900/20">
                  <p className="text-sm font-bold text-amber-700 dark:text-amber-400">⭐ Free limit reached (2 pets)</p>
                  <p className="text-xs text-amber-600 dark:text-amber-300">Upgrade to Premium for unlimited pets!</p>
                </div>
              )}
              {error && <div className="rounded-xl border border-red-300 bg-red-50 p-3 text-center text-sm text-red-700 dark:border-red-600 dark:bg-red-900/20 dark:text-red-400">{error}</div>}
              <button type="submit" disabled={submitting || atFreeLimit}
                className={`w-full rounded-xl py-3.5 text-sm font-bold text-white transition-all active:scale-95 ${submitting || atFreeLimit ? 'bg-blue-400 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-500'}`}>
                {submitting ? 'Adding...' : '🐾 Add Pet'}
              </button>
            </>
          )}
        </form>
      </div>
    </div>
  )
}
