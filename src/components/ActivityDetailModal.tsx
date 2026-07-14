import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useTheme } from '~/lib/theme'
import { logActivityDetailed, getFoodRatings } from '~/lib/db'

interface Props {
  petId: string
  activity: string
  species: string
  onClose: () => void
  initialDuration?: number
}

const FOOD_TYPES = [
  { value: 'dry', label: '🥣 Dry Kibble' },
  { value: 'wet', label: '🥫 Wet/Canned' },
  { value: 'raw', label: '🥩 Raw' },
  { value: 'mixed', label: '🥣 Mixed (Dry + Wet)' },
  { value: 'pellets', label: '🟤 Pellets' },
  { value: 'hay', label: '🌾 Hay (Rabbits/Guinea Pigs)' },
  { value: 'insects', label: '🦗 Insects' },
]

const WATER_TIPS = [
  '💧 Change water daily — stale water breeds bacteria',
  '🚰 Use stainless steel or ceramic bowls — plastic harbors bacteria',
  '🔥 In hot weather, provide cool (not iced) water in a shaded spot — ice water can cause stomach upset in some pets',
  '⛲ Cats prefer running water — consider a fountain to encourage drinking',
  '📏 Multiple water stations around the house encourage more drinking',
  '🌊 Wash bowls daily with hot water — no soap residue',
  '⚠️ For small mammals, birds, and reptiles: avoid ice water entirely — cold water can cause digestive shock. Provide room-temp water changed frequently.',
]

