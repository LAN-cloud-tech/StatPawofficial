import { useState, useRef, useEffect, useCallback } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useTheme } from '~/lib/theme'
import {
  listPets, getCareInfo, getFoodRatings, getRecommendations, getTreats,
  symptomChecker, getPlayRecommendations, getRecommendedSkills, getAgeAdjustedAdvice,
  listActivityForPet, listWeightForPet, listMeds, listHealthConditions,
} from '~/lib/db'
import { getBreedNotes } from '~/lib/breeds'
import { haptic } from '~/lib/haptic'
import {
  HEALTH_WARNING_SIGNS,
  FEEDING_FACTS,
  ENRICHMENT_CARE,
  SUBTLE_WARNING_SIGNS,
  KNOWLEDGE_BASE_SOURCES,
} from '~/lib/knowledgeBase'

interface Message { role: 'user' | 'sparky'; text: string; navTarget?: string; followUps?: string[] }

// ── Fuzzy string matching for better intent classification ──
function levenshtein(a: string, b: string): number {
  const m = a.length, n = b.length
  if (m === 0) return n
  if (n === 0) return m
  const dp: number[][] = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0))
  for (let i = 0; i <= m; i++) dp[i][0] = i
  for (let j = 0; j <= n; j++) dp[0][j] = j
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost)
    }
  }
  return dp[m][n]
}

function fuzzyIncludes(text: string, pattern: string, threshold = 2): boolean {
  if (text.includes(pattern)) return true
  if (pattern.length < 4) return false
  const words = text.split(/\s+/)
  for (const word of words) {
    if (word.length < 3) continue
    const dist = levenshtein(word, pattern)
    if (dist <= threshold && dist < pattern.length / 2) return true
  }
  return false
}

type NavTarget = 'home' | 'explore' | 'add-pet' | 'explore-food' | 'explore-toys' | 'explore-health' | 'explore-vets' | 'explore-treats' | 'explore-symptoms' | 'explore-training'

interface NavAction { target: NavTarget; label: string; icon: string }

const NAV_ACTIONS: NavAction[] = [
  { target: 'home', label: 'Go to Home', icon: '🏠' },
  { target: 'explore', label: 'Explore Guides', icon: '🔍' },
  { target: 'add-pet', label: 'Add a Pet', icon: '➕' },
  { target: 'explore-food', label: 'Food Ratings', icon: '🍽️' },
  { target: 'explore-toys', label: 'Toy & Product Picks', icon: '🎾' },
  { target: 'explore-treats', label: 'Treat Recommendations', icon: '🦴' },
  { target: 'explore-health', label: 'Health & Vet Info', icon: '⚕️' },
  { target: 'explore-vets', label: 'Find a Vet', icon: '🏥' },
  { target: 'explore-symptoms', label: 'Symptom Checker', icon: '🩺' },
  { target: 'explore-training', label: 'Training Guide', icon: '🎓' },
]

// ── Self-learning: track question frequency in localStorage ──
function trackQuestion(question: string) {
  if (typeof window === 'undefined') return
  const key = 'statpaw-sparky-questions'
  try {
    const stored = JSON.parse(localStorage.getItem(key) || '{}')
    const lower = question.toLowerCase()
    const category = categorizeQuestion(lower)
    if (category) {
      stored[category] = (stored[category] || 0) + 1
      localStorage.setItem(key, JSON.stringify(stored))
    }
  } catch {}
}

function categorizeQuestion(q: string): string | null {
  // Health trigger override: if health triggers match, categorize as health
  const healthTriggers = ['needs help', 'medical advice', 'medical', 'health issue', 'health problem', 'health concern', 'in pain', 'is hurting', 'is hurt', 'got hurt', 'injured', 'injury', 'wound', 'not feeling well', 'feeling sick', 'looks sick', 'looks ill', 'seems sick', 'seems ill', 'something is wrong', 'something wrong', 'not acting right', 'not normal', 'hurt', 'hurting', 'pain', 'suffering', 'distress', 'chronic condition', 'long term', 'long-term', 'recovery', 'recovering', 'post surgery', 'post-surgery', 'rehab']
  if (healthTriggers.some(t => q.includes(t) || fuzzyIncludes(q, t))) return 'health'

  // Feeding-specific phrases only
  const feedingPhrases = ['what should i feed', 'how much should i feed', 'how much food', 'what food', 'best food', 'food recommendation', 'feeding schedule', 'how often should i feed', 'can my pet eat']
  if (feedingPhrases.some(p => q.includes(p) || fuzzyIncludes(q, p))) return 'feeding'

  // Training-specific phrases only
  const trainingPhrases = ['how to train', 'how do i train', 'how to teach', 'how do i teach', 'training tips', 'teach my', 'train my', 'leash training', 'crate training', 'potty training', 'how to stop', 'how do i stop', 'behavioral problem', 'behavior issue']
  if (trainingPhrases.some(p => q.includes(p) || fuzzyIncludes(q, p))) return 'training'

  const categories: Record<string, string[]> = {
    feeding: ['feed', 'food', 'diet', 'nutrition', 'hungry', 'meal', 'kibble', 'portion', 'calories'],
    exercise: ['walk', 'exercise', 'run', 'energetic', 'hyper', 'active', 'jog', 'fetch', 'agility'],
    training: ['train', 'teach', 'behavior', 'sit', 'stay', 'come', 'recall', 'trick', 'obedience', 'clicker', 'leash training', 'crate training', 'potty training', 'command', 'barking', 'biting', 'nipping', 'jumping', 'chewing'],
    health: ['sick', 'ill', 'symptom', 'not right', 'something wrong', 'vomit', 'diarrhea', 'coughing', 'sneezing', 'lethargic', 'fever', 'dehydration', 'pain', 'hurt', 'injured', 'wound', 'lump', 'tumor', 'infection', 'not eating', 'stopped eating', 'lost appetite', 'pale gums', 'limping'],
    vet: ['vet', 'vaccin', 'checkup', 'shot', 'doctor', 'appointment', 'spay', 'neuter', 'dental', 'bloodwork', 'clinic', 'hospital', 'rabies', 'booster'],
    treats: ['treat', 'snack', 'reward', 'cookie', 'bone', 'jerky', 'dental treat', 'chew'],
    grooming: ['groom', 'brush', 'bathe', 'bath', 'nail', 'fur', 'coat', 'shedding', 'trim', 'deshed', 'teeth', 'ear cleaning', 'mat', 'tangle', 'dandruff', 'odor'],
    weight: ['weight', 'fat', 'obese', 'overweight', 'thin', 'underweight', 'skinny', 'body condition', 'lose weight', 'gain weight'],
    medication: ['medication', 'medicine', 'meds', 'prescription', 'pill', 'dose', 'dosage', 'drug', 'antibiotic', 'steroid', 'heartworm', 'side effect', 'interaction'],
    emergency: ['poison', 'toxic', 'swallowed', 'emergency', 'dying', 'unconscious', 'seizure', 'choking', 'bleeding', 'not breathing', 'ate something'],
  }
  let bestCategory: string | null = null
  let bestScore = 0
  for (const [cat, keywords] of Object.entries(categories)) {
    let score = 0
    for (const kw of keywords) {
      if (q.includes(kw) || fuzzyIncludes(q, kw)) score += 1
    }
    // Negative signal: if the question has training words, reduce health/feeding scores
    if (cat !== 'training' && ['train', 'teach', 'trick', 'command', 'obedience'].some(w => q.includes(w))) score -= 2
    // If the question has medical words, reduce training score
    if (cat === 'training' && ['sick', 'ill', 'symptom', 'vomit', 'diarrhea', 'lump', 'pain', 'fever', 'lethargic', 'not eating', 'hurt', 'medical', 'needs help'].some(w => q.includes(w))) score -= 3
    if (score > bestScore) { bestScore = score; bestCategory = cat }
  }
  return bestCategory
}

function getTopCategories(): string[] {
  if (typeof window === 'undefined') return []
  try {
    const stored = JSON.parse(localStorage.getItem('statpaw-sparky-questions') || '{}')
    return Object.entries(stored as Record<string, number>).sort((a, b) => b[1] - a[1]).map(e => e[0]).slice(0, 3)
  } catch { return [] }
}

// ── Time helpers ──
function timeAgo(ts: number): string {
  const diff = Date.now() - ts
  const hours = Math.floor(diff / 3600000)
  const days = Math.floor(hours / 24)
  if (days > 0) return `${days} day${days > 1 ? 's' : ''}`
  if (hours > 0) return `${hours} hour${hours > 1 ? 's' : ''}`
  const mins = Math.floor(diff / 60000)
  if (mins > 0) return `${mins} min`
  return 'just now'
}

function isOverdue(ts: number | null, intervalHours: number): boolean {
  if (!ts) return true
  return (Date.now() - ts) / 3600000 > intervalHours
}

