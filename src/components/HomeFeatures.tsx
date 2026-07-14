import { useState } from 'react'
import type { Pet } from '~/lib/db'
import { useTheme } from '~/lib/theme'

export function WeeklyDigest({ pets }: { pets: Array<Pet> }) {
  const { darkMode } = useTheme()
  const weekAgo = Date.now() - 7 * 86400000
  const totalFeed = pets.filter(p => p.last_fed_at && p.last_fed_at > weekAgo).length
  const totalWalk = pets.filter(p => p.last_walked_at && p.last_walked_at > weekAgo).length
  const totalPlay = pets.filter(p => p.last_played_at && p.last_played_at > weekAgo).length
  const hasData = totalFeed > 0 || totalWalk > 0 || totalPlay > 0
  if (!hasData) return null
  return (
    <div className={`rounded-xl p-2.5 text-[11px] ${darkMode ? 'bg-blue-900/15 ring-1 ring-blue-800/30' : 'bg-blue-50 ring-1 ring-blue-200'}`}>
      <p className="mb-1 text-[10px] font-bold text-blue-500">This Week</p>
      <div className="flex gap-2 text-[10px]">
        {totalFeed > 0 && <span>🍽️ {totalFeed}</span>}
        {totalWalk > 0 && <span>🚶 {totalWalk}</span>}
        {totalPlay > 0 && <span>🎾 {totalPlay}</span>}
      </div>
    </div>
  )
}

export function AchievementBadges() {
  const { darkMode } = useTheme()
  const isBrowser = typeof window !== 'undefined'
  const badges: Array<{ id: string; icon: string; label: string; check: () => boolean }> = [
    { id: 'first-pet', icon: '🐾', label: 'Pet Parent', check: () => isBrowser && !!localStorage.getItem('statpaw-has-pets') },
    { id: 'fed-5', icon: '🍽️', label: 'Well Fed', check: () => isBrowser && parseInt(localStorage.getItem('statpaw-fed-count') || '0') >= 5 },
    { id: 'walked-10', icon: '🚶', label: 'Walker', check: () => isBrowser && parseInt(localStorage.getItem('statpaw-walk-count') || '0') >= 10 },
    { id: 'trained', icon: '🎓', label: 'Trainer', check: () => isBrowser && !!localStorage.getItem('statpaw-trained') },
  ]
  const earned = badges.filter(b => b.check())
  if (earned.length === 0) return null
  return (
    <div className="flex flex-wrap gap-1">
      {earned.map(b => (
        <span key={b.id} className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[9px] font-medium ${darkMode ? 'bg-amber-900/30 text-amber-300' : 'bg-amber-100 text-amber-700'}`}>
          {b.icon} {b.label}
        </span>
      ))}
    </div>
  )
}

export function ActivityStreak() {
  const { darkMode } = useTheme()
  if (typeof window === 'undefined') return null

  const today = new Date().toDateString()
  const lastActive = localStorage.getItem('statpaw-streak-date')
  const streak = parseInt(localStorage.getItem('statpaw-streak-count') || '0')

  if (streak === 0) return null

  const isToday = lastActive === today
  const flameColor = streak >= 7 ? 'text-orange-500' : streak >= 3 ? 'text-amber-500' : 'text-gray-400'

  return (
    <div className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold ${darkMode ? 'bg-gray-800 ring-1 ring-gray-700' : 'bg-white shadow-sm'}`}>
      <span className={`text-sm ${isToday ? 'animate-pulse' : ''}`}>{streak >= 7 ? '🔥' : streak >= 3 ? '🔥' : '✨'}</span>
      <span className={flameColor}>{streak} day{streak !== 1 ? 's' : ''}</span>
      {!isToday && <span className="text-[9px] text-gray-400">· log today to keep it!</span>}
    </div>
  )
}

export function logStreakActivity() {
  if (typeof window === 'undefined') return
  const today = new Date().toDateString()
  const lastActive = localStorage.getItem('statpaw-streak-date')
  const currentStreak = parseInt(localStorage.getItem('statpaw-streak-count') || '0')

  if (lastActive === today) return

  const yesterday = new Date(Date.now() - 86400000).toDateString()
  if (lastActive === yesterday) {
    localStorage.setItem('statpaw-streak-count', String(currentStreak + 1))
  } else {
    localStorage.setItem('statpaw-streak-count', '1')
  }
  localStorage.setItem('statpaw-streak-date', today)
}

export function LostPetAlert({ pet }: { pet: Pet }) {
  const { darkMode } = useTheme()
  const [active, setActive] = useState(false)
  const [error, setError] = useState('')
  const activate = () => {
    if (typeof navigator === 'undefined') return
    if (!('geolocation' in navigator)) { setError('Geolocation not available'); return }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setActive(true)
        const text = `LOST: ${pet.name} (${pet.breed || pet.species}) — Last seen near ${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)}. Contact immediately!`
        navigator.clipboard?.writeText(text).catch(() => {})
        if (navigator.share) navigator.share({ title: `Lost ${pet.name}`, text }).catch(() => {})
      },
      () => setError('Location permission denied'),
      { timeout: 10000 }
    )
  }
  return (
    <div className="flex flex-col gap-0.5">
      <button onClick={activate} disabled={active}
        className={`flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-bold transition-all whitespace-nowrap ${active ? 'bg-green-500 text-white' : darkMode ? 'bg-red-900/30 text-red-300 hover:bg-red-900/50' : 'bg-red-50 text-red-700 hover:bg-red-100'}`}>
        {active ? '✓ Alert Sent' : '🚨 Lost Pet'}
      </button>
      {error && <span className="text-[8px] text-red-500">{error}</span>}
    </div>
  )
}

