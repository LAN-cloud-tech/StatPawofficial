import { useQuery } from '@tanstack/react-query'
import { useTheme } from '~/lib/theme'
import { listPets, listActivityForPet, listWeightForPet, listMeds, listAppointments, getCareInfo, type Pet } from '~/lib/db'

function timeAgo(ts: number | null): string {
  if (!ts) return 'never'
  const diff = Date.now() - ts
  const hours = Math.floor(diff / 3600000)
  const days = Math.floor(hours / 24)
  if (days > 0) return `${days}d ago`
  if (hours > 0) return `${hours}h ago`
  const mins = Math.floor(diff / 60000)
  return `${mins}m ago`
}

function isOverdue(ts: number | null, intervalHours: number): boolean {
  if (!ts) return true
  return (Date.now() - ts) / 3600000 > intervalHours
}

interface PetStatus {
  pet: Pet
  overdue: { activity: string; lastTime: string }[]
  weightTrend: { current: number; change: number; pct: number } | null
  activeMeds: number
  upcomingAppts: number
}

export function MultiPetDashboard({ ownerId }: { ownerId: string }) {
  const { darkMode } = useTheme()
  const { data: pets } = useQuery({ queryKey: ['pets', ownerId], queryFn: () => listPets(ownerId) })

  // Fetch data for all pets in parallel
  const petQueries = useQuery({
    queryKey: ['dashboard', ownerId, pets?.map(p => p.id).join(',')],
    queryFn: async () => {
      if (!pets || pets.length === 0) return []
      const results: PetStatus[] = []
      for (const pet of pets) {
        const [, weights, meds, appts, care] = await Promise.all([
          listActivityForPet(pet.id, 5),
          listWeightForPet(pet.id),
          listMeds(pet.id),
          listAppointments(pet.id),
          getCareInfo(pet.species),
        ])
        const overdue: { activity: string; lastTime: string }[] = []
        const feedInterval = care?.feed_interval_hours ?? 12
        const walkInterval = care?.walk_interval_hours ?? 12
        const playInterval = care?.play_interval_hours ?? 12

        if (isOverdue(pet.last_fed_at, feedInterval)) {
          overdue.push({ activity: '🍽️ Feeding', lastTime: timeAgo(pet.last_fed_at) })
        }
        if (pet.species === 'dog' && isOverdue(pet.last_walked_at, walkInterval)) {
          overdue.push({ activity: '🚶 Walk', lastTime: timeAgo(pet.last_walked_at) })
        }
        if (isOverdue(pet.last_played_at, playInterval)) {
          overdue.push({ activity: '🎾 Play', lastTime: timeAgo(pet.last_played_at) })
        }
        if (pet.species === 'cat' && pet.last_litter_change_at && isOverdue(pet.last_litter_change_at, care?.litter_interval_hours ?? 24)) {
          overdue.push({ activity: '🧹 Litter', lastTime: timeAgo(pet.last_litter_change_at) })
        }

        let weightTrend: PetStatus['weightTrend'] = null
        if (weights.length >= 2) {
          const current = weights[0].weight
          const oldest = weights[weights.length - 1].weight
          const change = current - oldest
          const pct = Math.abs(change / oldest * 100)
          weightTrend = { current, change, pct }
        }

        const now = Date.now()
        const upcomingAppts = appts.filter(a => a.date > now && !a.completed).length
        const activeMeds = meds.filter(m => m.active).length

        results.push({ pet, overdue, weightTrend, activeMeds, upcomingAppts })
      }
      return results
    },
    enabled: !!pets && pets.length > 0,
  })

  const statuses = petQueries.data ?? []
  const cardBg = darkMode ? 'bg-gray-800' : 'bg-white'
  const muted = darkMode ? 'text-gray-400' : 'text-gray-500'
  const text = darkMode ? 'text-gray-200' : 'text-gray-800'

  if (!pets || pets.length === 0) {
    return (
      <div className={`rounded-2xl p-6 text-center ${cardBg}`}>
        <p className={`text-sm ${muted}`}>Add pets to see the dashboard.</p>
      </div>
    )
  }

  if (petQueries.isLoading) {
    return (
      <div className={`rounded-2xl p-6 text-center ${cardBg}`}>
        <p className={`text-sm ${muted}`}>Loading dashboard...</p>
      </div>
    )
  }

  const totalOverdue = statuses.reduce((sum, s) => sum + s.overdue.length, 0)
  const totalMeds = statuses.reduce((sum, s) => sum + s.activeMeds, 0)
  const totalAppts = statuses.reduce((sum, s) => sum + s.upcomingAppts, 0)

  return (
    <div className="space-y-3">
      {/* Summary bar */}
      <div className={`flex items-center justify-between rounded-xl p-3 ${cardBg}`}>
        <div className="text-center">
          <p className="text-lg font-bold text-blue-500">{pets.length}</p>
          <p className={`text-[10px] ${muted}`}>Pets</p>
        </div>
        <div className="text-center">
          <p className={`text-lg font-bold ${totalOverdue > 0 ? 'text-red-500' : 'text-green-500'}`}>{totalOverdue}</p>
          <p className={`text-[10px] ${muted}`}>Overdue</p>
        </div>
        <div className="text-center">
          <p className={`text-lg font-bold ${totalMeds > 0 ? 'text-violet-500' : 'text-gray-400'}`}>{totalMeds}</p>
          <p className={`text-[10px] ${muted}`}>Meds</p>
        </div>
        <div className="text-center">
          <p className={`text-lg font-bold ${totalAppts > 0 ? 'text-amber-500' : 'text-gray-400'}`}>{totalAppts}</p>
          <p className={`text-[10px] ${muted}`}>Appts</p>
        </div>
      </div>

      {/* Per-pet cards */}
      {statuses.map((s) => (
        <div key={s.pet.id} className={`rounded-2xl p-4 ${cardBg}`}>
          <div className="mb-2 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-blue-400 to-blue-600 text-sm font-bold text-white">
                {s.pet.name[0]?.toUpperCase()}
              </div>
              <div>
                <p className={`text-sm font-bold ${text}`}>{s.pet.name}</p>
                <p className={`text-[10px] ${muted}`}>{s.pet.breed || s.pet.species}</p>
              </div>
            </div>
            {s.overdue.length > 0 ? (
              <span className="rounded-full bg-red-500/20 px-2 py-0.5 text-[10px] font-bold text-red-500">{s.overdue.length} due</span>
            ) : (
              <span className="rounded-full bg-green-500/20 px-2 py-0.5 text-[10px] font-bold text-green-500">All caught up</span>
            )}
          </div>

          {/* Overdue items */}
          {s.overdue.length > 0 && (
            <div className="mb-2 space-y-1">
              {s.overdue.map((o, i) => (
                <div key={i} className="flex items-center justify-between rounded-lg bg-red-500/10 px-2.5 py-1.5">
                  <span className={`text-xs font-medium ${text}`}>{o.activity}</span>
                  <span className={`text-[10px] ${muted}`}>{o.lastTime}</span>
                </div>
              ))}
            </div>
          )}

          {/* Weight trend */}
          {s.weightTrend && (
            <div className="flex items-center gap-2 rounded-lg px-2.5 py-1.5">
              <span className="text-xs">⚖️</span>
              <span className={`text-xs ${text}`}>{s.weightTrend.current}kg</span>
              {Math.abs(s.weightTrend.change) > 0.1 && (
                <span className={`text-[10px] ${s.weightTrend.change > 0 ? 'text-amber-500' : 'text-green-500'}`}>
                  {s.weightTrend.change > 0 ? '↑' : '↓'} {Math.abs(s.weightTrend.change).toFixed(1)}kg ({s.weightTrend.pct.toFixed(1)}%)
                </span>
              )}
              {s.weightTrend.pct > 10 && <span className="text-[10px] text-red-500">⚠️ vet</span>}
            </div>
          )}

          {/* Meds & appts */}
          <div className="flex gap-2">
            {s.activeMeds > 0 && (
              <span className="rounded-full bg-violet-500/20 px-2 py-0.5 text-[10px] font-medium text-violet-500">💊 {s.activeMeds} med{s.activeMeds > 1 ? 's' : ''}</span>
            )}
            {s.upcomingAppts > 0 && (
              <span className="rounded-full bg-amber-500/20 px-2 py-0.5 text-[10px] font-medium text-amber-500">📅 {s.upcomingAppts} appt{s.upcomingAppts > 1 ? 's' : ''}</span>
            )}
          </div>
        </div>
      ))}
    </div>
  )
}