export function ActivityDetailModal({ petId, activity, species, onClose, initialDuration }: Props) {
  const { darkMode } = useTheme()
  const queryClient = useQueryClient()
  const logDetailedMut = useMutation({
    mutationFn: (args: { id: string; activity: string; duration?: number; distance?: number; amount?: string; foodType?: string; waterAmount?: string }) => logActivityDetailed(args),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['activities', petId] })
      queryClient.invalidateQueries({ queryKey: ['pets'] })
    },
  })
  const [duration, setDuration] = useState(initialDuration ? String(Math.round(initialDuration / 60)) : '')
  const [distance, setDistance] = useState('')
  const [amount, setAmount] = useState('')
  const [foodType, setFoodType] = useState('')
  const [waterAmount, setWaterAmount] = useState('')
  const [saving, setSaving] = useState(false)
  const [sortBy, setSortBy] = useState('rating_desc')

  const isFeed = activity === 'feed'
  const showDur = ['walk', 'play'].includes(activity)
  const showDist = ['walk'].includes(activity)
  const isWater = activity === 'water_change'

  // Fetch food ratings for this species when feeding
  const { data: foodRatings } = useQuery({
    queryKey: ['foodRatings', species],
    queryFn: () => getFoodRatings(species),
    enabled: isFeed,
  })
  const filteredByType = foodRatings?.filter((r: any) => !foodType || r.type === foodType) ?? []

  // Apply client-side sorting
  const sortedRatings = [...filteredByType].sort((a: any, b: any) => {
    switch (sortBy) {
      case 'rating_desc': return (b.rating || 0) - (a.rating || 0)
      case 'rating_asc': return (a.rating || 0) - (b.rating || 0)
      case 'price_asc': {
        const aP = a.price ? parseFloat(a.price.replace(/[^0-9.]/g, '')) || 999 : 999
        const bP = b.price ? parseFloat(b.price.replace(/[^0-9.]/g, '')) || 999 : 999
        return aP - bP
      }
      case 'price_desc': {
        const aP = a.price ? parseFloat(a.price.replace(/[^0-9.]/g, '')) || 0 : 0
        const bP = b.price ? parseFloat(b.price.replace(/[^0-9.]/g, '')) || 0 : 0
        return bP - aP
      }
      case 'name_asc': return (a.brand + a.product).localeCompare(b.brand + b.product)
      default: return 0
    }
  })

  const handleSave = async () => {
    setSaving(true)
    try {
      await logDetailedMut.mutateAsync({
        id: petId,
        activity,
        duration: duration ? parseFloat(duration) : undefined,
        distance: distance ? parseFloat(distance) : undefined,
        amount: amount || undefined,
        foodType: foodType || undefined,
        waterAmount: waterAmount || undefined,
      })
      onClose()
    } catch { onClose() }
    finally { setSaving(false) }
  }

  const bg = darkMode ? 'bg-gray-900' : 'bg-white'
  const text = darkMode ? 'text-gray-100' : 'text-gray-900'
  const inputBg = darkMode ? 'bg-gray-800 border-gray-700' : 'bg-gray-50 border-gray-200'
  const muted = darkMode ? 'text-gray-400' : 'text-gray-500'

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="fixed inset-0 bg-black/50 backdrop-blur-sm" />
      <div className={`relative w-full max-w-sm rounded-2xl p-5 shadow-xl max-h-[85vh] overflow-y-auto animate-slideUp ${bg} ${text}`} onClick={(e) => e.stopPropagation()}>
        <h3 className="mb-1 text-lg font-bold capitalize">
          {isFeed ? '🍽️ Log Feeding' : isWater ? '💧 Log Water Change' : `📝 Log ${activity.replace(/_/g, ' ')}`}
        </h3>

        {/* Feed: amount + food type + ratings */}
        {isFeed && (
          <>
            <div className="mb-3">
              <label className={`mb-1 block text-xs font-medium ${muted}`}>Amount fed (cups)</label>
              <input type="number" min="0" step="0.25" value={amount} onChange={(e) => setAmount(e.target.value)}
                className={`w-full rounded-xl border px-3 py-2.5 text-sm ${inputBg} focus:outline-none focus:ring-2 focus:ring-blue-500`} placeholder="e.g. 0.5" />
              <div className={`mt-1 flex gap-1 text-[10px] ${muted}`}>
                {['0.25', '0.5', '0.75', '1', '1.5', '2', '3'].map((v) => (
                  <button key={v} onClick={() => setAmount(v)} className={`rounded px-2 py-0.5 transition-colors ${amount === v ? 'bg-blue-500 text-white' : darkMode ? 'bg-gray-800 hover:bg-gray-700' : 'bg-gray-100 hover:bg-gray-200'}`}>{v}c</button>
                ))}
              </div>
            </div>

            <div className="mb-3">
              <label className={`mb-1 block text-xs font-medium ${muted}`}>Type of food</label>
              <div className="grid grid-cols-2 gap-1.5">
                {FOOD_TYPES.filter(ft => {
                  // Show only relevant food types per species
                  if (species === 'small_mammal') return ['pellets', 'hay'].includes(ft.value)
                  if (species === 'bird') return ['pellets', 'insects', 'dry'].includes(ft.value)
                  if (species === 'reptile' || species === 'spider') return ['insects', 'dry'].includes(ft.value)
                  if (species === 'fish') return ['dry', 'insects'].includes(ft.value)
                  // cat/dog get all main types
                  return ['dry', 'wet', 'raw', 'mixed'].includes(ft.value)
                }).map((ft) => (
                  <button key={ft.value} onClick={() => setFoodType(ft.value)}
                    className={`rounded-xl border px-2.5 py-2 text-xs font-medium transition-colors ${foodType === ft.value ? 'border-blue-500 bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300' : darkMode ? 'border-gray-700 hover:bg-gray-800' : 'border-gray-200 hover:bg-gray-50'}`}
                  >{ft.label}</button>
                ))}
              </div>
              {!foodType && (
                <p className={`mt-1.5 text-[10px] italic ${muted}`}>Select food type to see relevant ratings</p>
              )}
            </div>

            {/* Sort controls */}
            {foodType && sortedRatings.length > 0 && (
              <div className="mb-3">
                <select value={sortBy} onChange={(e) => setSortBy(e.target.value)}
                  className={`w-full rounded-xl border px-3 py-2 text-xs font-medium ${darkMode ? 'bg-gray-800 border-gray-700 text-gray-200' : 'bg-white border-gray-200 text-gray-700'}`}>
                  <option value="rating_desc">⭐ Best to Worst</option>
                  <option value="rating_asc">⭐ Worst to Best</option>
                  <option value="price_asc">💰 Least Expensive</option>
                  <option value="price_desc">💰 Most Expensive</option>
                  <option value="name_asc">📛 A-Z</option>
                </select>
              </div>
            )}

            {/* Food Ratings with sort */}
            {foodType && sortedRatings.length > 0 && (
              <div className={`mb-3 rounded-xl p-3 text-xs ${darkMode ? 'bg-gray-700/50' : 'bg-gray-50'}`}>
                <p className="mb-2 font-bold">⭐ {FOOD_TYPES.find(f => f.value === foodType)?.label} Ratings</p>
                <div className="space-y-2">
                  {sortedRatings.map((r: any) => (
                    <div key={r.id} className={`rounded-lg p-2.5 ${r.rating >= 80 ? (darkMode ? 'bg-green-900/20' : 'bg-green-50') : r.rating >= 60 ? (darkMode ? 'bg-amber-900/20' : 'bg-amber-50') : (darkMode ? 'bg-red-900/20' : 'bg-red-50')}`}>
                      <div className="flex items-center justify-between">
                        <p className="font-semibold">{r.brand} — {r.product}</p>
                        <span className={`font-bold text-sm ${r.rating >= 80 ? 'text-green-500' : r.rating >= 60 ? 'text-amber-500' : 'text-red-500'}`}>{r.rating}/100</span>
                      </div>
                      {r.price && <p className={`text-[10px] mt-0.5 ${muted}`}>💰 {r.price}</p>}
                      <div className={`mt-1 grid grid-cols-2 gap-1 text-[10px] ${muted}`}>
                        <span>🔬 Protein: {r.protein}%</span>
                        <span>🧈 Fat: {r.fat}%</span>
                        <span>🌾 Fiber: {r.fiber}%</span>
                        <span>🥇 First: {r.firstIngredient}</span>
                      </div>
                      <p className="text-[11px] mt-1 leading-relaxed">{r.notes}</p>
                      {r.harmfulIngredients && <p className="text-[11px] mt-1 text-red-500">⚠️ {r.harmfulIngredients}</p>}
                      {r.bestFor && <p className={`text-[10px] mt-1 ${muted}`}>🎯 Best for: {r.bestFor.replace(/_/g, ' ')}</p>}
                    </div>
                  ))}
                </div>
              </div>
            )}
            {foodType && sortedRatings.length === 0 && (
              <div className={`mb-3 rounded-xl p-3 text-xs ${darkMode ? 'bg-gray-700/50' : 'bg-gray-50'}`}>
                <p className="font-semibold">No ratings for this food type yet</p>
                <p className={`mt-1 text-[11px] ${muted}`}>
                  {foodType === 'dry' && 'Look for named protein as #1 ingredient. Avoid corn, wheat, soy as primary fillers.'}
                  {foodType === 'wet' && 'Higher moisture content = better for hydration. Look for named meat first, not "meat by-products".'}
                  {foodType === 'raw' && 'Ensure complete and balanced with proper calcium:phosphorus ratio (2:1). Consult a vet nutritionist.'}
                  {foodType === 'mixed' && 'Combines convenience of dry with moisture of wet. Check both components for quality.'}
                  {foodType === 'pellets' && 'Look for high fiber (18%+ for herbivores), low sugar, named first ingredient.'}
                  {foodType === 'hay' && 'Timothy or orchard grass preferred. Should smell fresh, be green/brown, not dusty or moldy.'}
                  {foodType === 'insects' && 'Gut-load feeders 24h before feeding. Dust with calcium for growing reptiles.'}
                </p>
              </div>
            )}
          </>
        )}

        {/* Water Change: amount + tips */}
        {isWater && (
          <>
            <div className="mb-3">
              <label className={`mb-1 block text-xs font-medium ${muted}`}>Fresh water given (ml)</label>
              <input type="number" min="0" step="50" value={waterAmount} onChange={(e) => setWaterAmount(e.target.value)}
                className={`w-full rounded-xl border px-3 py-2.5 text-sm ${inputBg} focus:outline-none focus:ring-2 focus:ring-blue-500`} placeholder="e.g. 250 (one bowl)" />
              <div className={`mt-1 flex gap-1 text-[10px] ${muted}`}>
                {['100', '200', '250', '300', '500', '1000', '2000'].map((v) => (
                  <button key={v} onClick={() => setWaterAmount(v)} className={`rounded px-2 py-0.5 transition-colors ${waterAmount === v ? 'bg-blue-500 text-white' : darkMode ? 'bg-gray-800 hover:bg-gray-700' : 'bg-gray-100 hover:bg-gray-200'}`}>{v}ml</button>
                ))}
              </div>
            </div>
            <div className={`mb-3 rounded-xl p-3 text-xs ${darkMode ? 'bg-blue-900/20' : 'bg-blue-50'}`}>
              <p className="mb-2 font-bold text-blue-600">💧 Water Tips</p>
              {WATER_TIPS.map((tip, i) => <p key={i} className={`text-[11px] leading-relaxed ${muted}`}>{tip}</p>)}
            </div>
          </>
        )}

        {/* Walk/play: duration */}
        {showDur && (
          <div className="mb-3">
            <label className={`mb-1 block text-xs font-medium ${muted}`}>Duration (minutes)</label>
            <input type="number" min="0" step="5" value={duration} onChange={(e) => setDuration(e.target.value)}
              className={`w-full rounded-xl border px-3 py-2.5 text-sm ${inputBg} focus:outline-none focus:ring-2 focus:ring-blue-500`} placeholder="e.g. 30" />
          </div>
        )}

        {showDist && (
          <div className="mb-3">
            <label className={`mb-1 block text-xs font-medium ${muted}`}>Distance walked (km)</label>
            <input type="number" min="0" step="0.1" value={distance} onChange={(e) => setDistance(e.target.value)}
              className={`w-full rounded-xl border px-3 py-2.5 text-sm ${inputBg} focus:outline-none focus:ring-2 focus:ring-blue-500`} placeholder="e.g. 2.5" />
          </div>
        )}

        <div className="flex gap-3">
          <button onClick={onClose} className={`flex-1 rounded-xl py-2.5 text-sm font-medium ${darkMode ? 'bg-gray-800 text-gray-300 hover:bg-gray-700' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}>Cancel</button>
          <button onClick={handleSave} disabled={saving} className="flex-1 rounded-xl bg-blue-500 py-2.5 text-sm font-bold text-white hover:bg-blue-600">
            {saving ? 'Saving...' : '✅ Log Activity'}
          </button>
        </div>
      </div>
    </div>
  )
}