export function SparkyAssistant({ ownerId, onNavigate }: { ownerId: string; onNavigate?: (target: string) => void }) {
  const { darkMode } = useTheme()
  const { data: pets } = useQuery({ queryKey: ['pets', ownerId], queryFn: () => listPets(ownerId) })
  const petList = pets ?? []

  // Multi-pet: track which pet is currently selected in chat
  const [selectedPetId, setSelectedPetId] = useState<string | null>(null)
  const selectedPet = petList.find(p => p.id === selectedPetId) ?? petList[0] ?? null
  const species = selectedPet?.species || 'dog'

  const { data: careInfo } = useQuery({ queryKey: ['careInfo', species], queryFn: () => getCareInfo(species), enabled: !!selectedPet })
  const { data: foodRatings } = useQuery({ queryKey: ['foodRatings', species], queryFn: () => getFoodRatings(species), enabled: !!selectedPet })
  const { data: recommendations } = useQuery({ queryKey: ['recommendations', species], queryFn: () => getRecommendations(species), enabled: !!selectedPet })
  const { data: treats } = useQuery({ queryKey: ['treats', species], queryFn: () => getTreats(species), enabled: !!selectedPet })
  const { data: activityLog } = useQuery({ queryKey: ['activity', selectedPet?.id], queryFn: () => listActivityForPet(selectedPet!.id, 20), enabled: !!selectedPet })
  const { data: weightHistory } = useQuery({ queryKey: ['weight', selectedPet?.id], queryFn: () => listWeightForPet(selectedPet!.id), enabled: !!selectedPet })
  const { data: meds } = useQuery({ queryKey: ['meds', selectedPet?.id], queryFn: () => listMeds(selectedPet!.id), enabled: !!selectedPet })
  const { data: healthConditions } = useQuery({ queryKey: ['healthConditions', selectedPet?.id], queryFn: () => listHealthConditions(selectedPet!.id), enabled: !!selectedPet })

  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [showNav, setShowNav] = useState(false)
  const [isListening, setIsListening] = useState(false)
  const chatEnd = useRef<HTMLDivElement>(null)
  const chatContainerRef = useRef<HTMLDivElement>(null)
  const initialized = useRef(false)
  const recognitionRef = useRef<any>(null)

  // Generate proactive insights on load
  const generateInsights = useCallback((): string | null => {
    if (!selectedPet) return null
    const pet = selectedPet
    const insights: string[] = []

    // Check overdue activities
    const care = careInfo
    const feedOverdue = isOverdue(pet.last_fed_at, care?.feed_interval_hours ?? 12)
    const walkOverdue = pet.species === 'dog' && isOverdue(pet.last_walked_at, care?.walk_interval_hours ?? 12)
    const playOverdue = isOverdue(pet.last_played_at, care?.play_interval_hours ?? 12)

    if (feedOverdue && pet.last_fed_at) {
      insights.push(`🍽️ ${pet.name} hasn't been fed in ${timeAgo(pet.last_fed_at)} — might be hungry!`)
    } else if (feedOverdue && !pet.last_fed_at) {
      insights.push(`🍽️ No feeding recorded for ${pet.name} yet. Log a meal to start tracking!`)
    }
    if (walkOverdue && pet.last_walked_at) {
      insights.push(`🚶 ${pet.name} hasn't walked in ${timeAgo(pet.last_walked_at)} — time for a stroll?`)
    }
    if (playOverdue && pet.last_played_at) {
      insights.push(`🎾 ${pet.name} hasn't played in ${timeAgo(pet.last_played_at)} — some playtime?`)
    }

    // Weight trend analysis
    if (weightHistory && weightHistory.length >= 2) {
      const recent = weightHistory[0]
      const older = weightHistory[weightHistory.length - 1]
      const change = recent.weight - older.weight
      const pct = Math.abs(change / older.weight * 100)
      if (pct > 10) {
        insights.push(`⚖️ ${pet.name}'s weight ${change > 0 ? 'increased' : 'decreased'} ${pct.toFixed(1)}% — worth mentioning to your vet.`)
      }
    }

    // Medication reminders
    if (meds && meds.length > 0) {
      const activeMeds = meds.filter(m => m.active)
      if (activeMeds.length > 0) {
        insights.push(`💊 ${pet.name} has ${activeMeds.length} active medication${activeMeds.length > 1 ? 's' : ''}. Don't forget today's doses!`)
      }
    }

    // Health condition alerts
    if (healthConditions && healthConditions.length > 0) {
      const active = healthConditions.filter(c => c.status === 'active' || c.status === 'recovering')
      if (active.length > 0) {
        const withRestrictions = active.filter(c => c.activity_restriction)
        if (withRestrictions.length > 0) {
          insights.push(`🩺 ${pet.name} has ${active.length} active health condition${active.length > 1 ? 's' : ''} with activity restrictions. Ask me for details.`)
        }
      }
    }

    // Activity patterns
    if (activityLog && activityLog.length >= 3) {
      const today = new Date().toDateString()
      const todayActivities = activityLog.filter(a => new Date(a.timestamp).toDateString() === today)
      if (todayActivities.length === 0) {
        insights.push(`📊 No activities logged for ${pet.name} today. Start with a meal log!`)
      }
    }

    if (insights.length === 0) return null
    return `📋 Daily Check-In for ${pet.name}:\n\n${insights.join('\n')}`
  }, [selectedPet, careInfo, weightHistory, meds, healthConditions, activityLog])

  useEffect(() => {
    if (initialized.current || petList.length === 0) return
    initialized.current = true
    const insight = generateInsights()
    const greeting = petList.length === 1
      ? `Hi! I'm Sparky 🐶 I'm watching over ${petList[0].name}. `
      : `Hi! I'm Sparky 🐶 I can help with all ${petList.length} of your pets. `
    const tips = petList.length === 1
      ? 'Ask me about feeding, exercise, symptoms, training, or anything else!'
      : 'Tap a pet\'s name below to switch between them. Ask me anything!'
    setMessages([{ role: 'sparky', text: insight ? `${greeting}${tips}\n\n${insight}` : `${greeting}${tips}` }])
  }, [petList, generateInsights])

  useEffect(() => { chatEnd.current?.scrollIntoView({ behavior: 'smooth' }) }, [messages])

  const scrollToBottom = useCallback(() => {
    chatContainerRef.current?.scrollTo({ top: chatContainerRef.current.scrollHeight, behavior: 'smooth' })
  }, [])

  const navigate = useCallback((target: NavTarget) => {
    const action = NAV_ACTIONS.find(a => a.target === target)
    if (action) {
      setMessages(prev => [...prev, { role: 'user', text: `${action.icon} ${action.label}` }])
      setMessages(prev => [...prev, { role: 'sparky', text: `Taking you to ${action.label} ${action.icon}`, navTarget: target }])
      onNavigate?.(target)
    }
    setShowNav(false)
  }, [onNavigate])

  // ── Scored intent classifier with health triggers ──
  // Health trigger phrases force-classify as health regardless of other keywords
  const HEALTH_TRIGGERS = [
    'needs help', 'medical advice', 'medical', 'health issue', 'health problem', 'health concern',
    'in pain', 'is hurting', 'is hurt', 'got hurt', 'injured', 'injury', 'wound', 'bleeding',
    'not feeling well', 'feeling sick', 'looks sick', 'looks ill', 'seems sick', 'seems ill',
    'something is wrong', 'something wrong', 'not acting right', 'not normal', 'abnormal',
    'should i take to vet', 'should i see a vet', 'do i need a vet', 'is this normal',
    'is it serious', 'is it dangerous', 'is it an emergency', 'when to worry',
    'should i be worried', 'should i be concerned', 'is it safe', 'is it ok',
    'hurt', 'hurting', 'pain', 'suffering', 'distress', 'discomfort',
    'chronic condition', 'long term', 'long-term', 'underlying', 'pre-existing',
    'diagnosed with', 'has a condition', 'has condition', 'living with',
    'recovery', 'recovering', 'post surgery', 'post-surgery', 'after surgery',
    'rehabilitation', 'rehab', 'physical therapy',
  ]

  // Feeding-specific phrases (only match when actually about food, not 'what should I feed my sick dog')
  const FEEDING_PHRASES = [
    'what should i feed', 'how much should i feed', 'how much food', 'what food', 'best food',
    'food recommendation', 'food for', 'diet for', 'nutrition for', 'feeding schedule',
    'how often should i feed', 'when should i feed', 'portion size', 'how many calories',
    'what can my pet eat', 'is this food safe', 'can my pet eat',
  ]

  // Training-specific phrases (only match when actually about training)
  const TRAINING_PHRASES = [
    'how to train', 'how do i train', 'how to teach', 'how do i teach', 'training tips',
    'teach my', 'train my', 'training my', 'leash training', 'crate training',
    'potty training', 'house training', 'obedience training', 'clicker training',
    'how to stop', 'how do i stop', 'how to get my pet to', 'how do i get my pet to',
    'behavioral problem', 'behavior issue', 'bad behavior',
  ]

  const INTENT_KEYWORDS: Record<string, { primary: string[]; secondary: string[]; negative: string[] }> = {
    emergency: {
      primary: ['poison', 'toxic', 'swallowed', 'ate something', 'emergency', 'aspca', 'dying', 'unconscious', 'seizure', 'choking', 'bleeding', 'not breathing', 'collapsed', 'can\'t breathe', 'cant breathe'],
      secondary: ['danger', 'urgent', 'immediately', 'help me now', 'life threatening', 'life-threatening'],
      negative: ['train', 'teach', 'trick'],
    },
    not_eating: {
      primary: ['not eating', "won't eat", 'wont eat', 'stopped eating', 'refusing food', 'refusing to eat', 'loss of appetite', 'no appetite'],
      secondary: ['appetite', 'hungry but', 'used to eat'],
      negative: ['train', 'teach', 'trick', 'exercise'],
    },
    symptoms: {
      primary: ['sick', 'ill', 'symptom', 'something wrong', 'not right', 'lethargic', 'letharg', 'vomit', 'diarrhea', 'coughing', 'sneezing', 'discharge', 'pale gums', 'limping', 'lump', 'tumor', 'infection', 'fever', 'dehydration', 'constipation', 'blood in', 'pain', 'hurt', 'injured', 'wound', 'not feeling well', 'feeling sick', 'looks sick', 'looks ill', 'seems sick', 'seems ill', 'abnormal', 'not normal', 'not acting right', 'something is wrong'],
      secondary: ['not acting normal', 'different', 'weird', 'strange behavior', 'pacing', 'panting', 'scratching', 'itching', 'hair loss', 'bald spot', 'redness', 'swelling', 'bad breath', 'drooling', 'wobbly', 'stumbling', 'tremor', 'shaking', 'distress', 'discomfort', 'suffering'],
      negative: ['train', 'teach', 'trick', 'obedience', 'sit', 'stay', 'come', 'recall', 'leash', 'clicker', 'how to train', 'how to teach', 'training tips'],
    },
    medication: {
      primary: ['medication', 'medicine', 'meds', 'prescription', 'pill', 'dose', 'dosage', 'drug', 'antibiotic', 'steroid', 'painkiller', 'heartworm', 'flea med', 'tick med', 'side effect', 'interaction'],
      secondary: ['prescribe', 'refill', 'give med', 'administer', 'how much medicine', 'how much medication'],
      negative: ['train', 'teach', 'trick', 'exercise', 'play', 'how to train'],
    },
    vet: {
      primary: ['vet', 'veterinarian', 'vaccin', 'checkup', 'check up', 'shot', 'doctor', 'appointment', 'spay', 'neuter', 'dental cleaning', 'bloodwork', 'annual visit', 'should i take to vet', 'should i see a vet', 'do i need a vet', 'when to see vet'],
      secondary: ['clinic', 'hospital', 'exam', 'check-up', 'booster', 'rabies', 'distemper'],
      negative: ['train', 'teach', 'trick', 'how to train'],
    },
    feeding: {
      primary: ['feed', 'food', 'diet', 'nutrition', 'hungry', 'how much food', 'portion', 'meal', 'kibble', 'wet food', 'dry food', 'raw diet', 'calories', 'what should i feed', 'how much should i feed', 'what food', 'best food', 'food recommendation', 'feeding schedule', 'how often should i feed', 'can my pet eat', 'is this food safe'],
      secondary: ['eat', 'bowl', 'supplement', 'vitamin', 'portion size', 'how many calories'],
      negative: ['not eating', 'sick', 'vomit', 'diarrhea', 'poison', 'hurt', 'pain', 'injured', 'medical', 'health issue', 'needs help', 'medical advice', 'not feeling well', 'something wrong', 'in pain', 'is it serious', 'should i be worried', 'should i be concerned'],
    },
    exercise: {
      primary: ['walk', 'exercise', 'run', 'energetic', 'hyper', 'active', 'jog', 'hike', 'fetch', 'swimming', 'agility'],
      secondary: ['energy', 'stamina', 'endurance', 'cardio', 'tired', 'restless', 'pent up'],
      negative: ['sick', 'injured', 'limping', 'lethargic', 'train', 'teach', 'hurt', 'pain', 'medical', 'health issue', 'needs help', 'recovery', 'recovering', 'post surgery', 'rehab'],
    },
    play: {
      primary: ['play', 'fun', 'bored', 'enrichment', 'toy', 'games', 'entertain', 'stimulation'],
      secondary: ['interactive', 'puzzle', 'tug', 'chase', 'hide and seek', 'bond'],
      negative: ['sick', 'injured', 'lethargic', 'hurt', 'pain', 'medical', 'needs help'],
    },
    training: {
      primary: ['train', 'teach', 'behavior', 'obedience', 'trick', 'leash training', 'crate training', 'potty training', 'house training', 'clicker', 'command', 'recall', 'stay', 'heel', 'leave it', 'drop it', 'how to train', 'how do i train', 'how to teach', 'how do i teach', 'training tips', 'teach my', 'train my', 'how to stop', 'how do i stop', 'how to get my pet to', 'behavioral problem', 'behavior issue', 'bad behavior'],
      secondary: ['sit', 'come', 'down', 'roll over', 'shake', 'high five', 'boundary', 'manner', 'discipline', 'barking', 'biting', 'nipping', 'jumping up', 'chewing', 'digging', 'socializ'],
      negative: ['sick', 'injured', 'lethargic', 'vomit', 'diarrhea', 'fever', 'lump', 'tumor', 'medication', 'medicine', 'vet', 'vaccin', 'hurt', 'pain', 'medical', 'health issue', 'needs help', 'medical advice', 'not feeling well', 'something wrong', 'in pain', 'is it serious', 'should i be worried', 'should i be concerned', 'recovery', 'recovering', 'post surgery'],
    },
    treats: {
      primary: ['treat', 'snack', 'reward', 'cookie', 'bone', 'dental treat', 'training treat', 'chew'],
      secondary: ['jerky', 'freeze dried', 'biscuit', 'dental stick'],
      negative: ['sick', 'poison', 'toxic', 'hurt', 'pain', 'medical'],
    },
    grooming: {
      primary: ['groom', 'brush', 'bathe', 'bath', 'nail', 'fur', 'coat', 'shedding', 'clipping', 'trim', 'deshed', 'teeth', 'ear cleaning', 'anal gland'],
      secondary: ['mat', 'tangle', 'dandruff', 'flaky', 'overgrown', 'smell', 'odor'],
      negative: ['train', 'teach', 'sick', 'hurt', 'pain', 'medical'],
    },
    habitat: {
      primary: ['litter', 'cage', 'habitat', 'tank', 'enclosure', 'terrarium', 'aquarium', 'clean cage', 'clean tank', 'substrate', 'bedding'],
      secondary: ['filter', 'heater', 'thermometer', 'humidity', 'temperature', 'uvb', 'basking', 'water change', 'decor', 'hide'],
      negative: ['train', 'teach', 'sick', 'hurt', 'pain', 'medical'],
    },
    water: {
      primary: ['water', 'drink', 'hydrat', 'dehydr', 'thirsty', 'water bowl', 'water fountain'],
      secondary: ['fluid', 'moisture', 'drinking a lot', 'not drinking'],
      negative: ['train', 'teach', 'water change', 'hurt', 'pain', 'medical'],
    },
    weight: {
      primary: ['weight', 'fat', 'obese', 'overweight', 'thin', 'underweight', 'skinny', 'lose weight', 'gain weight', 'body condition'],
      secondary: ['heavy', 'light', 'scale', 'bcs', 'body score'],
      negative: ['train', 'teach', 'sick', 'hurt', 'pain', 'medical'],
    },
    age: {
      primary: ['age', 'senior', 'puppy', 'kitten', 'young', 'old', 'getting old', 'life expectancy', 'lifespan', 'growth', 'growing'],
      secondary: ['juvenile', 'adult', 'mature', 'elderly', 'aging'],
      negative: ['train', 'teach', 'sick', 'hurt', 'pain', 'medical'],
    },
    breed: {
      primary: ['breed', 'temperament', 'personality', 'characteristics', 'breed info', 'breed guide'],
      secondary: ['species info', 'about this', 'tell me about'],
      negative: ['train', 'teach', 'sick', 'hurt', 'pain', 'medical'],
    },
    activity_history: {
      primary: ['when.*last', 'last.*fed', 'last.*walk', 'last.*play', 'when did', 'how long since', 'activity history', 'last activity'],
      secondary: ['recently', 'track record', 'log history'],
      negative: ['train', 'teach', 'sick', 'hurt', 'pain', 'medical'],
    },
    today_summary: {
      primary: ['today', 'summary', 'what.*did', 'status', 'how.*doing', 'check.in', 'daily report'],
      secondary: ['overview', 'recap', 'how was'],
      negative: ['train', 'teach', 'sick', 'hurt', 'pain', 'medical'],
    },
    capabilities: {
      primary: ['what can you do', 'what do you know', 'capabilities', 'features', 'what are you', 'who are you'],
      secondary: ['introduce', 'about you', 'help me with', 'what do you help with'],
      negative: [],
    },
    health_conditions: {
      primary: ['chronic condition', 'long term', 'long-term', 'underlying', 'pre-existing', 'diagnosed with', 'has a condition', 'has condition', 'living with', 'recovery', 'recovering', 'post surgery', 'post-surgery', 'after surgery', 'rehabilitation', 'rehab', 'physical therapy', 'health condition', 'medical condition', 'medical history', 'health history', 'documented condition', 'injury history', 'health risk', 'risk factor'],
      secondary: ['arthritis', 'diabetes', 'thyroid', 'kidney disease', 'heart disease', 'heart murmur', 'hip dysplasia', 'allergies', 'asthma', 'epilepsy', 'dental disease', 'eye problem', 'ear problem', 'skin condition'],
      negative: ['train', 'teach', 'how to train', 'training tips'],
    },
    general_care: {
      primary: ['care', 'tip', 'advice', 'how do', 'how to', 'what should', 'guide', 'general', 'basics', 'getting started'],
      secondary: ['recommend', 'suggest', 'best practice', 'checklist'],
      negative: [],
    },
    health_signs: {
      primary: ['health signs', 'warning signs', 'bad health', 'signs of illness', 'signs of', 'what to watch for', 'what to look for', 'early signs', 'symptoms of', 'illness signs'],
      secondary: ['subtle signs', 'warning signs', 'red flags', 'when to worry'],
      negative: ['train', 'teach', 'how to train'],
    },
    feeding_facts: {
      primary: ['feeding facts', 'nutrition facts', 'feeding guide', 'feeding information', 'diet facts', 'food facts', 'foods to avoid', 'what not to feed'],
      secondary: ['feeding basics', 'nutrition basics', 'diet basics'],
      negative: ['train', 'teach'],
    },
    enrichment: {
      primary: ['enrichment', 'mental stimulation', 'stimulation', 'boredom', 'bored', 'entertainment', 'mental health'],
      secondary: ['activities', 'toys', 'games', 'play ideas', 'keep busy'],
      negative: ['sick', 'injured', 'hurt', 'pain'],
    },
    care_guide: {
      primary: ['care guide', 'proper care', 'how to care', 'care for', 'taking care', 'daily care', 'care routine'],
      secondary: ['care basics', 'husbandry', 'keeping'],
      negative: ['train', 'teach'],
    },
  }

  // Intent priority for tie-breaking (higher = checked first when scores are equal)
  const INTENT_PRIORITY: Record<string, number> = {
    emergency: 100,
    not_eating: 95,
    symptoms: 90,
    health_conditions: 88,
    health_signs: 87,
    medication: 85,
    vet: 80,
    today_summary: 75,
    activity_history: 70,
    capabilities: 65,
    feeding: 60,
    feeding_facts: 59,
    exercise: 55,
    play: 50,
    enrichment: 49,
    training: 45,
    treats: 40,
    grooming: 35,
    habitat: 30,
    care_guide: 28,
    water: 25,
    weight: 20,
    age: 15,
    breed: 10,
    general_care: 5,
  }

  function classifyIntent(question: string): string {
    const q = question.toLowerCase()
    const scores: Record<string, number> = {}

    // ── Health trigger override: if any health trigger phrase matches, force health intent ──
    let healthTriggered = false
    for (const trigger of HEALTH_TRIGGERS) {
      if (q.includes(trigger)) {
        healthTriggered = true
        break
      }
    }

    // ── Feeding phrase check: only count feeding if a feeding-specific phrase matches ──
    let feedingPhraseMatch = false
    for (const phrase of FEEDING_PHRASES) {
      if (q.includes(phrase)) { feedingPhraseMatch = true; break }
    }

    // ── Training phrase check: only count training if a training-specific phrase matches ──
    let trainingPhraseMatch = false
    for (const phrase of TRAINING_PHRASES) {
      if (q.includes(phrase)) { trainingPhraseMatch = true; break }
    }

    for (const [intent, kw] of Object.entries(INTENT_KEYWORDS)) {
      let score = 0

      // If health is triggered, suppress feeding/training/exercise/play scores
      if (healthTriggered && ['feeding', 'training', 'exercise', 'play', 'treats'].includes(intent)) {
        scores[intent] = 0
        continue
      }

      // Only count feeding primary keywords if a feeding phrase matched
      if (intent === 'feeding' && !feedingPhraseMatch) {
        // Still count secondary, but with reduced weight
        for (const s of kw.secondary) { if (q.includes(s)) score += 1 }
        scores[intent] = score
        continue
      }

      // Only count training primary keywords if a training phrase matched
      if (intent === 'training' && !trainingPhraseMatch) {
        for (const s of kw.secondary) { if (q.includes(s)) score += 1 }
        scores[intent] = score
        continue
      }

      for (const p of kw.primary) {
        if (p.includes('.*')) {
          // Regex match for patterns like 'when.*last'
          if (new RegExp(p).test(q)) score += 3
        } else if (q.includes(p)) {
          score += 3
        }
      }
      for (const s of kw.secondary) {
        if (q.includes(s)) score += 1
      }
      for (const n of kw.negative) {
        if (q.includes(n)) score -= 2
      }
      scores[intent] = score
    }

    // If health was triggered, boost symptoms/health_conditions/vet
    if (healthTriggered) {
      scores['symptoms'] = Math.max(scores['symptoms'] ?? 0, 5)
      scores['health_conditions'] = Math.max(scores['health_conditions'] ?? 0, 4)
      scores['vet'] = Math.max(scores['vet'] ?? 0, 3)
    }

    // Find highest score, tie-break by priority
    let bestIntent = 'general_care'
    let bestScore = 0
    for (const [intent, score] of Object.entries(scores)) {
      if (score > bestScore || (score === bestScore && (INTENT_PRIORITY[intent] ?? 0) > (INTENT_PRIORITY[bestIntent] ?? 0))) {
        bestScore = score
        bestIntent = intent
      }
    }

    // Check for navigation intent separately (requires a nav verb + topic)
    const navVerbs = ['go to', 'take me to', 'show me', 'navigate', 'open', 'where is', 'find', 'bring me to']
    const hasNavVerb = navVerbs.some(v => q.includes(v))
    if (hasNavVerb && bestScore < 6) return 'navigation'

    return bestScore > 0 ? bestIntent : 'general_care'
  }

  // ── Context-aware response engine (scored intent classifier) ──
  const getResponse = useCallback((question: string): { text: string; navTarget?: NavTarget } => {
    const q = question.toLowerCase()
    const pet = selectedPet
    const petName = pet?.name || 'your pet'
    const petSpecies = pet?.species || 'dog'
    const petBreed = pet?.breed || ''

    // Check if user is asking about a specific pet by name
    if (petList.length > 1) {
      const mentionedPet = petList.find(p => q.includes(p.name.toLowerCase()))
      if (mentionedPet && mentionedPet.id !== selectedPetId) {
        setSelectedPetId(mentionedPet.id)
        return { text: `Switched to ${mentionedPet.name}! ${mentionedPet.species === 'dog' ? '🐶' : mentionedPet.species === 'cat' ? '🐱' : '🐾'} Now ask me anything about ${mentionedPet.name}.` }
      }
    }

    const intent = classifyIntent(question)

    // ── Navigation ──
    if (intent === 'navigation') {
      if (q.includes('food') || q.includes('feed') || q.includes('diet')) return { text: `Taking you to food ratings and feeding guides for ${petSpecies}.`, navTarget: 'explore-food' }
      if (q.includes('toy') || q.includes('product')) return { text: 'Here are the best toys and products for your pet!', navTarget: 'explore-toys' }
      if (q.includes('treat')) return { text: `Let me show you the best treats for ${petSpecies}.`, navTarget: 'explore-treats' }
      if (q.includes('vet') || q.includes('doctor') || q.includes('hospital')) return { text: 'Finding nearby vets and emergency hospitals for you.', navTarget: 'explore-vets' }
      if (q.includes('symptom') || q.includes('sick') || q.includes('ill')) return { text: 'Opening the symptom checker so you can check what\'s wrong.', navTarget: 'explore-symptoms' }
      if (q.includes('train') || q.includes('teach') || q.includes('behavior')) return { text: 'Let\'s look at training guides and recommended skills!', navTarget: 'explore-training' }
      if (q.includes('health') || q.includes('medication') || q.includes('medicine')) return { text: 'Here are health guides and vet information.', navTarget: 'explore-health' }
      if (q.includes('home')) return { text: 'Taking you back home!', navTarget: 'home' }
      if (q.includes('add') && q.includes('pet')) return { text: 'Let\'s add a new pet to your family!', navTarget: 'add-pet' }
      if (q.includes('explore') || q.includes('guide')) return { text: 'Opening the Explore tab with all our care guides.', navTarget: 'explore' }
    }

    // ── Emergency / Poison ──
    if (intent === 'emergency') {
      const toxic: Record<string, string> = {
        cat: 'lilies (deadly!), onions, garlic, grapes, raisins, chocolate, xylitol, alcohol, caffeine',
        dog: 'chocolate, grapes, raisins, xylitol (gum/peanut butter), onions, garlic, macadamia nuts, alcohol, caffeine',
        bird: 'avocado (deadly!), chocolate, caffeine, alcohol, lead, Teflon fumes',
        fish: 'copper, chlorine, ammonia spikes, heavy metals in water',
        reptile: 'fireflies (lightning bugs are deadly!), avocado, citrus, rhubarb leaves',
        small_mammal: 'chocolate, caffeine, onions, garlic, apple seeds, cherry pits',
        spider: 'pesticides, flea/tick products meant for dogs/cats (deadly!)',
      }
      return { text: `⚠️ EMERGENCY: If ${petName} has eaten something toxic, call ASPCA Poison Control immediately: (888) 426-4435. Common toxins for ${petSpecies}: ${toxic[petSpecies] || 'various household items'}. Do NOT induce vomiting unless a professional instructs you to. Take me to the symptom checker for more help.`, navTarget: 'explore-symptoms' }
    }

    // ── Not eating ──
    if (intent === 'not_eating') {
      const advice: Record<string, string> = {
        cat: `If ${petName} hasn't eaten for 24+ hours, this is CRITICAL. Cats can develop hepatic lipidosis (fatty liver disease) from not eating — this can be fatal. See a vet TODAY. Try warming wet food, offering different flavors, or hand-feeding.`,
        dog: `If ${petName} hasn't eaten for 24+ hours, see a vet within 24 hours. Try warming the food, adding a little low-sodium broth, or offering plain boiled chicken. If also vomiting or lethargic, see a vet immediately.`,
        bird: `Birds metabolize fast — if ${petName} hasn't eaten for 12+ hours, see an avian vet IMMEDIATELY. Try offering favorite foods, warm food, or hand-feeding formula.`,
        reptile: `Reptiles can go longer without food, but if ${petName} hasn't eaten for 2+ weeks (or 1 week for insectivores), see an exotic vet. Check temperature and UVB — wrong temps cause appetite loss.`,
        small_mammal: `CRITICAL: If ${petName} (rabbit/guinea pig) hasn't eaten for 12+ hours, this is GI stasis — a life-threatening emergency. See an exotic vet IMMEDIATELY. Syringe-feed Critical Care if available.`,
        fish: `Fish not eating usually indicates water quality issues. Test ammonia, nitrite, nitrate. Do a 25% water change. If still not eating after 2-3 days, check for disease symptoms.`,
      }
      return { text: advice[petSpecies] || 'Not eating for 24+ hours is concerning. See a vet if it persists.' }
    }

    // ── Symptoms / illness ──
    if (intent === 'symptoms') {
      const symptoms = symptomChecker(petSpecies)
      if (symptoms.length > 0) {
        const critical = symptoms.filter(s => s.severity === 'critical')
        const serious = symptoms.filter(s => s.severity === 'serious')
        let text = `Here are key symptoms to watch for in ${petSpecies}:\n\n`
        if (critical.length > 0) text += `🚨 EMERGENCY (see vet immediately):\n${critical.map(s => `• ${s.symptom} — ${s.action}`).join('\n')}\n\n`
        if (serious.length > 0) text += `⚠️ SERIOUS (see vet within 24h):\n${serious.map(s => `• ${s.symptom} — ${s.action}`).join('\n')}\n\n`
        text += `I can take you to the full symptom checker for more details.`
        return { text, navTarget: 'explore-symptoms' }
      }
    }

    // ── Feeding ──
    if (intent === 'feeding') {
      // Factor in health conditions with dietary impact
      const dietaryConditions = (healthConditions ?? []).filter(c => (c.status === 'active' || c.status === 'recovering') && c.dietary_impact)
      if (careInfo?.food_amount) {
        let text = `For ${petName} (${petSpecies}):\n\n🍽️ ${careInfo.food_amount}\n\n⏰ ${careInfo.feed_freq || 'Feed 2x daily'}`
        if (pet?.last_fed_at) {
          const ago = timeAgo(pet.last_fed_at)
          text += `\n\n📊 Last fed: ${ago} ago`
          if (isOverdue(pet.last_fed_at, careInfo.feed_interval_hours ?? 12)) {
            text += `\n⚠️ ${petName} might be hungry — it's been a while!`
          }
        }
        if (dietaryConditions.length > 0) {
          text += `\n\n🩺 Dietary restrictions from health conditions:`
          dietaryConditions.forEach(c => { text += `\n• ${c.condition_name}: ${c.dietary_impact}` })
        }
        if (foodRatings && foodRatings.length > 0) {
          const topRated = [...foodRatings].sort((a, b) => b.rating - a.rating).slice(0, 3)
          text += `\n\n⭐ Top-rated foods:\n${topRated.map(f => `• ${f.brand} ${f.product} — ${f.rating}/100 (${f.price || ''})`).join('\n')}`
        }
        return { text, navTarget: 'explore-food' }
      }
      return { text: `For ${petSpecies}: feed species-appropriate food 2x daily. I can take you to detailed food ratings and feeding guides.`, navTarget: 'explore-food' }
    }

    // ── Walking / exercise ──
    if (intent === 'exercise') {
      // Factor in health conditions
      const activeConditions = (healthConditions ?? []).filter(c => c.status === 'active' || c.status === 'recovering')
      const restrictions = activeConditions.filter(c => c.activity_restriction)
      if (restrictions.length > 0) {
        let text = `⚠️ Exercise for ${petName} — health conditions apply:\n\n`
        restrictions.forEach(r => { text += `🩺 ${r.condition_name}: ${r.activity_restriction}\n` })
        text += `\n${careInfo?.walk_freq || 'Adjust exercise accordingly.'}`
        if (restrictions.some(r => r.condition_name.toLowerCase().includes('arthritis') || r.condition_name.toLowerCase().includes('joint'))) {
          text += `\n\n💡 For joint conditions: prefer swimming or short gentle walks on soft surfaces. Avoid jumping and high-impact activities.`
        }
        if (restrictions.some(r => r.condition_name.toLowerCase().includes('heart') || r.condition_name.toLowerCase().includes('cardiac'))) {
          text += `\n\n💡 For heart conditions: keep exercise light and consistent. Avoid strenuous activity. Watch for excessive panting or fatigue.`
        }
        if (restrictions.some(r => r.condition_name.toLowerCase().includes('surgery') || r.condition_name.toLowerCase().includes('recovery'))) {
          text += `\n\n💡 During recovery: follow your vet's restrictions exactly. Gradually increase activity as healing progresses.`
        }
        return { text }
      }
      if (careInfo?.walk_freq) {
        let text = `For ${petName}:\n\n🚶 ${careInfo.walk_freq}\n\n${careInfo.general_advice || ''}`
        if (pet?.last_walked_at) {
          text += `\n\n📊 Last walked: ${timeAgo(pet.last_walked_at)} ago`
        }
        return { text }
      }
      const playRecs = getPlayRecommendations(petSpecies)
      if (playRecs.length > 0) {
        return { text: `Exercise for ${petSpecies}:\n${playRecs.map(p => `• ${p.activity}: ${p.description} (${p.duration})`).join('\n')}` }
      }
      return { text: `Exercise needs vary by species. For ${petSpecies}, research specific requirements. Regular activity prevents obesity and behavioral issues.` }
    }

    // ── Play ──
    if (intent === 'play') {
      const playRecs = getPlayRecommendations(petSpecies)
      if (playRecs.length > 0) {
        let text = `Play ideas for ${petName}:\n\n${playRecs.map(p => `🎾 ${p.activity}\n${p.description}\nDuration: ${p.duration} | Benefits: ${p.benefits}`).join('\n\n')}`
        if (recommendations && recommendations.length > 0) {
          const toyRecs = recommendations.filter(r => r.category === 'toy')
          if (toyRecs.length > 0) text += `\n\n⭐ Recommended toys:\n${toyRecs.map(r => `• ${r.title} — ${r.content}`).join('\n')}`
        }
        return { text, navTarget: 'explore-toys' }
      }
    }

    // ── Training ──
    if (intent === 'training') {
      const skills = getRecommendedSkills(petSpecies)
      if (skills.length > 0) {
        let text = `Training ${petName} (${petSpecies}):\n\n${skills.map(s => `🎓 ${s.skill}: ${s.description}`).join('\n')}`
        text += `\n\n💡 Keep sessions short (5-10 min), use positive reinforcement, and always end on a success!`
        return { text, navTarget: 'explore-training' }
      }
      return { text: `Training works best with patience, consistency, and positive reinforcement. Short daily sessions (5-10 min) are more effective than long ones.`, navTarget: 'explore-training' }
    }

    // ── Treats ──
    if (intent === 'treats') {
      if (treats && treats.length > 0) {
        const topTreats = [...treats].sort((a, b) => b.rating - a.rating).slice(0, 4)
        let text = `Best treats for ${petName} (${petSpecies}):\n\n${topTreats.map(t => `🦴 ${t.treat} (${t.brand || 'Various'}) — ${t.rating}/100\n${t.description}\n⚠️ ${t.caution || 'Use in moderation'}`).join('\n\n')}`
        return { text, navTarget: 'explore-treats' }
      }
    }

    // ── Grooming ──
    if (intent === 'grooming') {
      const advice: Record<string, string> = {
        dog: `Grooming ${petName}:\n• Brush 2-3x weekly (daily for long coats)\n• Bathe every 4-8 weeks\n• Trim nails every 2-4 weeks (if you hear clicking, they're too long)\n• Brush teeth 3x weekly\n• Check ears weekly for odor or redness`,
        cat: `Grooming ${petName}:\n• Brush 2-3x weekly (daily for long-haired cats)\n• Most cats self-groom — bathe only if necessary\n• Trim nails every 2-3 weeks\n• Check ears weekly`,
        bird: `Grooming ${petName}:\n• Mist daily (most species love it)\n• Provide shallow bath dish\n• Trim nails if overgrown (avian vet recommended)\n• Never trim blood feathers`,
        reptile: `Grooming ${petName}:\n• Provide proper humidity for shedding\n• Soak in warm water if shed is stuck\n• Never pull shed off — let it come naturally`,
        small_mammal: `Grooming ${petName}:\n• Brush long-haired breeds daily\n• Trim nails every 4-6 weeks\n• Never bathe rabbits (stressful — use damp cloth if needed)\n• Chinchillas need dust baths, NOT water`,
      }
      return { text: advice[petSpecies] || 'Regular grooming prevents health issues. Check ears, trim nails, and maintain coat/hygiene for your species.' }
    }

    // ── Vet / vaccinations ──
    if (intent === 'vet') {
      const advice: Record<string, string> = {
        dog: `Vet care for ${petName}:\n• Puppies: vaccines at 6-8, 12, and 16 weeks\n• Adults: annual checkups + bloodwork from age 5-7\n• Seniors (7+): semi-annual visits\n• Heartworm prevention year-round\n• Dental cleaning as recommended`,
        cat: `Vet care for ${petName}:\n• Kittens: vaccines at 6-8, 12, and 16 weeks\n• Adults: annual checkups\n• Seniors (11+): semi-annual visits + bloodwork\n• Keep FVRCP and Rabies current\n• Annual dental check`,
        bird: `Vet care for ${petName}:\n• Annual avian vet check (not all vets treat birds!)\n• Find an avian vet BEFORE you need one\n• Watch for subtle signs — birds hide illness`,
        reptile: `Vet care for ${petName}:\n• Annual exotic vet check with fecal exam\n• Find a reptile vet BEFORE emergencies\n• Bring fresh fecal sample to check for parasites`,
        small_mammal: `Vet care for ${petName}:\n• Annual exotic vet exam\n• Rabbits: spay/neuter essential (80%+ uterine cancer in unspayed females)\n• Guinea pigs: check teeth regularly\n• Find an exotic vet — not all vets treat small mammals`,
      }
      return { text: `${advice[petSpecies] || 'Schedule regular vet checkups. Find a species-appropriate vet before emergencies.'}\n\nI can help you find a vet nearby.`, navTarget: 'explore-vets' }
    }

    // ── Litter / cage / habitat ──
    if (intent === 'habitat') {
      if (careInfo) {
        let text = `Habitat care for ${petName} (${petSpecies}):\n\n`
        if (careInfo.litter_info) text += `🧹 Litter: ${careInfo.litter_info}\n`
        if (careInfo.cage_clean_freq) text += `🏠 Cage: ${careInfo.cage_clean_freq}\n`
        if (careInfo.general_advice) text += `\n💡 ${careInfo.general_advice}`
        return { text }
      }
    }

    // ── Water ──
    if (intent === 'water') {
      const advice: Record<string, string> = {
        cat: `Water for ${petName}:\n• Fresh water daily — cats prefer running water (try a fountain!)\n• Wet food helps with hydration\n• Watch for increased thirst (sign of kidney disease or diabetes)`,
        dog: `Water for ${petName}:\n• Fresh water always available\n• ~30-60ml per kg body weight daily\n• Watch for excessive drinking (sign of diabetes/kidney issues)`,
        bird: `Water for ${petName}:\n• Change water 2x daily — birds foul water quickly\n• Scrub bowl daily\n• Never use water with vitamins (bacteria grows fast)`,
        fish: `Water for ${petName}:\n• Test weekly: ammonia 0, nitrite 0, nitrate <20ppm\n• 25-30% water change weekly with dechlorinator\n• Maintain proper temperature for species`,
        reptile: `Water for ${petName}:\n• Fresh water dish daily\n• Mist for humidity-dependent species\n• Some species need soaking dish for hydration`,
        small_mammal: `Water for ${petName}:\n• Fresh water daily via bottle or bowl\n• Clean bottle nozzle weekly\n• Guinea pigs need extra water from veggies`,
      }
      return { text: advice[petSpecies] || 'Always provide fresh, clean water daily.' }
    }

    // ── Age-specific advice ──
    if (intent === 'age') {
      const ageAdvice = getAgeAdjustedAdvice(petSpecies, pet?.age ?? undefined)
      if (ageAdvice.length > 0) {
        return { text: `Age-specific advice for ${petName}:\n\n${ageAdvice.map(a => `📅 ${a.ageGroup}: ${a.advice}`).join('\n')}` }
      }
    }

    // ── Breed-specific ──
    if (intent === 'breed' && petBreed) {
      const notes = getBreedNotes(petSpecies, petBreed)
      if (notes) return { text: `${petBreed} (${petSpecies}):\n\n${notes}` }
    }

    // ── Weight ──
    if (intent === 'weight') {
      if (weightHistory && weightHistory.length >= 2) {
        const latest = weightHistory[0]
        const oldest = weightHistory[weightHistory.length - 1]
        const change = latest.weight - oldest.weight
        const pct = Math.abs(change / oldest.weight * 100)
        let text = `${petName}'s weight: ${latest.weight}kg (latest)`
        if (Math.abs(change) > 0.1) {
          text += `\n📊 Trend: ${change > 0 ? '↑' : '↓'} ${Math.abs(change).toFixed(1)}kg over ${weightHistory.length} entries (${pct.toFixed(1)}%)`
          if (pct > 10) text += `\n⚠️ Significant change — mention to your vet.`
        } else {
          text += `\n📊 Weight is stable.`
        }
        return { text }
      }
      if (pet?.weight) {
        return { text: `${petName}'s recorded weight: ${pet.weight}kg. Track weight regularly in the profile to see trends over time.` }
      }
      return { text: 'Track your pet\'s weight regularly in their profile. Sudden weight loss or gain can indicate health issues — see a vet if changes are rapid.' }
    }

    // ── Health conditions / injuries / chronic issues ──
    if (intent === 'health_conditions') {
      if (!pet) return { text: 'Add a pet first so I can track their health conditions!' }
      const conditions = healthConditions ?? []
      if (conditions.length === 0) {
        return { text: `${petName} has no documented health conditions.\n\nYou can document in the Health tab:\n• Chronic conditions (arthritis, diabetes, thyroid issues, etc.)\n• Past injuries and recovery status\n• Health risk factors (breed-specific, age-related)\n• Allergies and sensitivities\n• Post-surgery recovery notes\n\nOnce documented, I'll factor these into all my care recommendations.` }
      }
      let text = `${petName}'s documented health conditions:\n\n`
      conditions.forEach(c => {
        text += `🩺 ${c.condition_name} (${c.condition_type.replace('_', ' ')})\n`
        text += `   Status: ${c.status} | Severity: ${c.severity}\n`
        if (c.activity_restriction) text += `   ⚠️ Activity: ${c.activity_restriction}\n`
        if (c.dietary_impact) text += `   🍽️ Diet: ${c.dietary_impact}\n`
        if (c.notes) text += `   📝 ${c.notes}\n`
        text += '\n'
      })
      text += `I factor these conditions into all my care advice for ${petName}.`
      return { text }
    }

    // ── Medications ──
    if (intent === 'medication') {
      if (meds && meds.length > 0) {
        const active = meds.filter(m => m.active)
        let text = `${petName}'s medications:\n\n`
        active.forEach(m => text += `💊 ${m.name} — ${m.dosage}, ${m.frequency}\n`)
        if (active.length === 0) text += 'No active medications.'
        text += `\n\nAlways give medications as prescribed. If you miss a dose, don't double up — give it when you remember or wait for the next scheduled dose.`
        return { text }
      }
      return { text: `${petName} has no medications recorded. You can add medications in the pet profile.` }
    }

    // ── Activity history ──
    if (intent === 'activity_history') {
      if (!pet) return { text: 'Add a pet first and I can track their activities!' }
      const parts: string[] = []
      if (pet.last_fed_at) parts.push(`🍽️ Last fed: ${timeAgo(pet.last_fed_at)} ago`)
      else parts.push('🍽️ Never logged a feeding')
      if (pet.last_walked_at) parts.push(`🚶 Last walked: ${timeAgo(pet.last_walked_at)} ago`)
      if (pet.last_played_at) parts.push(`🎾 Last played: ${timeAgo(pet.last_played_at)} ago`)
      return { text: `Activity history for ${petName}:\n\n${parts.join('\n')}` }
    }

    // ── Today's summary ──
    if (intent === 'today_summary') {
      if (!pet) return { text: 'Add a pet first!' }
      const today = new Date().toDateString()
      const todayActs = (activityLog ?? []).filter(a => new Date(a.timestamp).toDateString() === today)
      const parts: string[] = [`📊 Today's summary for ${petName}:`]
      if (todayActs.length === 0) {
        parts.push('\nNo activities logged today yet. Start by feeding or walking!')
      } else {
        parts.push(`\n✅ ${todayActs.length} activit${todayActs.length === 1 ? 'y' : 'ies'} logged:`)
        todayActs.forEach(a => parts.push(`• ${a.activity} — ${new Date(a.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`))
      }
      const insight = generateInsights()
      if (insight) parts.push(`\n${insight}`)
      return { text: parts.join('\n') }
    }

    // ── General care / tips ──
    if (intent === 'general_care') {
      return { text: getGeneralCareTips(petSpecies, petName, careInfo, recommendations) }
    }

    // ── Health warning signs ──
    if (intent === 'health_signs') {
      const q = question.toLowerCase()
      if (q.includes('subtle')) {
        return { text: `${getSubtleWarnings(petSpecies)}\n\nSources: ${KNOWLEDGE_BASE_SOURCES.veterinary.map(s => s.split(' - ')[0]).join(', ')}` }
      }
      const critical = getHealthWarnings(petSpecies, 'critical')
      const serious = getHealthWarnings(petSpecies, 'serious')
      return { text: `HEALTH WARNING SIGNS FOR ${petName} (${petSpecies}):\n\n🚨 CRITICAL (see vet immediately):\n${critical}\n\n⚠️ SERIOUS (see vet within 24h):\n${serious}\n\nFor subtle signs, ask "what subtle signs should I watch for in my ${petSpecies}?"\n\nSources: ${KNOWLEDGE_BASE_SOURCES.veterinary.map(s => s.split(' - ')[0]).join(', ')}` }
    }

    // ── Feeding facts ──
    if (intent === 'feeding_facts') {
      return { text: `${getFeedingFacts(petSpecies)}\n\nSources: ${KNOWLEDGE_BASE_SOURCES.nutrition.map(s => s.split(' - ')[0]).join(', ')}` }
    }

    // ── Enrichment ──
    if (intent === 'enrichment') {
      return { text: `${getEnrichmentCare(petSpecies)}\n\nSources: ${KNOWLEDGE_BASE_SOURCES.speciesSpecific.map(s => s.split(' - ')[0]).join(', ')}` }
    }

    // ── Care guide ──
    if (intent === 'care_guide') {
      const enrichment = ENRICHMENT_CARE[petSpecies]
      const feeding = FEEDING_FACTS[petSpecies]
      let text = `📖 COMPLETE CARE GUIDE FOR ${petName} (${petSpecies}):\n\n`
      if (enrichment) {
        text += `📅 DAILY NEEDS:\n${enrichment.dailyNeeds.slice(0, 4).map(d => `• ${d}`).join('\n')}\n\n`
        text += `🏠 ENVIRONMENT:\n${enrichment.environment.slice(0, 3).map(e => `• ${e}`).join('\n')}\n\n`
      }
      if (feeding) {
        text += `🍽️ FEEDING:\n${feeding.basics.slice(0, 3).map(b => `• ${b}`).join('\n')}\n\n`
        text += `🚫 AVOID:\n${feeding.foodsToAvoid.slice(0, 200)}...\n\n`
      }
      text += `Ask me about specific topics: health signs, feeding facts, enrichment, grooming, training, and more!`
      return { text }
    }

    // ── What can you do ──
    if (intent === 'capabilities') {
      return {
        text: `I can help with:\n\n🍽️ Feeding & nutrition guides (with food ratings)\n🚶 Exercise & play recommendations (adjusted for health conditions)\n🎓 Training tips & skills\n🦴 Treat recommendations (with ratings)\n🩺 Symptom checking & emergency guidance\n🏥 Finding vets nearby\n🧹 Habitat & cleaning schedules\n💊 Medication tracking & interaction checking\n⚖️ Weight trends & analysis\n📅 Activity history & daily summaries\n🩺 Health condition management (injuries, chronic conditions, recovery)\n📊 Proactive insights based on your pet's data\n\nI also know about ${petName}'s profile, breed-specific care, and age-appropriate advice. ${petList.length > 1 ? 'I can switch between your pets — just mention their name!' : ''}\n\nI learn from your questions over time and prioritize the topics you ask about most.`,
      }
    }

    // ── Default ──
    return { text: getGeneralCareTips(petSpecies, petName, careInfo, recommendations) }
  }, [selectedPet, selectedPetId, petList, careInfo, foodRatings, recommendations, treats, activityLog, weightHistory, meds, healthConditions, generateInsights])

  function getGeneralCareTips(species: string, name: string, care: any, recs: any[] | undefined): string {
    const recList = recs ?? []
    let text = `Top care tips for ${name} (${species}):

`
    if (care) {
      if (care.food_amount) text += `🍽️ ${care.food_amount}
`
      if (care.feed_freq) text += `⏰ ${care.feed_freq}
`
      if (care.warning_signs) text += `⚠️ Watch for: ${care.warning_signs}
`
      if (care.general_advice) text += `💡 ${care.general_advice}
`
    }
    if (foodRatings && foodRatings.length > 0) {
      const top = [...foodRatings].sort((a, b) => b.rating - a.rating).slice(0, 2)
      text += `\n⭐ Top-rated foods: ${top.map(f => `${f.brand} ${f.product} (${f.rating}/100)`).join(', ')}\n`
    }
    if (treats && treats.length > 0) {
      const topTreat = [...treats].sort((a, b) => b.rating - a.rating)[0]
      if (topTreat) text += `🦴 Best treat: ${topTreat.treat} (${topTreat.rating}/100)\n`
    }
    if (recList.length > 0) {
      const topRecs = recList.slice(0, 3)
      text += `\n⭐ Recommended products:\n${topRecs.map(r => `• ${r.title}`).join('\n')}`
    }
    const activeConditions = (healthConditions ?? []).filter(c => c.status === 'active' || c.status === 'recovering')
    if (activeConditions.length > 0) {
      text += `\n\n🩺 Active health conditions: ${activeConditions.map(c => c.condition_name).join(', ')}\n`
      text += `I factor these into all my recommendations for ${name}.`
    }
    text += `\n\nAsk me about feeding, training, symptoms, treats, or anything else!`
    return text
  }

  // Helper functions using comprehensive knowledge base
  function getHealthWarnings(speciesKey: string, severity: 'critical' | 'serious' | 'moderate' | 'subtle'): string {
    const warningData = HEALTH_WARNING_SIGNS[speciesKey]
    if (!warningData) return `I don't have specific health warnings for ${speciesKey}. Consult a veterinarian.`
    const signs = warningData[severity]
    if (!signs || signs.length === 0) return `No ${severity} warnings documented for ${speciesKey}.`
    return signs.map(s => `⚠️ ${s.sign}\n${s.description}\n→ ${s.action}`).join('\n\n')
  }

  function getFeedingFacts(speciesKey: string): string {
    const facts = FEEDING_FACTS[speciesKey]
    if (!facts) return `Feeding information not available for ${speciesKey}.`
    let text = `📖 FEEDING FACTS FOR ${speciesKey.toUpperCase()}:\n\n`
    text += `🍽️ BASICS:\n${facts.basics.map(b => `• ${b}`).join('\n')}\n\n`
    text += `⚖️ IDEAL WEIGHT:\n${facts.idealWeight}\n\n`
    text += `🚫 FOODS TO AVOID:\n${facts.foodsToAvoid}\n\n`
    text += `⏰ FEEDING SCHEDULE:\n${facts.feedingSchedule}\n\n`
    text += `💧 HYDRATION:\n${facts.hydration}\n\n`
    text += `💡 NUTRITION TIPS:\n${facts.nutritionTips.map(t => `• ${t}`).join('\n')}`
    return text
  }

  function getEnrichmentCare(speciesKey: string): string {
    const care = ENRICHMENT_CARE[speciesKey]
    if (!care) return `Enrichment information not available for ${speciesKey}.`
    let text = `🐾 ENRICHMENT & CARE FOR ${speciesKey.toUpperCase()}:\n\n`
    text += `📅 DAILY NEEDS:\n${care.dailyNeeds.map(d => `• ${d}`).join('\n')}\n\n`
    text += `🏠 ENVIRONMENT:\n${care.environment.map(e => `• ${e}`).join('\n')}\n\n`
    text += `👥 SOCIAL NEEDS:\n${care.socialNeeds}\n\n`
    text += `✂️ GROOMING:\n${care.grooming}\n\n`
    text += `🏃 EXERCISE:\n${care.exerciseRequirements}\n\n`
    text += `🧠 MENTAL STIMULATION:\n${care.mentalStimulation.map(m => `• ${m}`).join('\n')}\n\n`
    text += `🌡️ SEASONAL:\n${care.seasonalConsiderations.map(s => `• ${s}`).join('\n')}`
    return text
  }

  function getSubtleWarnings(speciesKey: string): string {
    const warnings = SUBTLE_WARNING_SIGNS[speciesKey]
    if (!warnings) return `Subtle warning information not available for ${speciesKey}.`
    return `🔍 SUBTLE SIGNS TO WATCH FOR IN ${speciesKey.toUpperCase()}:\n\n${warnings.map(w => `• ${w}`).join('\n')}\n\nThese subtle changes often appear before obvious illness. If you notice several of these, consult your vet.`
  }

  // ── Generate contextual follow-up suggestions based on intent ──
  function getFollowUps(intent: string, petSpecies: string): string[] {
    const followUpMap: Record<string, string[]> = {
      feeding: [`What foods are toxic for ${petSpecies}?`, 'How much water should they drink?', `What are the best rated foods for ${petSpecies}?`],
      exercise: ['How much play time do they need?', 'What toys do you recommend?', 'How do I know if they are getting enough exercise?'],
      training: ['How long should training sessions be?', 'What treats work best for training?', 'How do I stop bad behavior?'],
      symptoms: ['Is this an emergency?', 'When should I see a vet?', `What are subtle warning signs for ${petSpecies}?`],
      health_signs: [`What are subtle signs in ${petSpecies}?`, 'When should I call the vet?', 'What is the daily care routine?'],
      health_conditions: ['What activity restrictions apply?', 'How does this affect their diet?', 'What medications are they on?'],
      medication: ['Are there any drug interactions?', 'What if I miss a dose?', 'How do I give pills to my pet?'],
      vet: ['How often should they get checkups?', 'What vaccines do they need?', 'Find a vet near me'],
      treats: [`What are the best treats for ${petSpecies}?`, 'How many treats are too many?', 'What treats should I avoid?'],
      grooming: ['How often should I brush them?', 'How do I trim their nails?', 'How often should they be bathed?'],
      weight: ['What is a healthy weight range?', 'How do I help them lose weight?', 'How often should I weigh them?'],
      water: ['How do I encourage more drinking?', 'What are signs of dehydration?', 'How often should I change the water?'],
      habitat: ['How often should I clean the cage?', 'What temperature should it be?', 'What bedding is best?'],
      enrichment: ['What toys do you recommend?', 'How do I prevent boredom?', 'What games can we play?'],
      care_guide: ['Tell me about feeding', 'What health signs should I watch for?', 'How much exercise do they need?'],
      general_care: [`What should I feed my ${petSpecies}?`, 'What are signs they are sick?', 'How do I train them?'],
      capabilities: ['How is my pet doing today?', 'What should I feed them?', 'What are signs they are sick?'],
      today_summary: ['What should I do next?', 'When is their next feeding due?', 'Any health concerns?'],
      activity_history: ['What should I do next?', 'How is their weight trending?', 'Any health concerns?'],
      age: ['What diet changes are needed?', 'How much exercise is appropriate?', 'What health screenings are needed?'],
      breed: ['What health issues are common?', 'How much exercise do they need?', 'What is their temperament like?'],
      play: ['What toys do you recommend?', 'How else can I enrich them?', 'How long should we play?'],
      not_eating: ['Is this an emergency?', 'What can I try to get them to eat?', 'When should I see a vet?'],
      emergency: ['What are toxic foods for my pet?', 'How do I poison-proof my home?', 'Find an emergency vet'],
      feeding_facts: ['What foods should I avoid?', 'What is the ideal weight?', 'How often should I feed?'],
    }
    return followUpMap[intent]?.slice(0, 3) ?? [`What should I feed my ${petSpecies}?`, 'What are signs they are sick?', 'How do I train them?']
  }

  const handleSend = () => {
    if (!input.trim() || loading) return
    const userMsg = input.trim()
    setInput('')
    stopListening()
    trackQuestion(userMsg)
    setMessages(prev => [...prev, { role: 'user', text: userMsg }])
    setLoading(true)
    setTimeout(() => {
      const intent = classifyIntent(userMsg)
      const result = getResponse(userMsg)
      const followUps = getFollowUps(intent, species)
      setMessages(prev => [...prev, { role: 'sparky', text: result.text, navTarget: result.navTarget, followUps }])
      setLoading(false)
      setTimeout(scrollToBottom, 100)
    }, 400)
  }

  const handleQuickQuestion = (q: string) => {
    setInput('')
    stopListening()
    trackQuestion(q)
    setMessages(prev => [...prev, { role: 'user', text: q }])
    setLoading(true)
    setTimeout(() => {
      const intent = classifyIntent(q)
      const result = getResponse(q)
      const followUps = getFollowUps(intent, species)
      setMessages(prev => [...prev, { role: 'sparky', text: result.text, navTarget: result.navTarget, followUps }])
      setLoading(false)
      setTimeout(scrollToBottom, 100)
    }, 400)
  }

  // ── Voice input via Web Speech API ──
  const startListening = useCallback(() => {
    if (typeof window === 'undefined') return
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
    if (!SpeechRecognition) return
    const recognition = new SpeechRecognition()
    recognition.lang = 'en-US'
    recognition.interimResults = false
    recognition.maxAlternatives = 1
    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript
      setInput(transcript)
      setIsListening(false)
    }
    recognition.onerror = () => { setIsListening(false) }
    recognition.onend = () => { setIsListening(false) }
    recognitionRef.current = recognition
    recognition.start()
    setIsListening(true)
    haptic('light')
  }, [])

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      try { recognitionRef.current.stop() } catch {}
      recognitionRef.current = null
    }
    setIsListening(false)
  }, [])

  const handleNavClick = (target: NavTarget) => {
    navigate(target)
    setTimeout(scrollToBottom, 100)
  }

  // Generate smart quick questions based on learning + context
  const getSmartQuickQuestions = (): string[] => {
    const topCats = getTopCategories()
    const baseQuestions: Record<string, string[]> = {
      dog: [
        'How is my dog doing today?',
        'What are signs my dog is sick?',
        'How much should I feed my dog?',
        'How do I train my dog to stop barking?',
      ],
      cat: [
        'How is my cat doing today?',
        'What are signs my cat is in pain?',
        'What should I feed my cat?',
        'How often should I clean the litter box?',
      ],
      bird: [
        'How is my bird doing today?',
        'What are signs my bird is sick?',
        'What should I feed my bird?',
        'How do I bond with my bird?',
      ],
      fish: [
        'How is my fish doing today?',
        'What are signs of illness in fish?',
        'What should I feed my fish?',
        'How often should I change the water?',
      ],
      reptile: [
        'How is my reptile doing today?',
        'What are signs my reptile is sick?',
        'What temperature should the enclosure be?',
        'What should I feed my reptile?',
      ],
      small_mammal: [
        'How is my pet doing today?',
        'What are signs of illness in small mammals?',
        'What should I feed my rabbit/guinea pig?',
        'How do I handle my small mammal?',
      ],
      spider: [
        'How is my spider doing today?',
        'What humidity does my spider need?',
        'What should I feed my spider?',
        'How do I care for my spider during molting?',
      ],
    }
    const learned: Record<string, string> = {
      feeding: 'What should I feed and how much?',
      exercise: 'How much exercise does my pet need?',
      training: 'How do I train my pet?',
      health: 'What are signs my pet is sick or in pain?',
      vet: 'When should I take my pet to the vet?',
      treats: 'What are the best treats for my pet?',
      grooming: 'How do I groom my pet?',
      weight: 'Is my pet at a healthy weight?',
      medication: 'What medications is my pet on?',
      emergency: 'What do I do in a pet emergency?',
    }
    const base = baseQuestions[species] || baseQuestions.dog
    const smart = topCats.map(c => learned[c]).filter(Boolean)
    const merged = [...new Set([...smart, ...base])].slice(0, 4)
    return merged
  }

  const bg = darkMode ? 'bg-gray-900' : 'bg-white'
  const muted = darkMode ? 'text-gray-400' : 'text-gray-500'
  const bubbleUser = 'bg-blue-500 text-white rounded-br-sm'
  const bubbleSparky = darkMode ? 'bg-gray-800 text-gray-200 rounded-bl-sm' : 'bg-gray-100 text-gray-800 rounded-bl-sm'
  const navBtn = darkMode ? 'bg-gray-800 text-gray-300 border-gray-700 hover:bg-gray-700' : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-100'

  return (
    <div className={`rounded-2xl shadow-sm ${bg} overflow-hidden`}>
      {/* Header */}
      <div className="px-5 pt-4 pb-3">
        <div className="flex items-center gap-3 mb-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 text-2xl shadow-sm transition-transform hover:scale-105">🐶</div>
          <div className="flex-1">
            <h3 className="text-lg font-bold">Sparky</h3>
            <p className={`text-xs ${muted}`}>Your AI pet care assistant</p>
          </div>
          <button onClick={() => setShowNav(!showNav)} className={`rounded-lg px-2.5 py-1.5 text-[10px] font-bold transition-all ${navBtn}`}>
            🧭 Navigate
          </button>
        </div>

        {/* Multi-pet selector */}
        {petList.length > 1 && (
          <div className="-mx-1 mb-2 flex gap-1.5 overflow-x-auto pb-1" style={{ scrollbarWidth: 'none' }}>
            {petList.map(p => (
              <button key={p.id} onClick={() => { haptic('light'); setSelectedPetId(p.id) }}
                className={`flex-none rounded-full px-3 py-1.5 text-[11px] font-bold transition-all ${selectedPet?.id === p.id ? 'bg-amber-500 text-white' : darkMode ? 'bg-gray-800 text-gray-400 hover:bg-gray-700' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>
                {p.species === 'dog' ? '🐶' : p.species === 'cat' ? '🐱' : p.species === 'bird' ? '🐦' : '🐾'} {p.name}
              </button>
            ))}
          </div>
        )}

        {selectedPet && (
          <div className={`rounded-xl p-2.5 text-xs ${darkMode ? 'bg-gray-800/50' : 'bg-blue-50'}`}>
            <p className="font-medium">🐾 Asking about <strong>{selectedPet.name}</strong> ({selectedPet.breed || selectedPet.species})</p>
            <p className={`text-[10px] ${muted} mt-0.5`}>Sparky uses activity history, weight trends, medications, and care guides</p>
          </div>
        )}
      </div>

      {/* Navigation Panel */}
      {showNav && (
        <div className="px-5 pb-3">
          <div className="grid grid-cols-2 gap-1.5">
            {NAV_ACTIONS.map(action => (
              <button key={action.target} onClick={() => handleNavClick(action.target)}
                className={`flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-[10px] font-medium transition-all hover:scale-105 ${navBtn}`}>
                <span className="text-sm">{action.icon}</span>
                {action.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Chat Area */}
      <div ref={chatContainerRef} className="px-5 max-h-[45vh] overflow-y-auto space-y-3 mb-3 scroll-smooth" style={{ WebkitOverflowScrolling: 'touch' }}>
        {messages.map((msg, i) => (
          <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'} animate-fadeIn`}>
            <div className={`max-w-[85%] rounded-xl px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-line ${msg.role === 'user' ? bubbleUser : bubbleSparky}`}>
              {msg.role === 'sparky' && <span className="font-semibold mr-1">🐶</span>}
              {msg.text}
              {msg.navTarget && (
                <button onClick={() => handleNavClick(msg.navTarget as NavTarget)}
                  className="mt-2 block w-full rounded-lg bg-blue-500/20 px-2.5 py-1.5 text-[10px] font-bold text-blue-500 hover:bg-blue-500/30 transition-colors">
                  Tap to go there →
                </button>
              )}
              {msg.followUps && msg.followUps.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1">
                  {msg.followUps.map((fq) => (
                    <button key={fq} onClick={() => handleQuickQuestion(fq)}
                      className={`rounded-lg px-2 py-1 text-[9px] font-medium transition-all hover:scale-105 ${darkMode ? 'bg-amber-900/30 text-amber-300 hover:bg-amber-900/50' : 'bg-amber-50 text-amber-600 hover:bg-amber-100'}`}>
                      {fq}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex justify-start animate-fadeIn">
            <div className={`max-w-[85%] rounded-xl px-3.5 py-2.5 text-xs ${bubbleSparky}`}>
              <span className="font-semibold mr-1">🐶</span>Thinking<span className="animate-pulse">...</span>
            </div>
          </div>
        )}
        <div ref={chatEnd} />
      </div>

      {/* Smart Quick Questions */}
      <div className="px-5 mb-3">
        <p className={`text-[10px] font-semibold uppercase tracking-wider mb-1.5 ${muted}`}>Quick questions</p>
        <div className="flex flex-wrap gap-1.5">
          {getSmartQuickQuestions().map((q) => (
            <button key={q} onClick={() => handleQuickQuestion(q)}
              className={`rounded-lg px-2.5 py-1.5 text-[10px] font-medium transition-all hover:scale-105 ${navBtn}`}>
              {q}
            </button>
          ))}
        </div>
      </div>

      {/* Input */}
      <div className="px-5 pb-4" style={{ paddingBottom: 'calc(1rem + env(safe-area-inset-bottom))' }}>
        <div className="flex gap-2">
          <button onClick={isListening ? stopListening : startListening}
            className={`rounded-xl px-3 py-3 text-lg transition-all active:scale-95 ${isListening ? 'bg-red-500 text-white animate-pulse' : darkMode ? 'bg-gray-800 text-gray-300 hover:bg-gray-700' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
            title="Voice input"
          >
            {isListening ? '⏹' : '🎤'}
          </button>
          <input type="text" value={input} onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
            placeholder={isListening ? 'Listening...' : 'Ask Sparky anything...'}
            className={`flex-1 rounded-xl border px-3.5 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500 ${darkMode ? 'bg-gray-800 border-gray-700 text-gray-200 placeholder-gray-500' : 'bg-white border-gray-200 text-gray-900 placeholder-gray-400'}`}
          />
          <button onClick={handleSend} disabled={loading || !input.trim()}
            className="rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 px-5 py-3 text-sm font-bold text-white shadow-sm hover:shadow-md disabled:opacity-50 transition-all active:scale-95">
            Ask
          </button>
        </div>
        <div className={`mt-2 flex items-start gap-1.5 rounded-lg p-2 text-[9px] leading-relaxed ${darkMode ? 'bg-gray-800/50 text-gray-500' : 'bg-gray-50 text-gray-400'}`}>
          <span className="flex-none">ℹ️</span>
          <p>Sparky learns as you use him and draws from the app\'s full care database. However, he is AI and can be inaccurate. For the most reliable guidance, check the Explore tab for vetted information. Always consult a licensed veterinarian for medical decisions.</p>
        </div>
      </div>
    </div>
  )
}
