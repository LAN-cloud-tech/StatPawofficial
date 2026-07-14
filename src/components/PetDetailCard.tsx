import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useTheme } from '~/lib/theme'
import { useState, useRef, useEffect } from 'react'
import { haptic } from '~/lib/haptic'
import { compressImage } from '~/lib/imageCompress'
import { logStreakActivity } from './HomeFeatures'
import { downloadHealthSummary } from '~/lib/healthSummary'
import { checkInteractions } from '~/lib/medChecker'
import { TimerModal } from './TimerModal'
import { ActivityDetailModal } from './ActivityDetailModal'
import {
  getCareInfo, listActivityForPet, listReminders, removePet,
  listSkills, getRecommendedSkills, getTreats, addSkill, updateSkillStatus, logPractice, removeSkill,
  getPlayRecommendations, getAgeAdjustedAdvice,
  listWeightForPet, logWeight,
  listDocuments, uploadDocument, removeDocument,
  listMeds, addMed, toggleMedActive, logMedGiven, removeMed,
  uploadPetPhoto, getPetPhotoUrl, removePetPhoto,
  listHealthConditions, addHealthCondition, deleteHealthCondition,
} from '~/lib/db'

interface Pet { id: string; name: string; species: string; breed?: string; gender?: string; age?: number; weight?: number; photo_path?: string; last_fed_at?: number; last_walked_at?: number; last_played_at?: number; last_litter_change_at?: number; last_cage_clean_at?: number; last_water_change_at?: number; last_bedding_change_at?: number; last_misted_at?: number }

interface Reminder { id: string; activity: string; interval_hours: number; next_due_at: number | null; auto_calculated: boolean; enabled: boolean; manual_label?: string | null; last_completed_at?: number | null }

interface ActivityDef { key: string; label: string; icon: string; intervalHours: number; color: string }

function getActivities(species: string, care: any): ActivityDef[] {
  const c: Record<string, ActivityDef[]> = {
    cat: [
      { key: 'feed', label: 'Feed', icon: '🍽️', intervalHours: care?.feed_interval_hours ?? 12, color: 'blue' },
      { key: 'play', label: 'Play', icon: '🎾', intervalHours: care?.play_interval_hours ?? 12, color: 'orange' },
      { key: 'litter_change', label: 'Litter', icon: '🗑️', intervalHours: care?.litter_interval_hours ?? 24, color: 'purple' },
      { key: 'water_change', label: 'Water', icon: '💧', intervalHours: 24, color: 'cyan' },
    ],
    dog: [
      { key: 'feed', label: 'Feed', icon: '🍽️', intervalHours: 12, color: 'blue' },
      { key: 'walk', label: 'Walk', icon: '🚶', intervalHours: care?.walk_interval_hours ?? 12, color: 'emerald' },
      { key: 'play', label: 'Play', icon: '🎾', intervalHours: 12, color: 'orange' },
      { key: 'water_change', label: 'Water', icon: '💧', intervalHours: 24, color: 'cyan' },
    ],
    bird: [
      { key: 'feed', label: 'Feed', icon: '🍽️', intervalHours: 12, color: 'blue' },
      { key: 'water_change', label: 'Water', icon: '💧', intervalHours: 12, color: 'cyan' },
      { key: 'cage_clean', label: 'Clean', icon: '🧹', intervalHours: 24, color: 'purple' },
      { key: 'play', label: 'Out', icon: '🕊️', intervalHours: 12, color: 'orange' },
    ],
    fish: [
      { key: 'feed', label: 'Feed', icon: '🍽️', intervalHours: 12, color: 'blue' },
      { key: 'water_change', label: 'Water Change', icon: '💧', intervalHours: 168, color: 'cyan' },
    ],
    reptile: [
      { key: 'feed', label: 'Feed', icon: '🍽️', intervalHours: care?.feed_interval_hours ?? 48, color: 'blue' },
      { key: 'water_change', label: 'Water', icon: '💧', intervalHours: 24, color: 'cyan' },
      { key: 'cage_clean', label: 'Clean', icon: '🧹', intervalHours: 24, color: 'purple' },
      { key: 'mist', label: 'Mist', icon: '🌊', intervalHours: 12, color: 'orange' },
    ],
    small_mammal: [
      { key: 'feed', label: 'Feed', icon: '🍽️', intervalHours: 24, color: 'blue' },
      { key: 'water_change', label: 'Water', icon: '💧', intervalHours: 24, color: 'cyan' },
      { key: 'cage_clean', label: 'Clean', icon: '🧹', intervalHours: 24, color: 'purple' },
      { key: 'bedding_change', label: 'Bedding', icon: '🛏️', intervalHours: 168, color: 'pink' },
    ],
  }
  return c[species] ?? [{ key: 'feed', label: 'Feed', icon: '🍽️', intervalHours: 12, color: 'blue' }]
}

