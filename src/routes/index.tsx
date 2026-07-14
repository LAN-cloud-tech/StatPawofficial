import { createFileRoute } from '@tanstack/react-router'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useTheme } from '~/lib/theme'
import { useState, useEffect, useRef, useCallback } from 'react'
import { AddPetModal } from '~/components/AddPetModal'
import { PetDetailCard } from '~/components/PetDetailCard'
import { ExploreTab } from '~/components/ExploreTab'
import { SparkyAssistant } from '~/components/SparkyAssistant'
import { PwaInstallPrompt } from '~/components/PwaInstallPrompt'
import { OnboardingWizard } from '~/components/OnboardingWizard'
import { WeeklyDigest, AchievementBadges, LostPetAlert, ExportData, ActivityStreak } from '~/components/HomeFeatures'
import { TextSizeControl } from '~/components/VoiceTracker'
import { requestNotificationPermission, checkAndNotify, storeOverdueForSW, registerBackgroundSync } from '~/lib/notifications'
import { listPets, checkPremium, purchaseUpgrade } from '~/lib/db'

export const Route = createFileRoute('/')({ component: Home })

function Home() {
  const { darkMode, toggleDarkMode } = useTheme()
  const [activeTab, setActiveTab] = useState<'home' | 'ai' | 'explore'>('home')
  const [showAddPet, setShowAddPet] = useState(false)
  const ownerId = 'default-user'
  const queryClient = useQueryClient()

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const action = params.get('action')
    if (action === 'add-pet') setShowAddPet(true)
    else if (action === 'sparky') setActiveTab('ai')
    else if (action === 'explore') setActiveTab('explore')
    if (action) window.history.replaceState({}, '', '/')
  }, [])

  const { data: pets = [], isLoading: petsLoading, error: petsError } = useQuery({ queryKey: ['pets', ownerId], queryFn: () => listPets(ownerId) })
  const { data: purchasedUpgrade = false } = useQuery({ queryKey: ['premium', ownerId], queryFn: () => checkPremium(ownerId) })
  const purchaseMut = useMutation({ mutationFn: () => purchaseUpgrade(ownerId), onSuccess: () => queryClient.invalidateQueries({ queryKey: ['premium', ownerId] }) })

  const [refreshing, setRefreshing] = useState(false)
  const touchStartY = useRef(0)
  const [pullDistance, setPullDistance] = useState(0)
  const contentRef = useRef<HTMLDivElement>(null)

  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    if (window.scrollY <= 0) { touchStartY.current = e.touches[0].clientY }
  }, [])

  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    if (touchStartY.current > 0 && window.scrollY <= 0) {
      const dist = e.touches[0].clientY - touchStartY.current
      if (dist > 0) setPullDistance(Math.min(dist * 0.5, 80))
    }
  }, [])

  const handleTouchEnd = useCallback(() => {
    if (pullDistance > 50 && !refreshing) {
      setRefreshing(true)
      queryClient.invalidateQueries({ type: 'active' }).finally(() => {
        setTimeout(() => { setRefreshing(false) }, 600)
      })
    }
    setPullDistance(0); touchStartY.current = 0
  }, [pullDistance, refreshing, queryClient])

  useEffect(() => { requestNotificationPermission(); registerBackgroundSync() }, [])

  const [overdueCount, setOverdueCount] = useState(0)
  const [dueToday, setDueToday] = useState(0)
  const statsInterval = useRef<ReturnType<typeof setInterval> | null>(null)

  useEffect(() => {
    if (statsInterval.current) clearInterval(statsInterval.current)

    const updateStats = () => {
      let overdue = 0
      let today = 0
      const overdueItems: { petName: string; activity: string }[] = []

      for (const pet of pets) {
        const checks: [string, number | null, number][] = [
          ['Feed', pet.last_fed_at, 12], ['Walk', pet.last_walked_at, 12],
          ['Play', pet.last_played_at, 12], ['Water', pet.last_water_change_at, 24],
          ['Litter', pet.last_litter_change_at, 24], ['Cage', pet.last_cage_clean_at, 24],
        ]
        for (const [label, ts, hours] of checks) {
          if (!ts) { today++; continue }
          const elapsed = Date.now() - ts
          if (elapsed > hours * 3600000) { overdue++; overdueItems.push({ petName: pet.name, activity: label }) }
          if (elapsed > hours * 3600000 * 0.8) today++
        }
      }
      setOverdueCount(overdue)
      setDueToday(today)
      checkAndNotify(overdueItems)
      storeOverdueForSW(overdueItems)
    }

    updateStats()
    statsInterval.current = setInterval(updateStats, 30000)
    return () => { if (statsInterval.current) clearInterval(statsInterval.current) }
  }, [pets])

  const bg = darkMode ? 'bg-gray-950 text-gray-100' : 'bg-gray-50 text-gray-900'
  const headerBg = darkMode ? 'border-gray-800 bg-gray-950/90' : 'border-gray-200 bg-white/90'
  const muted = darkMode ? 'text-gray-400' : 'text-gray-500'
  const tabBarBg = darkMode ? 'border-gray-700 bg-gray-900/90' : 'border-gray-200 bg-white/90'

  return (
    <div className={`min-h-screen pb-28 ${bg}`} style={{ paddingBottom: 'calc(7rem + env(safe-area-inset-bottom))' }}>
      {pullDistance > 10 && (
        <div className="fixed left-0 right-0 top-0 z-50 flex items-center justify-center pt-4" style={{ opacity: pullDistance / 50 }}>
          <div className={`rounded-full px-4 py-2 text-xs font-medium shadow-lg ${darkMode ? 'bg-gray-800 text-gray-200' : 'bg-white text-gray-700'}`}>
            {refreshing ? '⟳ Refreshing...' : '↓ Pull to refresh'}
          </div>
        </div>
      )}

      <header className={`sticky top-0 z-10 border-b px-4 py-3 glass ${headerBg} safe-top`} style={{ paddingTop: 'calc(0.75rem + env(safe-area-inset-top))' }}>
        <div className="mx-auto flex max-w-2xl items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-2xl">🐾</span>
            <h1 className="text-xl font-bold tracking-tight text-gradient">StatPaw</h1>
            {purchasedUpgrade && <span className="rounded-full bg-gradient-to-r from-amber-400 to-yellow-300 px-2.5 py-0.5 text-[10px] font-bold text-gray-900">★ PREMIUM</span>}
          </div>
          <div className="flex items-center gap-2">
            <TextSizeControl />
            {activeTab === 'home' && !purchasedUpgrade && pets.length >= 2 ? (
              <button onClick={() => setActiveTab('explore')} className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-3.5 py-2 text-sm font-bold text-white shadow-sm">⭐ Upgrade</button>
            ) : null}
            <button onClick={toggleDarkMode} className={`rounded-xl p-2.5 text-lg transition-colors ${darkMode ? 'bg-gray-800 text-yellow-400 hover:bg-gray-700' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>{darkMode ? '☀️' : '🌙'}</button>
          </div>
        </div>
      </header>

      <main
        ref={contentRef}
        className="mx-auto max-w-2xl px-4 pt-6"
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        {activeTab === 'home' && (
          <>
            {petsLoading ? (
              <div className="flex items-center justify-center py-20">
                <div className="text-center">
                  <div className="mb-3 text-4xl animate-pulse">🐾</div>
                  <p className={`text-sm ${muted}`}>Loading your pets...</p>
                </div>
              </div>
            ) : petsError ? (
              <div className="rounded-2xl bg-red-50 p-6 text-center dark:bg-red-900/20">
                <p className="text-sm font-bold text-red-600 dark:text-red-400">Failed to load pets</p>
                <p className="text-xs text-red-500 mt-1">{(petsError as Error).message}</p>
                <button onClick={() => queryClient.invalidateQueries({ queryKey: ['pets', ownerId] })} className="mt-3 rounded-lg bg-red-500 px-4 py-2 text-xs font-bold text-white hover:bg-red-600">Retry</button>
              </div>
            ) : pets.length === 0 ? (
              <div className={`rounded-3xl p-10 text-center ${darkMode ? 'bg-gray-800' : 'bg-white'} shadow-sm`}>
                <div className="mb-2 text-6xl">🐾</div>
                <h2 className="mb-2 text-xl font-bold">Welcome to StatPaw!</h2>
                <p className={`mb-6 text-sm ${muted}`}>Add your first pet to start tracking feeding, walking, health, and more.</p>
                <button onClick={() => setShowAddPet(true)} className="inline-flex items-center gap-2 rounded-2xl bg-blue-500 px-6 py-3.5 text-base font-bold text-white shadow-lg hover:bg-blue-600 active:scale-95">+ Add Your First Pet</button>
                <div className="mt-6 flex flex-wrap justify-center gap-3 text-sm"><span>🐱 Cat <span className="text-[10px] text-emerald-500">Free</span></span><span>🐶 Dog <span className="text-[10px] text-emerald-500">Free</span></span><span className="text-amber-500">🌟 Premium unlocks more</span></div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="grid grid-cols-3 gap-2">
                  <div className={`rounded-xl p-3 text-center ${darkMode ? 'bg-gray-800 ring-1 ring-gray-700' : 'bg-white shadow-sm'}`}>
                    <p className="text-lg font-bold text-blue-500">{pets.length}</p>
                    <p className={`text-[10px] font-medium ${muted}`}>Pets</p>
                  </div>
                  <div className={`rounded-xl p-3 text-center ${overdueCount > 0 ? 'bg-red-50 dark:bg-red-900/20 ring-1 ring-red-300' : darkMode ? 'bg-gray-800 ring-1 ring-gray-700' : 'bg-white shadow-sm'}`}>
                    <p className={`text-lg font-bold ${overdueCount > 0 ? 'text-red-500 animate-pulse' : 'text-amber-500'}`}>{overdueCount}</p>
                    <p className={`text-[10px] font-medium ${muted}`}>Overdue</p>
                  </div>
                  <div className={`rounded-xl p-3 text-center ${dueToday > 0 ? 'bg-amber-50 dark:bg-amber-900/20 ring-1 ring-amber-300' : darkMode ? 'bg-gray-800 ring-1 ring-gray-700' : 'bg-white shadow-sm'}`}>
                    <p className="text-lg font-bold text-amber-500">{dueToday}</p>
                    <p className={`text-[10px] font-medium ${muted}`}>Due Today</p>
                  </div>
                </div>

                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1">
                    <WeeklyDigest pets={pets as any} />
                  </div>
                  {pets.length > 0 && (
                    <LostPetAlert pet={pets[0] as any} />
                  )}
                </div>
                <AchievementBadges />
                <ActivityStreak />

                <div className="flex items-center justify-between">
                  <h2 className="text-2xl font-bold">Your Pets</h2>
                  <div className="flex items-center gap-2">
                    <ExportData pets={pets as any} />
                    {overdueCount > 0 && <span className="rounded-full bg-red-500 px-2.5 py-0.5 text-[11px] font-bold text-white animate-pulse">{overdueCount} due</span>}
                    <p className={`text-xs ${muted}`}>{pets.length} pet{pets.length !== 1 ? 's' : ''}{!purchasedUpgrade ? ' / 2 free' : ''}</p>
                  </div>
                </div>
                {pets.length > 1 && (
                  <div className="-mx-1 flex gap-2 overflow-x-auto pb-2" style={{ scrollbarWidth: 'none' }}>
                    {pets.map((p) => (
                      <button key={p.id} onClick={() => {
                        document.getElementById(`pet-${p.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                      }} className={`flex flex-none flex-col items-center gap-1 rounded-xl p-2 transition-all ${darkMode ? 'bg-gray-800 hover:bg-gray-700' : 'bg-white hover:bg-gray-50 shadow-sm'}`} style={{ minWidth: '64px' }}>
                        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-blue-400 to-blue-600 text-lg font-bold text-white">
                          {(p as any).name?.[0]?.toUpperCase() || '?'}
                        </div>
                        <span className="max-w-16 truncate text-[10px] font-semibold">{(p as any).name}</span>
                      </button>
                    ))}
                  </div>
                )}
                {pets.map((p) => <div key={p.id} id={`pet-${p.id}`} className="animate-scaleIn scroll-mt-4"><PetDetailCard pet={p as any} purchasedUpgrade={purchasedUpgrade} /></div>)}
                {!purchasedUpgrade && (
                  <button onClick={() => setActiveTab('explore')} className="w-full rounded-2xl bg-gradient-to-r from-amber-400 via-orange-400 to-amber-500 p-4 text-center text-gray-900 shadow-md hover:shadow-lg">
                    <p className="text-lg font-bold">⭐ Get Premium — $5</p>
                    <p className="text-sm opacity-80">Unlimited pets • All animals • Exclusive guides</p>
                  </button>
                )}
              </div>
            )}
          </>
        )}
        {activeTab === 'ai' && <SparkyAssistant ownerId={ownerId} onNavigate={(target) => {
          if (target === 'home') setActiveTab('home')
          else if (target === 'explore') setActiveTab('explore')
          else if (target === 'add-pet') setShowAddPet(true)
          else if (target.startsWith('explore-')) setActiveTab('explore')
        }} />}
        {activeTab === 'explore' && <ExploreTab purchasedUpgrade={purchasedUpgrade} onPurchase={() => purchaseMut.mutate()} />}
      </main>

      {activeTab === 'home' && pets.length > 0 && (
        <button
          onClick={() => setShowAddPet(true)}
          className="fixed z-20 flex h-14 w-14 items-center justify-center rounded-full bg-blue-500 text-2xl text-white shadow-xl transition-all hover:scale-110 hover:bg-blue-600 active:scale-95"
          style={{ bottom: 'calc(6rem + env(safe-area-inset-bottom))', right: 'max(1.25rem, env(safe-area-inset-right))', filter: 'drop-shadow(0 4px 12px rgba(59,130,246,0.5))' }}
        >
          +
        </button>
      )}

      <nav className={`fixed bottom-0 left-0 right-0 z-10 flex justify-around border-t backdrop-blur-md ${tabBarBg}`} style={{ paddingTop: '0.5rem', paddingBottom: 'calc(0.75rem + env(safe-area-inset-bottom))' }}>
        <button onClick={() => setActiveTab('home')} className={`relative flex flex-1 flex-col items-center gap-1 py-1.5 transition-all ${activeTab === 'home' ? 'text-blue-500' : muted}`} style={{ minHeight: '48px' }}>
          <span className={`text-xl transition-transform ${activeTab === 'home' ? 'scale-110' : ''}`}>🏠</span>
          <span className="text-[10px] font-semibold">Home</span>
          {overdueCount > 0 && activeTab !== 'home' && (
            <span className="absolute right-1 top-0 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[8px] font-bold text-white">{overdueCount > 9 ? '9+' : overdueCount}</span>
          )}
          {activeTab === 'home' && <span className="absolute -bottom-0.5 h-0.5 w-8 rounded-full bg-blue-500" />}
        </button>
        <button onClick={() => setActiveTab('ai')} className={`relative flex flex-1 flex-col items-center gap-1 py-1.5 transition-all ${activeTab === 'ai' ? 'text-amber-500' : muted}`} style={{ minHeight: '48px' }}>
          <span className={`text-xl transition-transform ${activeTab === 'ai' ? 'scale-110' : ''}`}>🐶</span>
          <span className="text-[10px] font-semibold">Sparky</span>
          {activeTab === 'ai' && <span className="absolute -bottom-0.5 h-0.5 w-8 rounded-full bg-amber-500" />}
        </button>
        <button onClick={() => setActiveTab('explore')} className={`relative flex flex-1 flex-col items-center gap-1 py-1.5 transition-all ${activeTab === 'explore' ? 'text-blue-500' : muted}`} style={{ minHeight: '48px' }}>
          <span className={`text-xl transition-transform ${activeTab === 'explore' ? 'scale-110' : ''}`}>🔍</span>
          <span className="text-[10px] font-semibold">Explore</span>
          {activeTab === 'explore' && <span className="absolute -bottom-0.5 h-0.5 w-8 rounded-full bg-blue-500" />}
        </button>
      </nav>

      <AddPetModal isOpen={showAddPet} onClose={() => setShowAddPet(false)} ownerId={ownerId} purchasedUpgrade={purchasedUpgrade} petCount={pets.length} />
      <OnboardingWizard onComplete={() => {}} petCount={pets.length} />
      <PwaInstallPrompt />
    </div>
  )
}