export function ExportData({ pets }: { pets: Array<Pet> }) {
  const { darkMode } = useTheme()
  const [showMenu, setShowMenu] = useState(false)

  const download = (content: string, filename: string, mime: string) => {
    const blob = new Blob([content], { type: mime })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url; a.download = filename; a.click()
    URL.revokeObjectURL(url)
  }

  const exportJson = () => {
    try { download(JSON.stringify(pets, null, 2), 'statpaw-pets.json', 'application/json') } catch { alert('Failed to export') }
    setShowMenu(false)
  }

  const exportCsv = () => {
    const headers = ['Name', 'Species', 'Breed', 'Gender', 'Age', 'Weight', 'Last Fed', 'Last Walked', 'Last Played', 'Microchip', 'Allergies', 'Insurance']
    const rows = pets.map(p => [
      p.name, p.species, p.breed ?? '', p.gender ?? '', p.age ?? '', p.weight ?? '',
      p.last_fed_at ? new Date(p.last_fed_at).toLocaleString() : '',
      p.last_walked_at ? new Date(p.last_walked_at).toLocaleString() : '',
      p.last_played_at ? new Date(p.last_played_at).toLocaleString() : '',
      p.microchip ?? '', p.allergies ?? '', p.insurance_provider ?? '',
    ])
    const csv = [headers, ...rows].map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n')
    try { download(csv, 'statpaw-pets.csv', 'text/csv') } catch { alert('Failed to export') }
    setShowMenu(false)
  }

  return (
    <div className="relative">
      <button onClick={() => setShowMenu(!showMenu)} className={`rounded-lg px-2.5 py-1.5 text-[10px] font-medium ${darkMode ? 'bg-gray-700 text-gray-300 hover:bg-gray-600' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>
        📥 Export
      </button>
      {showMenu && (
        <div className={`absolute right-0 z-20 mt-1 w-32 rounded-xl border p-1 shadow-lg ${darkMode ? 'border-gray-700 bg-gray-800' : 'border-gray-200 bg-white'}`}>
          <button onClick={exportCsv} className={`block w-full rounded-lg px-3 py-2 text-left text-[10px] font-medium ${darkMode ? 'text-gray-300 hover:bg-gray-700' : 'text-gray-700 hover:bg-gray-100'}`}>📊 CSV</button>
          <button onClick={exportJson} className={`block w-full rounded-lg px-3 py-2 text-left text-[10px] font-medium ${darkMode ? 'text-gray-300 hover:bg-gray-700' : 'text-gray-700 hover:bg-gray-100'}`}>📄 JSON</button>
        </div>
      )}
    </div>
  )
}