function timeAgo(ts?: number) {
  if (!ts) return 'Never'
  const m = Math.floor((Date.now() - ts) / 60000)
  if (m < 1) return 'Just now'
  if (m < 60) return `${m}m ago`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h}h ${m % 60}m ago`
  return `${Math.floor(h / 24)}d ago`
}

function timeUntil(ts: number) {
  const diff = ts - Date.now()
  if (diff <= 0) return '🔴 Due now!'
  const h = Math.floor(diff / 3600000)
  const m = Math.floor((diff % 3600000) / 60000)
  if (h > 24) return `${Math.floor(h / 24)}d ${h % 24}h`
  if (h > 0) return `${h}h ${m}m`
  return `${m}m`
}

export function PetDetailCard({ pet, purchasedUpgrade = false }: { pet: Pet; purchasedUpgrade?: boolean }) {
  const { darkMode } = useTheme()
  const queryClient = useQueryClient()
  const [showDetail, setShowDetail] = useState(false)
  const [showLog, setShowLog] = useState(false)
  const [timerFor, setTimerFor] = useState<string | null>(null)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [detailFor, setDetailFor] = useState<string | null>(null)
  const [showActivity, setShowActivity] = useState(false)
  const [activityTab, setActivityTab] = useState<'play' | 'train' | 'treats'>('play')
  const [showHealth, setShowHealth] = useState(false)
  const [healthTab, setHealthTab] = useState<'conditions' | 'meds' | 'records' | 'weight'>('conditions')
  const [showAddCondForm, setShowAddCondForm] = useState(false)
  const [walkTimer, setWalkTimer] = useState(0)
  const [walking, setWalking] = useState(false)
  const walkInterval = useRef<ReturnType<typeof setInterval> | null>(null)

  // Persist walk timer across tab switches and app close
  useEffect(() => {
    const saved = localStorage.getItem(`statpaw-walk-${pet.id}`)
    if (saved) {
      const start = parseInt(saved, 10)
      if (!isNaN(start)) {
        const elapsed = Math.floor((Date.now() - start) / 1000)
        if (elapsed > 0 && elapsed < 4 * 3600) {
          setWalkTimer(elapsed)
          setWalking(true)
        } else {
          localStorage.removeItem(`statpaw-walk-${pet.id}`)
        }
      }
    }
  }, [pet.id])

  useEffect(() => {
    if (walking) {
      localStorage.setItem(`statpaw-walk-${pet.id}`, String(Date.now() - walkTimer * 1000))
      walkInterval.current = setInterval(() => setWalkTimer((s) => s + 1), 1000)
    } else {
      localStorage.removeItem(`statpaw-walk-${pet.id}`)
    }
    return () => { if (walkInterval.current) clearInterval(walkInterval.current) }
  }, [walking, pet.id, walkTimer])

  const walkDisplay = walking ? `${Math.floor(walkTimer / 60)}:${(walkTimer % 60).toString().padStart(2, '0')}` : null

  // Delete pet
  const deletePetMut = useMutation({
    mutationFn: (id: string) => removePet(id),
    onSuccess: () => { haptic('heavy'); queryClient.invalidateQueries({ queryKey: ['pets'] }) },
  })

  // Care info, recent activity, reminders
  const { data: careInfo } = useQuery({
    queryKey: ['careInfo', pet.species],
    queryFn: () => getCareInfo(pet.species),
  })
  const { data: recentActivity } = useQuery({
    queryKey: ['activities', pet.id],
    queryFn: () => listActivityForPet(pet.id, 10),
  })
  const { data: reminders } = useQuery({
    queryKey: ['reminders', pet.id],
    queryFn: () => listReminders(pet.id),
  })

  // Training data
  const { data: skills } = useQuery({
    queryKey: ['skills', pet.id],
    queryFn: () => listSkills(pet.id),
  })
  const { data: recSkills } = useQuery({
    queryKey: ['recommendedSkills', pet.species],
    queryFn: () => getRecommendedSkills(pet.species),
  })
  const { data: treatRecs } = useQuery({
    queryKey: ['treats', pet.species],
    queryFn: () => getTreats(pet.species),
  })
  const addSkillMut = useMutation({
    mutationFn: (args: { petId: string; skill: string; notes?: string }) => addSkill(args),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['skills', pet.id] })
    },
  })
  const updateSkillMut = useMutation({
    mutationFn: (args: { skillId: string; status: string }) => updateSkillStatus(args.skillId, args.status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['skills', pet.id] })
    },
  })
  const logPracticeMut = useMutation({
    mutationFn: (skillId: string) => logPractice(skillId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['skills', pet.id] })
    },
  })
  const removeSkillMut = useMutation({
    mutationFn: (skillId: string) => removeSkill(skillId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['skills', pet.id] })
    },
  })
  const [newSkill, setNewSkill] = useState('')

  // Play recommendations
  const { data: playRecs } = useQuery({
    queryKey: ['playRecs', pet.species],
    queryFn: () => getPlayRecommendations(pet.species),
  })

  // Age-adjusted advice
  const { data: ageAdvice } = useQuery({
    queryKey: ['ageAdvice', pet.species, pet.age],
    queryFn: () => getAgeAdjustedAdvice(pet.species, pet.age),
    enabled: pet.age !== undefined,
  })

  // Weight tracking
  const { data: weightHistory } = useQuery({
    queryKey: ['weight', pet.id],
    queryFn: () => listWeightForPet(pet.id),
  })
  const logWeightMut = useMutation({
    mutationFn: (args: { petId: string; weight: number; notes?: string }) => logWeight(args),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['weight', pet.id] })
    },
  })
  const [weightInput, setWeightInput] = useState('')
  const [weightNote, setWeightNote] = useState('')

  // Health documents
  const { data: documents } = useQuery({
    queryKey: ['documents', pet.id],
    queryFn: () => listDocuments(pet.id),
  })
  const removeDocumentMut = useMutation({
    mutationFn: (docId: string) => removeDocument(docId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['documents', pet.id] })
    },
  })
  const [docName, setDocName] = useState('')
  const [docType, setDocType] = useState('vet_record')
  const [docNote, setDocNote] = useState('')
  const docFileRef = useRef<HTMLInputElement>(null)
  const [uploadingDoc, setUploadingDoc] = useState(false)
  const [docError, setDocError] = useState('')

  // Medications
  const { data: meds } = useQuery({
    queryKey: ['meds', pet.id],
    queryFn: () => listMeds(pet.id),
  })
  const addMedMut = useMutation({
    mutationFn: (args: { petId: string; name: string; dosage: string; frequency: string; notes?: string }) => addMed(args),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['meds', pet.id] })
    },
  })
  const toggleMedMut = useMutation({
    mutationFn: (medId: string) => toggleMedActive(medId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['meds', pet.id] })
    },
  })
  const logMedGivenMut = useMutation({
    mutationFn: (medId: string) => logMedGiven(medId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['meds', pet.id] })
    },
  })
  const removeMedMut = useMutation({
    mutationFn: (medId: string) => removeMed(medId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['meds', pet.id] })
    },
  })
  const [newMedName, setNewMedName] = useState('')
  const [newMedDosage, setNewMedDosage] = useState('')
  const [newMedFreq, setNewMedFreq] = useState('daily')
  const [medCheckResult, setMedCheckResult] = useState<{ severity: string; message: string; details?: string } | null>(null)
  const [medCheckInput, setMedCheckInput] = useState('')

  // Health conditions
  const { data: healthConditions } = useQuery({
    queryKey: ['healthConditions', pet.id],
    queryFn: () => listHealthConditions(pet.id),
  })
  const [newCondName, setNewCondName] = useState('')
  const [newCondType, setNewCondType] = useState('chronic')
  const [newCondSeverity, setNewCondSeverity] = useState('moderate')
  const [newCondNotes, setNewCondNotes] = useState('')
  const [newCondRestriction, setNewCondRestriction] = useState('')
  const [newCondDiet, setNewCondDiet] = useState('')
  const addCondMut = useMutation({
    mutationFn: (args: { petId: string; condition_name: string; condition_type: string; severity: string; notes?: string; activity_restriction?: string; dietary_impact?: string }) => addHealthCondition(args),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['healthConditions', pet.id] }),
  })

  const actions: Record<string, () => void> = {
    feed: () => { haptic('light'); logStreakActivity(); setDetailFor('feed') },
    walk: () => { haptic('light'); logStreakActivity(); if (walking) { stopWalkTimer(); setDetailFor('walk'); } else startWalkTimer(); },
    play: () => { haptic('light'); logStreakActivity(); setShowActivity(true); setActivityTab('play'); setDetailFor('play'); },
    litter_change: () => { haptic('light'); logStreakActivity(); setDetailFor('litter_change') },
    cage_clean: () => { haptic('light'); logStreakActivity(); setDetailFor('cage_clean') },
    water_change: () => { haptic('light'); logStreakActivity(); setDetailFor('water_change') },
    bedding_change: () => { haptic('light'); logStreakActivity(); setDetailFor('bedding_change') },
    mist: () => { haptic('light'); logStreakActivity(); setDetailFor('mist') },
  }

  const startWalkTimer = () => { setWalkTimer(0); setWalking(true) }
  const stopWalkTimer = () => { setWalking(false); if (walkInterval.current) clearInterval(walkInterval.current); localStorage.removeItem(`statpaw-walk-${pet.id}`) }

  const lastTime: Record<string, number | undefined> = {
    feed: pet.last_fed_at, walk: pet.last_walked_at, play: pet.last_played_at, litter_change: pet.last_litter_change_at,
    cage_clean: pet.last_cage_clean_at, water_change: pet.last_water_change_at, bedding_change: pet.last_bedding_change_at, mist: pet.last_misted_at,
  }

  const reminderMap = new Map<string, Reminder>()
  for (const r of reminders ?? []) reminderMap.set(r.activity, r)

  const emoji: Record<string, string> = { cat: '🐱', dog: '🐶', bird: '🐦', fish: '🐟', reptile: '🦎', small_mammal: '🐹', spider: '🕷️' }
  const activities = getActivities(pet.species, careInfo)
  const bg = darkMode ? 'bg-gray-800' : 'bg-white'
  const muted = darkMode ? 'text-gray-400' : 'text-gray-500'

  // Photo upload
  const removePhotoMut = useMutation({
    mutationFn: (petId: string) => removePetPhoto(petId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['petPhoto', pet.photo_path] })
      queryClient.invalidateQueries({ queryKey: ['pets'] })
    },
  })
  const fileRef = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)
  const [photoError, setPhotoError] = useState('')

  const { data: photoUrl } = useQuery({
    queryKey: ['petPhoto', pet.photo_path],
    queryFn: () => pet.photo_path ? getPetPhotoUrl(pet.photo_path) : null,
    enabled: !!pet.photo_path,
  })

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; if (!file) return
    setUploading(true)
    try {
      const compressed = await compressImage(file)
      await uploadPetPhoto(compressed, pet.id)
      queryClient.invalidateQueries({ queryKey: ['petPhoto', pet.photo_path] })
      queryClient.invalidateQueries({ queryKey: ['pets'] })
    } catch { setPhotoError('Failed to upload photo. Please try again.') } finally { setUploading(false); if (fileRef.current) fileRef.current.value = '' }
  }

  const handleRemovePhoto = async () => {
    await removePhotoMut.mutateAsync(pet.id)
  }

  // Determine age group label
  const ageLabel = pet.age !== undefined
    ? (pet.age < 1 ? '🐾 Young' : pet.species === 'dog' ? (pet.age >= 7 ? '🐕 Senior' : '') : pet.species === 'cat' ? (pet.age >= 11 ? '🐈 Senior' : '') : pet.age >= 10 ? '👴 Senior' : '')
    : ''

  return (
    <div className={`rounded-2xl shadow-md ${bg}`}>
      {/* ===== HEADER — decompressed, spacious ===== */}
      <div className="px-5 pt-5 pb-3">
        <div className="flex items-start gap-4">
          {/* Avatar column */}
          <div className="relative flex-shrink-0">
            {photoUrl ? (
              <img src={photoUrl} alt={pet.name} className="h-16 w-16 rounded-2xl object-cover shadow-sm" />
            ) : (
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-400 to-purple-400 text-3xl shadow-sm">{emoji[pet.species] || '🐾'}</div>
            )}
            <input type="file" accept="image/*" ref={fileRef} onChange={handlePhotoUpload} className="hidden" />
            <div className="absolute -bottom-1 -right-1 flex gap-0.5">
              <button type="button" onClick={() => fileRef.current?.click()} disabled={uploading}
                className={`flex h-5 w-5 items-center justify-center rounded-full text-[10px] transition-all hover:scale-110 ${uploading ? 'bg-gray-400 cursor-wait' : 'bg-blue-500 text-white hover:bg-blue-600'}`}
              >{uploading ? '⏳' : '📷'}</button>
              {photoError && <span className="absolute -bottom-5 right-0 whitespace-nowrap text-[8px] text-red-500">{photoError}</span>}
              {photoUrl && (
                <button type="button" onClick={handleRemovePhoto}
                  className="flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-[10px] text-white transition-all hover:scale-110 hover:bg-red-600">✕</button>
              )}
            </div>
          </div>

          {/* Name + details column */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <h3 className="text-xl font-bold truncate">{pet.name}</h3>
              {pet.gender && <span className="text-base">{pet.gender === 'male' ? '♂' : '♀'}</span>}
            </div>
            {/* Species badge */}
            <div className="flex flex-wrap items-center gap-1.5 mb-1">
              <span className="inline-block rounded-full bg-blue-100 dark:bg-blue-900/40 px-2.5 py-0.5 text-[11px] font-semibold text-blue-700 dark:text-blue-300 capitalize">
                {pet.species.replace('_', ' ')}
              </span>
              {pet.breed && (
                <span className="inline-block rounded-full bg-purple-100 dark:bg-purple-900/30 px-2.5 py-0.5 text-[11px] font-medium text-purple-700 dark:text-purple-300 truncate max-w-[160px]">
                  {pet.breed}
                </span>
              )}
            </div>
            {/* Age + weight info */}
            <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-gray-500 dark:text-gray-400">
              {pet.age !== undefined && (
                <span className="flex items-center gap-1">
                  <span>🎂</span> {pet.age} yr{ageLabel && <span className="font-medium text-indigo-500 dark:text-indigo-400">({ageLabel})</span>}
                </span>
              )}
              {pet.weight !== undefined && <span className="flex items-center gap-1">⚖️ {pet.weight} kg</span>}
            </div>
          </div>

          {/* Expand / Delete */}
          <div className="flex flex-col gap-1.5">
            {confirmDelete ? (
              <div className="flex flex-col gap-1">
                <button onClick={async () => { await deletePetMut.mutateAsync(pet.id) }} className="rounded-lg bg-red-500 px-2 py-1 text-[10px] font-bold text-white hover:bg-red-600">Confirm</button>
                <button onClick={() => setConfirmDelete(false)} className={`rounded-lg px-2 py-1 text-[10px] font-medium ${darkMode ? 'bg-gray-700 text-gray-300 hover:bg-gray-600' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>Cancel</button>
              </div>
            ) : (
              <button onClick={() => setConfirmDelete(true)} className={`rounded-lg p-1.5 text-xs transition-colors ${darkMode ? 'text-red-400 hover:bg-red-900/30' : 'text-red-500 hover:bg-red-50'}`} title="Delete pet">🗑️</button>
            )}
            <button onClick={() => setShowDetail(!showDetail)} className={`rounded-lg p-1.5 transition-colors ${darkMode ? 'hover:bg-gray-700' : 'hover:bg-gray-100'}`}>
              <svg className={`h-5 w-5 transition-transform ${showDetail ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
            </button>
          </div>
        </div>

        {/* ===== TOOLBAR — streamlined 3 button row ===== */}
        <div className="mt-3 flex items-center gap-2 border-t pt-3 dark:border-gray-700 border-gray-100">
          <button onClick={() => { setShowActivity(!showActivity); if (!showActivity) setActivityTab('play') }}
            className={`flex-1 flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition-all active:scale-95 ${showActivity ? 'bg-indigo-500 text-white shadow-sm' : darkMode ? 'bg-gray-700 text-gray-200 hover:bg-gray-600' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}>
            <span>🎮</span> Activity
          </button>
          <button onClick={() => setShowLog(!showLog)}
            className={`flex-1 flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition-all active:scale-95 ${showLog ? 'bg-blue-500 text-white shadow-sm' : darkMode ? 'bg-gray-700 text-gray-200 hover:bg-gray-600' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}>
            <span>📋</span> Log
          </button>
          <button onClick={() => { setShowHealth(!showHealth) }}
            className={`flex-1 flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition-all active:scale-95 ${showHealth ? 'bg-emerald-500 text-white shadow-sm' : darkMode ? 'bg-gray-700 text-gray-200 hover:bg-gray-600' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}>
            <span>🏥</span> Health
          </button>
        </div>
      </div>

      {/* ===== ACTIVITY GRID ===== */}
      <div className="px-5 pb-3">
        <div className="grid grid-cols-4 gap-2">
          {activities.map((act) => {
            const last = lastTime[act.key]
            const rem = reminderMap.get(act.key)
            const due = rem?.enabled ? rem.next_due_at : (last ? last + act.intervalHours * 3600000 : null)
            const overdue = due ? Date.now() > due : false
            const urgent = due ? (Date.now() > due - act.intervalHours * 3600000 * 0.1) : false
            return (
              <button key={act.key} onClick={actions[act.key]}
                className={`rounded-xl py-2.5 text-center transition-all hover:scale-[1.03] active:scale-95 relative ${overdue ? 'bg-red-50 dark:bg-red-900/20 ring-1 ring-red-400' : urgent ? 'bg-amber-50 dark:bg-amber-900/20 ring-1 ring-amber-300' : darkMode ? 'bg-gray-700/50' : 'bg-gray-50'}`}
                title={`Last: ${timeAgo(last)}`}>
                <p className="text-sm">{act.icon}</p>
                <p className={`text-[11px] font-bold leading-tight ${overdue ? 'text-red-500' : ''}`}>{act.label}</p>
                <p className={`text-[11px] ${overdue ? 'text-red-500 font-bold' : muted}`}>{timeAgo(last)}</p>
                {due && <p className={`text-[10px] ${overdue ? 'text-red-500 animate-pulse font-bold' : 'text-blue-400'}`}>{overdue ? 'OVERDUE' : timeUntil(due)}</p>}
              </button>
            )
          })}
        </div>
      </div>

      {/* Walk Timer */}
      {walking && (
        <div className="mx-5 mb-3 flex items-center justify-between rounded-xl bg-blue-500/10 p-3 ring-1 ring-blue-500/30">
          <div className="flex items-center gap-3">
            <span className="h-3 w-3 animate-pulse rounded-full bg-blue-500" />
            <div>
              <p className="text-sm font-bold text-blue-600 dark:text-blue-400">🚶 Walking {pet.name}</p>
              <p className="text-xs text-blue-500 tabular-nums">{walkDisplay}</p>
            </div>
          </div>
          <button onClick={() => { stopWalkTimer(); setDetailFor('walk'); }}
            className="rounded-lg bg-red-500 px-3 py-1.5 text-xs font-bold text-white hover:bg-red-600">Stop</button>
        </div>
      )}

      {/* Timer Selector */}
      <div className="px-5 pb-3">
        <select value={timerFor ?? ''} onChange={(e) => setTimerFor(e.target.value || null)}
          className={`w-full rounded-xl border px-3 py-2.5 text-xs font-medium ${darkMode ? 'bg-gray-700 border-gray-600 text-gray-200' : 'bg-white border-gray-200 text-gray-700'}`}>
          <option value="">⏰ Remind me in...</option>
          {activities.map((act) => {
            const rem = reminderMap.get(act.key)
            return <option key={act.key} value={act.key}>{act.icon} {act.label} {rem?.enabled ? `(${rem.interval_hours}h)` : ''}</option>
          })}
        </select>
        {timerFor && (
            <button onClick={() => setTimerFor(null)} className={`mt-1.5 rounded-lg px-3 py-1 text-[10px] font-medium ${darkMode ? 'bg-gray-700 text-gray-400 hover:bg-gray-600' : 'bg-gray-100 text-gray-500 hover:bg-gray-200'}`}>✕ Clear timer</button>
          )}
      </div>

      {/* ===== UNIFIED HEALTH PANEL ===== */}
      {showHealth && (
        <div className={`mx-5 mb-3 rounded-2xl overflow-hidden ${darkMode ? 'bg-gray-800/60 ring-1 ring-gray-700' : 'bg-white shadow-sm ring-1 ring-gray-200'}`}>
          {/* Header with close */}
          <div className={`flex items-center justify-between px-4 pt-3 pb-2 ${darkMode ? 'border-b border-gray-700' : 'border-b border-gray-100'}`}>
            <p className="font-bold text-sm">🏥 Health</p>
            <button onClick={() => setShowHealth(false)} className={`rounded-lg px-2 py-1 text-[10px] font-medium ${darkMode ? 'bg-gray-700 text-gray-300 hover:bg-gray-600' : 'bg-gray-100 text-gray-500 hover:bg-gray-200'}`}>✕ Close</button>
          </div>
          {/* Sub-tabs */}
          <div className={`flex gap-1 px-3 py-2 ${darkMode ? 'bg-gray-900/30' : 'bg-gray-50'}`}>
            {([
              { id: 'conditions', label: '🩺 Conditions', count: healthConditions?.length || 0 },
              { id: 'meds', label: '💊 Meds', count: meds?.length || 0 },
              { id: 'records', label: '📄 Records', count: documents?.length || 0 },
              { id: 'weight', label: '⚖️ Weight', count: weightHistory?.length || 0 },
            ] as const).map(t => (
              <button key={t.id} onClick={() => setHealthTab(t.id)}
                className={`flex items-center gap-1 rounded-lg px-3 py-1.5 text-[11px] font-bold transition-all ${healthTab === t.id ? 'bg-emerald-500 text-white shadow-sm' : darkMode ? 'bg-gray-700 text-gray-300 hover:bg-gray-600' : 'bg-white text-gray-600 hover:bg-gray-100'}`}>
                {t.label}
                {t.count > 0 && <span className={`rounded-full px-1.5 py-0.5 text-[8px] ${healthTab === t.id ? 'bg-white/20' : darkMode ? 'bg-gray-600' : 'bg-gray-200'}`}>{t.count}</span>}
              </button>
            ))}
          </div>
          {/* Content */}
          <div className="px-4 pb-3">
            {/* CONDITIONS TAB */}
            {healthTab === 'conditions' && (
              <div className="space-y-2">
                <p className={`text-[10px] ${muted}`}>Document injuries, chronic conditions, and health risks. Sparky factors these into all care recommendations.</p>
                {healthConditions && healthConditions.length > 0 && (
                  <div className="space-y-1.5">
                    {healthConditions.map((c) => (
                      <div key={c.id} className={`rounded-lg p-2.5 ${darkMode ? 'bg-gray-800' : 'bg-gray-50'}`}>
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="text-xs font-bold">{c.condition_name}</span>
                              <span className={`rounded-full px-1.5 py-0.5 text-[8px] font-bold ${c.status === 'active' ? 'bg-red-500/20 text-red-500' : c.status === 'recovering' ? 'bg-amber-500/20 text-amber-500' : 'bg-green-500/20 text-green-500'}`}>{c.status}</span>
                              <span className={`rounded-full px-1.5 py-0.5 text-[8px] font-bold ${c.severity === 'severe' ? 'bg-red-500/20 text-red-500' : c.severity === 'moderate' ? 'bg-amber-500/20 text-amber-500' : 'bg-blue-500/20 text-blue-500'}`}>{c.severity}</span>
                            </div>
                            <p className={`mt-0.5 text-[10px] ${muted}`}>{c.condition_type.replace('_', ' ')}</p>
                            {c.notes && <p className={`mt-1 text-[10px] ${muted}`}>{c.notes}</p>}
                            {c.activity_restriction && <p className="mt-0.5 text-[10px] text-amber-500">⚠️ {c.activity_restriction}</p>}
                            {c.dietary_impact && <p className="mt-0.5 text-[10px] text-blue-500">🍽️ {c.dietary_impact}</p>}
                          </div>
                          <button onClick={async () => { await deleteHealthCondition(c.id); queryClient.invalidateQueries({ queryKey: ['healthConditions', pet.id] }) }}
                            className={`ml-2 rounded px-1.5 py-0.5 text-[10px] ${darkMode ? 'bg-gray-700 text-gray-400 hover:bg-red-900/30 hover:text-red-400' : 'bg-gray-100 text-gray-500 hover:bg-red-50 hover:text-red-500'}`}>✕</button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                {/* Add condition toggle */}
                <button onClick={() => setShowAddCondForm(!showAddCondForm)}
                  className={`w-full rounded-lg px-3 py-2 text-xs font-bold transition-colors ${showAddCondForm ? 'bg-gray-500 text-white' : darkMode ? 'bg-gray-700 text-gray-200 hover:bg-gray-600' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}>
                  {showAddCondForm ? '− Cancel' : '+ Add Condition'}
                </button>
                {showAddCondForm && (
                  <div className="space-y-2 animate-fadeIn">
                    <input value={newCondName} onChange={(e) => setNewCondName(e.target.value)} placeholder="Condition name (e.g. Arthritis, ACL tear)"
                      className={`w-full rounded-lg border px-2.5 py-2 text-[11px] ${darkMode ? 'bg-gray-800 border-gray-700 text-gray-200 placeholder-gray-500' : 'bg-white border-gray-200 text-gray-900 placeholder-gray-400'}`} />
                    <div className="grid grid-cols-2 gap-2">
                      <select value={newCondType} onChange={(e) => setNewCondType(e.target.value)} className={`rounded-lg border px-2.5 py-2 text-[11px] ${darkMode ? 'bg-gray-800 border-gray-700 text-gray-200' : 'bg-white border-gray-200 text-gray-900'}`}>
                        <option value="chronic">Chronic condition</option>
                        <option value="injury">Injury</option>
                        <option value="risk_factor">Health risk factor</option>
                        <option value="allergy">Allergy</option>
                        <option value="post_surgery">Post-surgery</option>
                        <option value="other">Other</option>
                      </select>
                      <select value={newCondSeverity} onChange={(e) => setNewCondSeverity(e.target.value)} className={`rounded-lg border px-2.5 py-2 text-[11px] ${darkMode ? 'bg-gray-800 border-gray-700 text-gray-200' : 'bg-white border-gray-200 text-gray-900'}`}>
                        <option value="mild">Mild</option>
                        <option value="moderate">Moderate</option>
                        <option value="severe">Severe</option>
                      </select>
                    </div>
                    <input value={newCondRestriction} onChange={(e) => setNewCondRestriction(e.target.value)} placeholder="Activity restriction (optional)"
                      className={`w-full rounded-lg border px-2.5 py-2 text-[11px] ${darkMode ? 'bg-gray-800 border-gray-700 text-gray-200 placeholder-gray-500' : 'bg-white border-gray-200 text-gray-900 placeholder-gray-400'}`} />
                    <input value={newCondDiet} onChange={(e) => setNewCondDiet(e.target.value)} placeholder="Dietary impact (optional)"
                      className={`w-full rounded-lg border px-2.5 py-2 text-[11px] ${darkMode ? 'bg-gray-800 border-gray-700 text-gray-200 placeholder-gray-500' : 'bg-white border-gray-200 text-gray-900 placeholder-gray-400'}`} />
                    <input value={newCondNotes} onChange={(e) => setNewCondNotes(e.target.value)} placeholder="Notes (vet instructions, treatment plan...)"
                      className={`w-full rounded-lg border px-2.5 py-2 text-[11px] ${darkMode ? 'bg-gray-800 border-gray-700 text-gray-200 placeholder-gray-500' : 'bg-white border-gray-200 text-gray-900 placeholder-gray-400'}`} />
                    <button onClick={async () => {
                      if (!newCondName.trim()) return
                      try {
                        await addCondMut.mutateAsync({ petId: pet.id, condition_name: newCondName.trim(), condition_type: newCondType, severity: newCondSeverity, notes: newCondNotes.trim() || undefined, activity_restriction: newCondRestriction.trim() || undefined, dietary_impact: newCondDiet.trim() || undefined })
                        setNewCondName(''); setNewCondNotes(''); setNewCondRestriction(''); setNewCondDiet(''); setShowAddCondForm(false)
                      } catch { /* error */ }
                    }} className="w-full rounded-lg bg-rose-500 px-3 py-2 text-xs font-bold text-white hover:bg-rose-600">+ Add Health Condition</button>
                  </div>
                )}
              </div>
            )}
            {/* MEDS TAB */}
            {healthTab === 'meds' && (
              <div className="space-y-2">
                <div className="flex gap-2">
                  <input value={newMedName} onChange={(e) => setNewMedName(e.target.value)} placeholder="Medication name"
                    className={`flex-1 rounded-lg border px-2.5 py-1.5 text-[11px] focus:outline-none focus:ring-2 focus:ring-violet-500 ${darkMode ? 'bg-gray-800 border-gray-700 text-gray-200 placeholder-gray-500' : 'bg-white border-gray-200 text-gray-900 placeholder-gray-400'}`}
                  />
                </div>
                <div className="flex gap-2">
                  <input value={newMedDosage} onChange={(e) => setNewMedDosage(e.target.value)} placeholder="Dosage (e.g. 1 tablet, 2.5ml)"
                    className={`flex-1 rounded-lg border px-2.5 py-1.5 text-[11px] focus:outline-none focus:ring-1 focus:ring-violet-500 ${darkMode ? 'bg-gray-800 border-gray-700 text-gray-200 placeholder-gray-500' : 'bg-white border-gray-200 text-gray-900 placeholder-gray-400'}`}
                  />
                  <select value={newMedFreq} onChange={(e) => setNewMedFreq(e.target.value)}
                    className={`rounded-lg border px-2.5 py-1.5 text-[11px] ${darkMode ? 'bg-gray-800 border-gray-700 text-gray-200' : 'bg-white border-gray-200 text-gray-700'}`}>
                    <option value="daily">Daily</option>
                    <option value="twice_daily">2x Daily</option>
                    <option value="weekly">Weekly</option>
                    <option value="monthly">Monthly</option>
                    <option value="as_needed">As Needed</option>
                  </select>
                </div>
                <button onClick={async () => {
                  if (!newMedName.trim() || !newMedDosage.trim()) return
                  await addMedMut.mutateAsync({ petId: pet.id, name: newMedName.trim(), dosage: newMedDosage.trim(), frequency: newMedFreq })
                  setNewMedName(''); setNewMedDosage('')
                }} className="w-full rounded-lg bg-violet-500 px-3 py-2 text-xs font-bold text-white hover:bg-violet-600">+ Add Medication</button>
                {purchasedUpgrade && meds && meds.length > 0 && (
                  <div className={`rounded-lg p-3 ${darkMode ? 'bg-gray-800/50' : 'bg-gray-50'}`}>
                    <p className="mb-1.5 text-[11px] font-bold">🧪 Interaction Checker</p>
                    <div className="flex gap-2">
                      <input value={medCheckInput} onChange={(e) => setMedCheckInput(e.target.value)} placeholder="New medication name..."
                        className={`flex-1 rounded-lg border px-2.5 py-1.5 text-[11px] focus:outline-none focus:ring-1 focus:ring-violet-500 ${darkMode ? 'bg-gray-800 border-gray-700 text-gray-200 placeholder-gray-500' : 'bg-white border-gray-200 text-gray-900 placeholder-gray-400'}`}
                      />
                      <button onClick={() => {
                        if (!medCheckInput.trim() || !meds) return
                        const result = checkInteractions(meds.map((m: any) => m.name), medCheckInput.trim())
                        setMedCheckResult(result)
                        haptic(result.severity === 'danger' ? 'error' : result.severity === 'caution' ? 'warning' : 'success')
                      }} className="rounded-lg bg-violet-500 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-violet-600">Check</button>
                    </div>
                    {medCheckResult && (
                      <div className={`mt-2 rounded-lg p-2.5 text-[11px] ${medCheckResult.severity === 'danger' ? 'bg-red-500/20 text-red-600 dark:text-red-400' : medCheckResult.severity === 'caution' ? 'bg-amber-500/20 text-amber-600 dark:text-amber-400' : 'bg-green-500/20 text-green-600 dark:text-green-400'}`}>
                        <p className="font-bold">{medCheckResult.severity === 'danger' ? '🚫' : medCheckResult.severity === 'caution' ? '⚠️' : '✅'} {medCheckResult.message}</p>
                        {medCheckResult.details && <p className="mt-1 opacity-80">{medCheckResult.details}</p>}
                      </div>
                    )}
                  </div>
                )}
                {purchasedUpgrade && (
                  <button onClick={() => {
                    haptic('medium')
                    downloadHealthSummary(pet as any, weightHistory ?? [], meds ?? [], recentActivity ?? [])
                  }} className="w-full rounded-lg bg-emerald-500 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-600">
                    📄 Export Vet-Ready Health Summary
                  </button>
                )}
                {meds && meds.length > 0 ? (
                  <div className="space-y-1 max-h-48 overflow-y-auto">
                    {meds.map((m: any) => (
                      <div key={m.id} className={`flex items-center justify-between rounded-lg px-3 py-2 text-xs ${darkMode ? 'bg-gray-800' : 'bg-gray-50'}`}>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className={`h-2 w-2 rounded-full ${m.active ? 'bg-green-500' : 'bg-gray-400'}`} />
                            <p className={`font-semibold ${!m.active ? 'line-through opacity-50' : ''}`}>{m.name}</p>
                          </div>
                          <p className={`text-[10px] ${muted}`}>{m.dosage} · {m.frequency.replace(/_/g, ' ')}</p>
                          {m.last_given_at && <p className={`text-[10px] ${muted}`}>Last given: {timeAgo(m.last_given_at)}</p>}
                        </div>
                        <div className="flex items-center gap-1 flex-shrink-0">
                          <button onClick={() => logMedGivenMut.mutate(m.id)}
                            className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${darkMode ? 'bg-gray-700 text-gray-300 hover:bg-gray-600' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>💊</button>
                          <button onClick={() => toggleMedMut.mutate(m.id)}
                            className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${darkMode ? 'bg-gray-700 text-gray-300 hover:bg-gray-600' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>
                            {m.active ? '⏸' : '▶️'}
                          </button>
                          <button onClick={() => removeMedMut.mutate(m.id)}
                            className="rounded px-1.5 py-0.5 text-[10px] font-medium text-red-500 hover:bg-red-50 dark:hover:bg-red-900/30">✕</button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className={`text-xs text-center py-2 ${muted}`}>No medications tracked yet.</p>
                )}
              </div>
            )}
            {/* RECORDS TAB */}
            {healthTab === 'records' && (
              <div className="space-y-2">
                <p className={`text-[10px] leading-relaxed ${muted}`}>Upload vet records, vaccination certificates, lab results, and more.</p>
                <div className="flex gap-2">
                  <input value={docName} onChange={(e) => setDocName(e.target.value)} placeholder="Document name"
                    className={`flex-1 rounded-lg border px-2.5 py-1.5 text-[11px] focus:outline-none focus:ring-2 focus:ring-rose-500 ${darkMode ? 'bg-gray-800 border-gray-700 text-gray-200 placeholder-gray-500' : 'bg-white border-gray-200 text-gray-900 placeholder-gray-400'}`}
                  />
                  <select value={docType} onChange={(e) => setDocType(e.target.value)}
                    className={`rounded-lg border px-2.5 py-1.5 text-[11px] ${darkMode ? 'bg-gray-800 border-gray-700 text-gray-200' : 'bg-white border-gray-200 text-gray-700'}`}>
                    <option value="vet_record">🏥 Vet Record</option>
                    <option value="vaccination">💉 Vaccination</option>
                    <option value="lab_result">🔬 Lab Result</option>
                    <option value="prescription">📝 Prescription</option>
                    <option value="other">📄 Other</option>
                  </select>
                </div>
                <div className="flex gap-2">
                  <input value={docNote} onChange={(e) => setDocNote(e.target.value)} placeholder="Notes (optional)"
                    className={`flex-1 rounded-lg border px-2.5 py-1.5 text-[11px] focus:outline-none focus:ring-1 focus:ring-rose-500 ${darkMode ? 'bg-gray-800 border-gray-700 text-gray-200 placeholder-gray-500' : 'bg-white border-gray-200 text-gray-900 placeholder-gray-400'}`}
                  />
                  <input type="file" ref={docFileRef} onChange={async (e) => {
                    const file = e.target.files?.[0]; if (!file || !docName.trim()) return
                    setUploadingDoc(true)
                    try {
                      const uploadFile = file.type.startsWith('image/') ? await compressImage(file) : file
                      await uploadDocument(uploadFile, pet.id, docName.trim(), docType, docNote || undefined)
                      queryClient.invalidateQueries({ queryKey: ['documents', pet.id] })
                      setDocName(''); setDocNote('')
                    } catch { setDocError('Failed to upload document.') } finally { setUploadingDoc(false); if (docFileRef.current) docFileRef.current.value = '' }
                  }} className="hidden" accept=".pdf,.jpg,.jpeg,.png,.doc,.docx" />
                  <button onClick={() => docFileRef.current?.click()} disabled={uploadingDoc || !docName.trim()}
                    className="rounded-lg bg-rose-500 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-rose-600 disabled:opacity-50">
                    {uploadingDoc ? '⏳' : '📤 Upload'}
                    {docError && <p className="mt-1 text-[9px] text-red-500">{docError}</p>}
                  </button>
                </div>
                {documents && documents.length > 0 ? (
                  <div className="space-y-1 max-h-40 overflow-y-auto">
                    {documents.map((d: any) => (
                      <div key={d.id} className={`flex items-center justify-between rounded-lg px-3 py-2 text-xs ${darkMode ? 'bg-gray-800' : 'bg-gray-50'}`}>
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold truncate">{d.name}</p>
                          <p className={`text-[10px] ${muted}`}>{(d.type || '').replace(/_/g, ' ')} · {new Date(d.uploaded_at).toLocaleDateString()}{d.notes ? ` · ${d.notes}` : ''}</p>
                        </div>
                        <button onClick={() => removeDocumentMut.mutate(d.id)}
                          className="rounded px-1.5 py-0.5 text-[10px] font-medium text-red-500 hover:bg-red-50 dark:hover:bg-red-900/30">✕</button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className={`text-xs text-center py-2 ${muted}`}>No documents yet.</p>
                )}
              </div>
            )}
            {/* WEIGHT TAB */}
            {healthTab === 'weight' && (
              <div className="space-y-2">
                <div className="flex gap-2">
                  <input type="number" step="0.1" min="0" value={weightInput} onChange={(e) => setWeightInput(e.target.value)}
                    placeholder="Weight (kg)"
                    className={`flex-1 rounded-lg border px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500 ${darkMode ? 'bg-gray-800 border-gray-700 text-gray-200 placeholder-gray-500' : 'bg-white border-gray-200 text-gray-900 placeholder-gray-400'}`}
                  />
                  <button onClick={async () => {
                    if (!weightInput) return
                    await logWeightMut.mutateAsync({ petId: pet.id, weight: parseFloat(weightInput), notes: weightNote || undefined })
                    setWeightInput(''); setWeightNote('')
                  }} className="rounded-lg bg-emerald-500 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-600">Save</button>
                </div>
                <input value={weightNote} onChange={(e) => setWeightNote(e.target.value)}
                  placeholder="Note (optional)"
                  className={`w-full rounded-lg border px-3 py-1.5 text-[10px] focus:outline-none focus:ring-1 focus:ring-emerald-500 ${darkMode ? 'bg-gray-800 border-gray-700 text-gray-200 placeholder-gray-500' : 'bg-white border-gray-200 text-gray-900 placeholder-gray-400'}`}
                />
                {weightHistory && weightHistory.length > 0 ? (
                  <div className="space-y-1 max-h-32 overflow-y-auto">
                    {weightHistory.map((w: any) => (
                      <div key={w.id} className={`flex items-center justify-between rounded-lg px-3 py-1.5 text-xs ${darkMode ? 'bg-gray-800' : 'bg-gray-50'}`}>
                        <span className="font-semibold">{w.weight} kg</span>
                        <div className="flex items-center gap-2">
                          {w.notes && <span className={`text-[10px] ${muted}`}>{w.notes}</span>}
                          <span className={`text-[10px] ${muted}`}>{new Date(w.date).toLocaleDateString()}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className={`text-xs text-center py-2 ${muted}`}>No weight logged yet.</p>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ===== PLAY ACTIVITIES DRAWER ===== */}
      {showActivity && playRecs && playRecs.length > 0 && (
        <div className={`mx-5 mb-3 rounded-xl overflow-hidden ${darkMode ? 'bg-gray-700/60 ring-1 ring-gray-600' : 'bg-orange-50 ring-1 ring-orange-200'}`}>
          <div className="flex items-center justify-between px-4 pt-3 pb-2">
            <p className="font-bold text-sm">🎮 Play Ideas</p>
            <button onClick={() => setShowActivity(false)} className={`rounded-lg px-2 py-1 text-[10px] font-medium ${darkMode ? 'bg-gray-700 text-gray-300 hover:bg-gray-600' : 'bg-white text-gray-500 hover:bg-gray-100'}`}>✕ Close</button>
          </div>
          <div className="max-h-64 overflow-y-auto px-4 pb-3 space-y-2">
            {playRecs.map((rec, i) => (
              <details key={i} className={`rounded-lg text-xs ${darkMode ? 'bg-gray-800' : 'bg-white'}`}>
                <summary className="flex cursor-pointer items-center justify-between px-3 py-2.5 font-semibold list-none">
                  <span>{rec.activity}</span>
                  <span className={`text-[10px] font-medium ${rec.difficulty === 'easy' ? 'text-green-500' : rec.difficulty === 'moderate' ? 'text-amber-500' : 'text-red-500'}`}>{rec.difficulty}</span>
                </summary>
                <div className="px-3 pb-3 space-y-1.5">
                  <p className="text-[11px] leading-relaxed text-gray-600 dark:text-gray-400">{rec.description}</p>
                  <div className="flex flex-wrap gap-2 text-[10px] text-blue-500"><span>⏱ {rec.duration}</span>{rec.equipment && <span>🔧 {rec.equipment}</span>}</div>
                  <p className="text-[11px] text-gray-500 dark:text-gray-400">💪 {rec.benefits}</p>
                  {rec.leashTip && (
                    <div className={`rounded-md p-2 text-[10px] leading-relaxed ${darkMode ? 'bg-blue-900/20 text-blue-300' : 'bg-blue-50 text-blue-700'}`}>
                      🦮 {rec.leashTip}
                    </div>
                  )}
                </div>
              </details>
            ))}
          </div>
        </div>
      )}

      {/* ===== TRAINING DRAWER ===== */}
      {showActivity && (
        <div className={`mx-5 mb-3 rounded-xl overflow-hidden ${darkMode ? 'bg-gray-700/60 ring-1 ring-gray-600' : 'bg-indigo-50 ring-1 ring-indigo-200'}`}>
          {/* Header */}
          <div className="flex items-center justify-between px-4 pt-3 pb-2">
            <p className="font-bold text-sm">🎓 Training</p>
            <button onClick={() => setShowActivity(false)} className={`rounded-lg px-2 py-1 text-[10px] font-medium ${darkMode ? 'bg-gray-700 text-gray-300 hover:bg-gray-600' : 'bg-white text-gray-500 hover:bg-gray-100'}`}>✕ Close</button>
          </div>

          {/* Tabs: Skills | Treats */}
          <div className="flex gap-1 px-4 pb-2">
            <button onClick={() => setActivityTab('train')}
              className={`rounded-lg px-3 py-1.5 text-[11px] font-semibold transition-colors ${activityTab === 'train' ? 'bg-indigo-500 text-white shadow-sm' : darkMode ? 'bg-gray-800 text-gray-300 hover:bg-gray-600' : 'bg-white text-gray-600 hover:bg-gray-100'}`}>🎯 Skills</button>
            <button onClick={() => setActivityTab('treats')}
              className={`rounded-lg px-3 py-1.5 text-[11px] font-semibold transition-colors ${activityTab === 'treats' ? 'bg-indigo-500 text-white shadow-sm' : darkMode ? 'bg-gray-800 text-gray-300 hover:bg-gray-600' : 'bg-white text-gray-600 hover:bg-gray-100'}`}>🦴 Treats</button>
          </div>

          <div className="max-h-72 overflow-y-auto px-4 pb-4">
            {/* ===== SKILLS TAB ===== */}
            {activityTab === 'train' && (
              <>
                {/* Add new skill */}
                <div className="mb-3">
                  <div className="flex gap-2">
                    <input value={newSkill} onChange={(e) => setNewSkill(e.target.value)}
                      placeholder="Add a skill..."
                      className={`flex-1 rounded-lg border px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500 ${darkMode ? 'bg-gray-800 border-gray-700 text-gray-200 placeholder-gray-500' : 'bg-white border-gray-200 text-gray-900 placeholder-gray-400'}`}
                    />
                    <button onClick={async () => {
                      if (!newSkill.trim()) return
                      try {
                        await addSkillMut.mutateAsync({ petId: pet.id, skill: newSkill.trim() })
                        setNewSkill('')
                      } catch {}
                    }} className="rounded-lg bg-indigo-500 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-600">+</button>
                  </div>
                </div>

                {/* Suggested skills */}
                {recSkills && recSkills.length > 0 && (
                  <div className="mb-3">
                    <p className={`mb-1.5 text-[10px] font-semibold uppercase tracking-wider ${muted}`}>Suggestions</p>
                    <div className="flex flex-wrap gap-1.5">
                      {recSkills.filter((rs) => !skills?.some((s) => s.skill === rs.skill)).slice(0, 8).map((rs) => (
                        <button key={rs.skill} onClick={() => addSkillMut.mutate({ petId: pet.id, skill: rs.skill, notes: rs.description })}
                          className={`rounded-lg px-2.5 py-1 text-[10px] font-medium transition-all hover:scale-105 ${darkMode ? 'bg-gray-800 text-gray-300 border border-gray-700 hover:bg-gray-600' : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-100'}`}
                        >+ {rs.skill}</button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Skills list */}
                {skills && skills.length > 0 ? (
                  <div className="space-y-1.5">
                    {skills.map((s) => {
                      const colors: Record<string, string> = {
                        learning: darkMode ? 'border-amber-700 bg-amber-900/20' : 'border-amber-200 bg-amber-50',
                        known: darkMode ? 'border-green-700 bg-green-900/20' : 'border-green-200 bg-green-50',
                        mastered: darkMode ? 'border-blue-700 bg-blue-900/20' : 'border-blue-200 bg-blue-50',
                      }
                      const badges: Record<string, string> = { learning: '🎯', known: '✅', mastered: '🌟' }
                      return (
                        <div key={s.id} className={`flex items-center justify-between rounded-lg border px-3 py-2 text-xs ${colors[s.status]}`}>
                          <div className="flex-1 min-w-0">
                            <p className="font-semibold truncate">{s.skill}</p>
                            <div className="flex items-center gap-2 text-[10px] text-gray-500 dark:text-gray-400">
                              <span>{badges[s.status]}</span>
                              {s.last_practiced_at && <span>Last: {timeAgo(s.last_practiced_at)}</span>}
                            </div>
                          </div>
                          <div className="flex items-center gap-1 ml-2 flex-shrink-0">
                            <select value={s.status} onChange={(e) => updateSkillMut.mutate({ skillId: s.id, status: e.target.value })}
                              className={`rounded border px-1.5 py-1 text-[10px] font-medium ${darkMode ? 'bg-gray-800 border-gray-700 text-gray-200' : 'bg-white border-gray-200 text-gray-700'}`}>
                              <option value="learning">🎯 Learning</option>
                              <option value="known">✅ Known</option>
                              <option value="mastered">🌟 Mastered</option>
                            </select>
                            <button onClick={() => logPracticeMut.mutate(s.id)}
                              className={`rounded px-1.5 py-1 text-[10px] font-medium ${darkMode ? 'bg-gray-800 hover:bg-gray-700 text-gray-300' : 'bg-white hover:bg-gray-100 text-gray-600'}`}
                              title="Log practice">🔄</button>
                            <button onClick={() => removeSkillMut.mutate(s.id)}
                              className="rounded px-1.5 py-1 text-[10px] font-medium text-red-500 hover:bg-red-50 dark:hover:bg-red-900/30"
                              title="Remove">✕</button>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                ) : (
                  <p className={`text-xs text-center py-4 ${muted}`}>
                    🐾 No skills yet! Type one above or tap a suggestion to begin.
                  </p>
                )}
              </>
            )}

            {/* ===== TREATS TAB ===== */}
            {activityTab === 'treats' && (
              <>
                <p className={`mb-2 text-[11px] leading-relaxed ${muted}`}>
                  🦴 Reward your pet with healthy treats during training. The best treats are single-ingredient, low-calorie, and species-appropriate. <strong>Always break treats into tiny pieces</strong> — the reward is the taste, not the volume!
                </p>
                {treatRecs && treatRecs.length > 0 ? (
                  <div className="space-y-1.5">
                    {treatRecs.map((t) => {
                      const qualityColor = t.ingredient_quality === 'premium' ? 'text-emerald-500' : t.ingredient_quality === 'good' ? 'text-blue-500' : 'text-amber-500'
                      const ratingColor = t.rating >= 88 ? 'text-emerald-500' : t.rating >= 78 ? 'text-blue-500' : 'text-amber-500'
                      return (
                        <div key={t.id} className={`rounded-lg border p-2.5 text-xs ${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
                          <div className="flex items-center justify-between">
                            <p className="font-semibold">{t.treat}</p>
                            <span className={`font-bold text-sm ${ratingColor}`}>{t.rating}</span>
                          </div>
                          <p className="text-[11px] text-gray-500 dark:text-gray-400">{t.brand} · <span className={qualityColor}>{t.ingredient_quality}</span> · {t.price}</p>
                          <p className={`mt-0.5 text-[11px] leading-relaxed ${muted}`}>{t.description}</p>
                          {t.caution && <p className="mt-0.5 text-[10px] text-amber-500">⚠️ {t.caution}</p>}
                        </div>
                      )
                    })}
                  </div>
                ) : (
                  <p className={`text-xs text-center py-4 ${muted}`}>No treat recommendations for this species.</p>
                )}
              </>
            )}
          </div>
        </div>
      )}

      {/* ===== ACTIVITY LOG ===== */}
      {showLog && (
        <div className={`mx-5 mb-3 max-h-40 overflow-y-auto rounded-xl p-3 text-xs ${darkMode ? 'bg-gray-700/50' : 'bg-gray-50'}`}>
          <p className="mb-2 font-bold">📋 Activity History</p>
          {!recentActivity || recentActivity.length === 0 ? <p className={muted}>No activity yet</p> : recentActivity.map((log) => {
            const d = new Date(log.timestamp)
            return <div key={log.id} className="flex items-center justify-between py-0.5"><span className="capitalize">{log.activity.replace(/_/g, ' ')}</span><span className={muted}>{d.toLocaleDateString()} {d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span></div>
          })}
        </div>
      )}

      {/* ===== QUICK ACTION BUTTONS ===== */}
      <div className="px-5 pb-4 flex flex-wrap gap-2">
        {activities.slice(0, 4).map((act) => {
          const rem = reminderMap.get(act.key)
          const overdue = rem?.enabled && rem.next_due_at ? Date.now() > rem.next_due_at : false
          const colors: Record<string, string> = { blue: 'bg-blue-500 hover:bg-blue-600', cyan: 'bg-cyan-500 hover:bg-cyan-600', emerald: 'bg-emerald-500 hover:bg-emerald-600', orange: 'bg-orange-500 hover:bg-orange-600', purple: 'bg-purple-500 hover:bg-purple-600', pink: 'bg-pink-500 hover:bg-pink-600' }
          return <button key={act.key} onClick={actions[act.key]} className={`flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-semibold text-white transition-all hover:scale-105 active:scale-95 ${colors[act.color] ?? 'bg-gray-500'} ${overdue ? 'ring-2 ring-red-300 animate-pulse' : ''}`}>{act.icon} {act.label}</button>
        })}
      </div>

      {/* ===== DETAILED CARE INFO ===== */}
      {showDetail && careInfo && (
        <div className={`mx-5 mb-5 space-y-3 rounded-xl p-4 text-xs ${darkMode ? 'bg-gray-700/50' : 'bg-blue-50'}`}>
          <div><p className="mb-0.5 font-bold">🍽️ Food</p><p className="leading-relaxed opacity-90">{careInfo.food_amount}</p></div>
          <div><p className="mb-0.5 font-bold">📅 Feeding</p><p className="leading-relaxed opacity-90">{careInfo.feed_freq}</p></div>
          {careInfo.walk_freq && <div><p className="mb-0.5 font-bold">🚶 Walks</p><p className="leading-relaxed opacity-90">{careInfo.walk_freq}</p></div>}
          {careInfo.litter_info && <div><p className="mb-0.5 font-bold">🗑️ Litter</p><p className="leading-relaxed opacity-90">{careInfo.litter_info}</p></div>}
          {careInfo.cage_clean_freq && <div><p className="mb-0.5 font-bold">🧹 Cleaning</p><p className="leading-relaxed opacity-90">{careInfo.cage_clean_freq}</p></div>}

          {/* Age-adjusted advice */}
          {ageAdvice && ageAdvice.length > 0 && (
            <div className={`border-t pt-3 ${darkMode ? 'border-gray-600' : 'border-blue-200'}`}>
              <p className="mb-2 font-bold text-indigo-500">📌 {ageAdvice[0].ageGroup}-Specific Care</p>
              <div className="space-y-1.5">
                {ageAdvice.map((a: { ageGroup: string; advice: string }, i: number) => (
                  <p key={i} className="text-[11px] leading-relaxed">{a.advice}</p>
                ))}
              </div>
            </div>
          )}

          <div className={`border-t pt-3 ${darkMode ? 'border-gray-600' : 'border-blue-200'}`}>
            <p className="mb-2 font-bold text-rose-500">🚨 Urine Health</p>
            <div className="mb-2 rounded-lg border border-green-200 bg-green-50 p-2 dark:border-green-800 dark:bg-green-900/20"><p className="mb-0.5 text-[11px] font-bold text-green-700">✅ Normal</p><p className="text-[11px] leading-relaxed">{careInfo.urine_normal}</p></div>
            <div className="rounded-lg border border-red-200 bg-red-50 p-2 dark:border-red-800 dark:bg-red-900/20"><p className="mb-0.5 text-[11px] font-bold text-red-700">⚠️ Warning</p><p className="text-[11px] leading-relaxed">{careInfo.urine_warning}</p></div>
          </div>
          <div className={`border-t pt-3 ${darkMode ? 'border-gray-600' : 'border-blue-200'}`}>
            <p className="mb-2 font-bold text-amber-500">👀 Watch For</p><p className="leading-relaxed">{careInfo.warning_signs}</p>
          </div>
          <div className={`border-t pt-3 ${darkMode ? 'border-gray-600' : 'border-blue-200'}`}>
            <p className="mb-2 font-bold text-emerald-500">💡 Advice</p><p className="leading-relaxed">{careInfo.general_advice}</p>
          </div>
        </div>
      )}

      {/* Modals */}
      {timerFor && (
        <TimerModal petId={pet.id} activity={timerFor}
          currentInterval={reminderMap.get(timerFor)?.interval_hours ?? 12}
          onClose={() => setTimerFor(null)} label={reminderMap.get(timerFor)?.manual_label ?? undefined} />
      )}
      {detailFor && (
        <ActivityDetailModal petId={pet.id} activity={detailFor} species={pet.species}
          onClose={() => setDetailFor(null)} initialDuration={detailFor === 'walk' ? walkTimer : undefined} />
      )}
    </div>
  )
}
