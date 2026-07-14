import { supabase } from './supabase'

const now = () => Date.now()

// ─── Types ──────────────────────────────────────────────
export interface Pet {
  id: string
  owner_id: string
  name: string
  species: string
  breed: string | null
  gender: string | null
  age: number | null
  weight: number | null
  photo_path: string | null
  last_fed_at: number | null
  last_walked_at: number | null
  last_played_at: number | null
  last_litter_change_at: number | null
  last_cage_clean_at: number | null
  last_water_change_at: number | null
  last_bedding_change_at: number | null
  last_misted_at: number | null
  microchip: string | null
  insurance_provider: string | null
  insurance_policy: string | null
  allergies: string | null
  emergency_contact: string | null
  emergency_phone: string | null
  color: string | null
  markings: string | null
  created_at: number
}

export interface ActivityLog {
  id: string
  pet_id: string
  activity: string
  timestamp: number
  duration: number | null
  distance: number | null
  amount: string | null
  food_type: string | null
  water_amount: string | null
  notes: string | null
}

export interface Reminder {
  id: string
  pet_id: string
  activity: string
  interval_hours: number
  next_due_at: number | null
  auto_calculated: boolean
  enabled: boolean
  manual_label: string | null
  last_completed_at: number | null
}

export interface CareInfo {
  id: string
  species: string
  food_amount: string | null
  feed_freq: string | null
  feed_interval_hours: number | null
  walk_freq: string | null
  walk_interval_hours: number | null
  play_interval_hours: number | null
  litter_info: string | null
  litter_interval_hours: number | null
  cage_clean_freq: string | null
  urine_normal: string | null
  urine_warning: string | null
  warning_signs: string | null
  general_advice: string | null
}

export interface WeightEntry {
  id: string
  pet_id: string
  weight: number
  notes: string | null
  date: number
}

export interface Medication {
  id: string
  pet_id: string
  name: string
  dosage: string
  frequency: string
  notes: string | null
  reminder_interval_hours: number | null
  active: boolean
  last_given_at: number | null
}

export interface HealthDocument {
  id: string
  pet_id: string
  name: string
  type: string
  storage_path: string
  notes: string | null
  uploaded_at: number
}

export interface TrainingSkill {
  id: string
  pet_id: string
  skill: string
  status: string
  notes: string | null
  last_practiced_at: number | null
}

export interface Appointment {
  id: string
  pet_id: string
  title: string
  date: number
  type: string
  location: string | null
  notes: string | null
  completed: boolean
}

export interface HealthCondition {
  id: string
  pet_id: string
  condition_name: string
  condition_type: string
  severity: string
  diagnosed_date: number | null
  status: string
  notes: string | null
  activity_restriction: string | null
  dietary_impact: string | null
  medication_related: string | null
  created_at: number
}

export interface FoodRating {
  id: string
  species: string
  brand: string
  product: string
  type: string | null
  rating: number
  price: string | null
  ingredient_quality: string | null
  description: string | null
}

export interface ProductRating {
  id: string
  species: string
  category: string
  brand: string
  product: string
  rating: number
  price: string | null
  description: string | null
}

export interface Recommendation {
  id: string
  species: string
  category: string
  title: string
  content: string
  priority: number
}

export interface TreatRec {
  id: string
  species: string
  treat: string
  brand: string | null
  rating: number
  ingredient_quality: string | null
  price: string | null
  description: string | null
  caution: string | null
}

export interface VetContact {
  id: string
  name: string
  address: string | null
  phone: string | null
  hours: string | null
  rating: number | null
  emergency: boolean
  lat: number | null
  lng: number | null
}

export interface PetStore {
  id: string
  name: string
  address: string | null
  phone: string | null
  hours: string | null
  rating: number | null
  lat: number | null
  lng: number | null
}

export interface SpecialtyCare {
  id: string
  name: string
  specialty: string
  address: string | null
  phone: string | null
  hours: string | null
  rating: number | null
  lat: number | null
  lng: number | null
}

export interface PetFriendlyPlace {
  id: string
  name: string
  type: string | null
  address: string | null
  rating: number | null
  description: string | null
  lat: number | null
  lng: number | null
}

export interface LostPetAlert {
  id: string
  pet_id: string | null
  owner_id: string
  last_seen_lat: number | null
  last_seen_lng: number | null
  last_seen_address: string | null
  notes: string | null
  active: boolean
  created_at: number
}

// ─── Activity field mapping ─────────────────────────────
const ACTIVITY_FIELDS: Record<string, keyof Pet> = {
  feed: 'last_fed_at',
  walk: 'last_walked_at',
  play: 'last_played_at',
  litter_change: 'last_litter_change_at',
  cage_clean: 'last_cage_clean_at',
  water_change: 'last_water_change_at',
  bedding_change: 'last_bedding_change_at',
  mist: 'last_misted_at',
}

const ACTIVITY_INTERVALS: Record<string, number> = {
  feed: 12, walk: 12, play: 12, litter_change: 24,
  cage_clean: 24, water_change: 24, bedding_change: 168, mist: 12,
}

// ─── Pets ────────────────────────────────────────────────
export async function listPets(ownerId: string): Promise<Pet[]> {
  const { data, error } = await supabase
    .from('pets')
    .select('*')
    .eq('owner_id', ownerId)
    .order('created_at', { ascending: false })
  if (error) throw error
  return data ?? []
}

export async function addPet(args: {
  name: string; species: string; breed?: string; gender?: string;
  age?: number; weight?: number; ownerId: string;
}): Promise<Pet> {
  const { data, error } = await supabase
    .from('pets')
    .insert({
      name: args.name, species: args.species, breed: args.breed ?? null,
      gender: args.gender ?? null, age: args.age ?? null,
      weight: args.weight ?? null, owner_id: args.ownerId,
    })
    .select()
    .single()
  if (error) throw error
  return data
}

export async function removePet(id: string): Promise<void> {
  const { error } = await supabase.from('pets').delete().eq('id', id)
  if (error) throw error
}

async function logActivity(
  petId: string, activity: string, field: keyof Pet,
  intervalHours: number, extra?: Partial<ActivityLog>
): Promise<void> {
  const ts = now()
  const { data: pet } = await supabase.from('pets').select('*').eq('id', petId).single()
  if (!pet) throw new Error('Pet not found')

  await supabase.from('activity_logs').insert({
    pet_id: petId, activity, timestamp: ts, ...extra,
  })

  await supabase.from('pets').update({ [field]: ts }).eq('id', petId)

  const { data: existing } = await supabase
    .from('reminders')
    .select('*')
    .eq('pet_id', petId)
    .eq('activity', activity)
    .maybeSingle()

  if (existing) {
    await supabase.from('reminders').update({
      next_due_at: ts + intervalHours * 3600000,
      last_completed_at: ts,
    }).eq('id', existing.id)
  } else {
    await supabase.from('reminders').insert({
      pet_id: petId, activity, interval_hours: intervalHours,
      next_due_at: ts + intervalHours * 3600000,
      auto_calculated: true, enabled: true, last_completed_at: ts,
    })
  }
}

export async function feedPet(id: string): Promise<void> {
  await logActivity(id, 'feed', 'last_fed_at', ACTIVITY_INTERVALS.feed)
}
export async function walkPet(id: string): Promise<void> {
  await logActivity(id, 'walk', 'last_walked_at', ACTIVITY_INTERVALS.walk)
}
export async function playWithPet(id: string): Promise<void> {
  await logActivity(id, 'play', 'last_played_at', ACTIVITY_INTERVALS.play)
}
export async function changeLitter(id: string): Promise<void> {
  await logActivity(id, 'litter_change', 'last_litter_change_at', ACTIVITY_INTERVALS.litter_change)
}
export async function cleanCage(id: string): Promise<void> {
  await logActivity(id, 'cage_clean', 'last_cage_clean_at', ACTIVITY_INTERVALS.cage_clean)
}
export async function changeWater(id: string): Promise<void> {
  await logActivity(id, 'water_change', 'last_water_change_at', ACTIVITY_INTERVALS.water_change)
}
export async function changeBedding(id: string): Promise<void> {
  await logActivity(id, 'bedding_change', 'last_bedding_change_at', ACTIVITY_INTERVALS.bedding_change)
}
export async function mistPet(id: string): Promise<void> {
  await logActivity(id, 'mist', 'last_misted_at', ACTIVITY_INTERVALS.mist)
}

export async function logActivityDetailed(args: {
  id: string; activity: string; duration?: number; distance?: number;
  amount?: string; foodType?: string; waterAmount?: string;
}): Promise<void> {
  const field = ACTIVITY_FIELDS[args.activity]
  if (!field) throw new Error(`Unknown activity: ${args.activity}`)
  const interval = ACTIVITY_INTERVALS[args.activity] ?? 12
  await logActivity(args.id, args.activity, field, interval, {
    duration: args.duration, distance: args.distance,
    amount: args.amount, food_type: args.foodType, water_amount: args.waterAmount,
  })
}

// ─── Pet Photo ────────────────────────────────────────────
export async function uploadPetPhoto(file: File, petId: string): Promise<string> {
  const ext = file.name.split('.').pop() || 'jpg'
  const path = `pets/${petId}/photo.${ext}`
  const { error } = await supabase.storage.from('pet-assets').upload(path, file, { upsert: true })
  if (error) throw error
  await supabase.from('pets').update({ photo_path: path }).eq('id', petId)
  return path
}

export async function getPetPhotoUrl(path: string): Promise<string | null> {
  const { data } = supabase.storage.from('pet-assets').getPublicUrl(path)
  return data.publicUrl
}

export async function removePetPhoto(petId: string): Promise<void> {
  const { data: pet } = await supabase.from('pets').select('photo_path').eq('id', petId).single()
  if (pet?.photo_path) {
    await supabase.storage.from('pet-assets').remove([pet.photo_path])
    await supabase.from('pets').update({ photo_path: null }).eq('id', petId)
  }
}

// ─── Reminders ───────────────────────────────────────────
export async function listReminders(petId: string): Promise<Reminder[]> {
  const { data, error } = await supabase
    .from('reminders').select('*').eq('pet_id', petId)
  if (error) throw error
  return data ?? []
}

export async function setManualReminder(args: {
  petId: string; activity: string; intervalHours: number; label?: string;
}): Promise<void> {
  const ts = now()
  const { data: existing } = await supabase
    .from('reminders').select('*')
    .eq('pet_id', args.petId).eq('activity', args.activity).maybeSingle()
  if (existing) {
    await supabase.from('reminders').update({
      interval_hours: args.intervalHours,
      next_due_at: ts + args.intervalHours * 3600000,
      enabled: true, manual_label: args.label ?? null, auto_calculated: false,
    }).eq('id', existing.id)
  } else {
    await supabase.from('reminders').insert({
      pet_id: args.petId, activity: args.activity,
      interval_hours: args.intervalHours,
      next_due_at: ts + args.intervalHours * 3600000,
      auto_calculated: false, enabled: true, manual_label: args.label ?? null,
    })
  }
}

export async function disableReminder(petId: string, activity: string): Promise<void> {
  await supabase.from('reminders').update({ enabled: false })
    .eq('pet_id', petId).eq('activity', activity)
}

// ─── Activity Logs ───────────────────────────────────────
export async function listActivityForPet(petId: string, limit = 10): Promise<ActivityLog[]> {
  const { data, error } = await supabase
    .from('activity_logs').select('*')
    .eq('pet_id', petId).order('timestamp', { ascending: false }).limit(limit)
  if (error) throw error
  return data ?? []
}

// ─── Care Info ────────────────────────────────────────────
export async function getCareInfo(species: string): Promise<CareInfo | null> {
  const { data, error } = await supabase
    .from('care_info').select('*').eq('species', species).maybeSingle()
  if (error) throw error
  return data
}

// ─── Weight ───────────────────────────────────────────────
export async function listWeightForPet(petId: string): Promise<WeightEntry[]> {
  const { data, error } = await supabase
    .from('weight_history').select('*')
    .eq('pet_id', petId).order('date', { ascending: false }).limit(20)
  if (error) throw error
  return data ?? []
}

export async function logWeight(args: {
  petId: string; weight: number; notes?: string;
}): Promise<void> {
  const { error } = await supabase.from('weight_history').insert({
    pet_id: args.petId, weight: args.weight, notes: args.notes ?? null, date: now(),
  })
  if (error) throw error
  await supabase.from('pets').update({ weight: args.weight }).eq('id', args.petId)
}

// ─── Medications ──────────────────────────────────────────
export async function listMeds(petId: string): Promise<Medication[]> {
  const { data, error } = await supabase
    .from('medications').select('*').eq('pet_id', petId)
  if (error) throw error
  return data ?? []
}

export async function addMed(args: {
  petId: string; name: string; dosage: string; frequency: string; notes?: string;
}): Promise<void> {
  const { error } = await supabase.from('medications').insert({
    pet_id: args.petId, name: args.name, dosage: args.dosage,
    frequency: args.frequency, notes: args.notes ?? null,
  })
  if (error) throw error
}

export async function toggleMedActive(medId: string): Promise<void> {
  const { data: med } = await supabase.from('medications').select('active').eq('id', medId).single()
  if (med) await supabase.from('medications').update({ active: !med.active }).eq('id', medId)
}

export async function logMedGiven(medId: string): Promise<void> {
  await supabase.from('medications').update({ last_given_at: now() }).eq('id', medId)
}

export async function removeMed(medId: string): Promise<void> {
  await supabase.from('medications').delete().eq('id', medId)
}

// ─── Health Documents ─────────────────────────────────────
export async function listDocuments(petId: string): Promise<HealthDocument[]> {
  const { data, error } = await supabase
    .from('health_documents').select('*')
    .eq('pet_id', petId).order('uploaded_at', { ascending: false })
  if (error) throw error
  return data ?? []
}

export async function uploadDocument(file: File, petId: string, name: string, type: string, notes?: string): Promise<void> {
  const ext = file.name.split('.').pop() || 'bin'
  const path = `documents/${petId}/${Date.now()}-${name.replace(/\s/g, '_')}.${ext}`
  const { error: upErr } = await supabase.storage.from('pet-assets').upload(path, file)
  if (upErr) throw upErr
  const { error } = await supabase.from('health_documents').insert({
    pet_id: petId, name, type, storage_path: path, notes: notes ?? null,
  })
  if (error) throw error
}

export async function removeDocument(docId: string): Promise<void> {
  const { data: doc } = await supabase.from('health_documents').select('storage_path').eq('id', docId).single()
  if (doc?.storage_path) {
    await supabase.storage.from('pet-assets').remove([doc.storage_path])
  }
  await supabase.from('health_documents').delete().eq('id', docId)
}

export function getDocumentUrl(path: string): string {
  const { data } = supabase.storage.from('pet-assets').getPublicUrl(path)
  return data.publicUrl
}

// ─── Training ─────────────────────────────────────────────
export async function listSkills(petId: string): Promise<TrainingSkill[]> {
  const { data, error } = await supabase
    .from('training_progress').select('*').eq('pet_id', petId)
  if (error) throw error
  return data ?? []
}

export async function addSkill(args: {
  petId: string; skill: string; notes?: string;
}): Promise<void> {
  const { data: existing } = await supabase
    .from('training_progress').select('*')
    .eq('pet_id', args.petId).eq('skill', args.skill).maybeSingle()
  if (existing) return
  const { error } = await supabase.from('training_progress').insert({
    pet_id: args.petId, skill: args.skill, notes: args.notes ?? null,
  })
  if (error) throw error
}

export async function updateSkillStatus(skillId: string, status: string): Promise<void> {
  await supabase.from('training_progress').update({ status }).eq('id', skillId)
}

export async function logPractice(skillId: string): Promise<void> {
  await supabase.from('training_progress').update({ last_practiced_at: now() }).eq('id', skillId)
}

export async function removeSkill(skillId: string): Promise<void> {
  await supabase.from('training_progress').delete().eq('id', skillId)
}

// ─── User Preferences ────────────────────────────────────
export async function checkPremium(ownerId: string): Promise<boolean> {
  const { data, error } = await supabase
    .from('user_preferences').select('purchased_upgrade')
    .eq('owner_id', ownerId).maybeSingle()
  if (error) throw error
  return data?.purchased_upgrade ?? false
}

export async function purchaseUpgrade(ownerId: string): Promise<void> {
  const { data: existing } = await supabase
    .from('user_preferences').select('*').eq('owner_id', ownerId).maybeSingle()
  if (existing) {
    await supabase.from('user_preferences').update({ purchased_upgrade: true }).eq('id', existing.id)
  } else {
    await supabase.from('user_preferences').insert({ owner_id: ownerId, purchased_upgrade: true })
  }
}

// ─── Appointments ────────────────────────────────────────
export async function listAppointments(petId: string): Promise<Appointment[]> {
  const { data, error } = await supabase
    .from('appointments').select('*')
    .eq('pet_id', petId).order('date', { ascending: false })
  if (error) throw error
  return data ?? []
}

export async function addAppointment(args: {
  petId: string; title: string; date: number; type: string;
  location?: string; notes?: string;
}): Promise<void> {
  await supabase.from('appointments').insert({
    pet_id: args.petId, title: args.title, date: args.date, type: args.type,
    location: args.location ?? null, notes: args.notes ?? null,
  })
}

export async function toggleAppointment(apptId: string): Promise<void> {
  const { data: appt } = await supabase.from('appointments').select('completed').eq('id', apptId).single()
  if (appt) await supabase.from('appointments').update({ completed: !appt.completed }).eq('id', apptId)
}

export async function deleteAppointment(apptId: string): Promise<void> {
  await supabase.from('appointments').delete().eq('id', apptId)
}

// ─── Lost Pet Alerts ─────────────────────────────────────
export async function getActiveAlert(ownerId: string): Promise<LostPetAlert | null> {
  const { data, error } = await supabase
    .from('lost_pet_alerts').select('*')
    .eq('owner_id', ownerId).eq('active', true).maybeSingle()
  if (error) throw error
  return data
}

export async function createLostPetAlert(args: {
  petId: string; ownerId: string; lastSeenLat?: number; lastSeenLng?: number;
  lastSeenAddress?: string; notes?: string;
}): Promise<void> {
  const { data: existing } = await supabase
    .from('lost_pet_alerts').select('*').eq('owner_id', args.ownerId).eq('active', true).maybeSingle()
  if (existing) {
    await supabase.from('lost_pet_alerts').update({
      pet_id: args.petId, last_seen_lat: args.lastSeenLat ?? null,
      last_seen_lng: args.lastSeenLng ?? null,
      last_seen_address: args.lastSeenAddress ?? null, notes: args.notes ?? null,
    }).eq('id', existing.id)
  } else {
    await supabase.from('lost_pet_alerts').insert({
      pet_id: args.petId, owner_id: args.ownerId,
      last_seen_lat: args.lastSeenLat ?? null, last_seen_lng: args.lastSeenLng ?? null,
      last_seen_address: args.lastSeenAddress ?? null, notes: args.notes ?? null,
    })
  }
}

export async function resolveLostPetAlert(alertId: string): Promise<void> {
  await supabase.from('lost_pet_alerts').update({ active: false }).eq('id', alertId)
}

// ─── Pet Passport ────────────────────────────────────────
export async function updatePassport(args: {
  petId: string; microchip?: string; insuranceProvider?: string; insurancePolicy?: string;
  allergies?: string; emergencyContact?: string; emergencyPhone?: string;
  color?: string; markings?: string;
}): Promise<void> {
  const updates: Record<string, string> = {}
  if (args.microchip !== undefined) updates.microchip = args.microchip
  if (args.insuranceProvider !== undefined) updates.insurance_provider = args.insuranceProvider
  if (args.insurancePolicy !== undefined) updates.insurance_policy = args.insurancePolicy
  if (args.allergies !== undefined) updates.allergies = args.allergies
  if (args.emergencyContact !== undefined) updates.emergency_contact = args.emergencyContact
  if (args.emergencyPhone !== undefined) updates.emergency_phone = args.emergencyPhone
  if (args.color !== undefined) updates.color = args.color
  if (args.markings !== undefined) updates.markings = args.markings
  if (Object.keys(updates).length > 0) {
    await supabase.from('pets').update(updates).eq('id', args.petId)
  }
}

// ─── Locations ───────────────────────────────────────────
export async function listVets(): Promise<VetContact[]> {
  const { data, error } = await supabase.from('vet_contacts').select('*')
  if (error) throw error
  return data ?? []
}

export async function listPetStores(): Promise<PetStore[]> {
  const { data, error } = await supabase.from('pet_stores').select('*')
  if (error) throw error
  return data ?? []
}

export async function listSpecialtyCare(): Promise<SpecialtyCare[]> {
  const { data, error } = await supabase.from('specialty_care').select('*')
  if (error) throw error
  return data ?? []
}

export async function listPetFriendlyPlaces(): Promise<PetFriendlyPlace[]> {
  const { data, error } = await supabase.from('pet_friendly_places').select('*')
  if (error) throw error
  return data ?? []
}

// ─── Ratings ──────────────────────────────────────────────
export async function getFoodRatings(species: string): Promise<FoodRating[]> {
  const { data, error } = await supabase
    .from('food_ratings').select('*').eq('species', species)
  if (error) throw error
  return data ?? []
}

export async function getProductRatings(species: string, category?: string): Promise<ProductRating[]> {
  let q = supabase.from('product_ratings').select('*').eq('species', species)
  if (category) q = q.eq('category', category)
  const { data, error } = await q
  if (error) throw error
  return data ?? []
}

// ─── Recommendations ──────────────────────────────────────
export async function getRecommendations(species: string, category?: string): Promise<Recommendation[]> {
  let q = supabase.from('recommendations').select('*').eq('species', species)
  if (category) q = q.eq('category', category)
  const { data, error } = await q
  if (error) throw error
  return data ?? []
}

export async function listCategories(species: string): Promise<string[]> {
  const { data, error } = await supabase
    .from('recommendations').select('category').eq('species', species)
  if (error) throw error
  return [...new Set((data ?? []).map(r => r.category))]
}

// ─── Treats ───────────────────────────────────────────────
export async function getTreats(species: string): Promise<TreatRec[]> {
  const { data, error } = await supabase
    .from('treat_recommendations').select('*').eq('species', species)
  if (error) throw error
  return data ?? []
}

// ─── Static data (play recommendations, training, symptoms) ──
export function getPlayRecommendations(species: string) {
  const recs: Record<string, { activity: string; description: string; difficulty: string; duration: string; equipment?: string; benefits: string; leashTip?: string }[]> = {
    cat: [
      { activity: 'Feather Wand Play', description: 'Mimic prey movements with a feather wand. Move erratically to trigger hunting instincts.', difficulty: 'easy', duration: '15-20 min', benefits: 'Mental stimulation, exercise, bonding', leashTip: 'Always let them catch the "prey" occasionally to prevent frustration' },
      { activity: 'Laser Pointer Chase', description: 'Point laser at floor and walls. Cat will chase the red dot.', difficulty: 'easy', duration: '10-15 min', benefits: 'High-intensity exercise', leashTip: 'End by pointing at a toy they can "catch" to avoid frustration' },
      { activity: 'Puzzle Feeder', description: 'Hide treats in a puzzle toy. Cat works to get them out.', difficulty: 'moderate', duration: '20-30 min', benefits: 'Mental stimulation, slows eating' },
      { activity: 'Box Fort', description: 'Give cat empty boxes to explore, hide, and play in.', difficulty: 'easy', duration: 'Ongoing', benefits: 'Environmental enrichment' },
    ],
    dog: [
      { activity: 'Fetch', description: 'Throw ball or toy. Dog retrieves and brings back.', difficulty: 'easy', duration: '15-30 min', equipment: 'Ball or fetch toy', benefits: 'Cardio exercise, bonding', leashTip: 'Use a long line in unfenced areas for safety' },
      { activity: 'Tug of War', description: 'Use a rope toy. Dog grabs one end, you hold the other.', difficulty: 'easy', duration: '10-15 min', equipment: 'Rope toy', benefits: 'Strength, bonding, mental stimulation' },
      { activity: 'Hide and Seek', description: 'Hide treats around the house. Dog uses nose to find them.', difficulty: 'moderate', duration: '15-20 min', benefits: 'Mental stimulation, scent work' },
      { activity: 'Agility Course', description: 'Set up mini agility with household items (jumps, tunnels).', difficulty: 'moderate', duration: '20-30 min', equipment: 'Household items', benefits: 'Exercise, obedience, bonding' },
    ],
    bird: [
      { activity: 'Foraging Toys', description: 'Hide treats in shreddable toys. Bird destroys toy to get food.', difficulty: 'easy', duration: 'Ongoing', benefits: 'Mental stimulation, natural behavior' },
      { activity: 'Target Training', description: 'Teach bird to touch a stick with beak. Foundation for tricks.', difficulty: 'moderate', duration: '10-15 min', benefits: 'Mental stimulation, bonding' },
      { activity: 'Flight Recall', description: 'Train bird to fly to your hand on command.', difficulty: 'hard', duration: '15-20 min', benefits: 'Exercise, bonding, confidence' },
    ],
    fish: [
      { activity: 'Target Feeding', description: 'Use a feeding ring or target stick. Fish learn to eat in one spot.', difficulty: 'easy', duration: '5 min', benefits: 'Observation, prevents overfeeding' },
    ],
    reptile: [
      { activity: 'Handling Session', description: 'Gentle, supervised handling time outside enclosure.', difficulty: 'easy', duration: '15-30 min', benefits: 'Bonding, enrichment, exercise' },
      { activity: 'Food Hunt', description: 'Hide live insects in enclosure. Reptile hunts them.', difficulty: 'easy', duration: 'Ongoing', benefits: 'Mental stimulation, natural hunting behavior' },
    ],
    small_mammal: [
      { activity: 'Free Roam Time', description: 'Pet-proof a room and let them explore freely.', difficulty: 'easy', duration: '1-4 hours', benefits: 'Exercise, mental stimulation' },
      { activity: 'Tunnel System', description: 'Connect cardboard tubes for exploration.', difficulty: 'easy', duration: 'Ongoing', benefits: 'Environmental enrichment' },
      { activity: 'Clicker Training', description: 'Train simple tricks using clicker and treats.', difficulty: 'moderate', duration: '10-15 min', benefits: 'Mental stimulation, bonding' },
    ],
  }
  return recs[species] ?? []
}

export function getAgeAdjustedAdvice(species: string, ageYears?: number) {
  if (ageYears === undefined) return []
  const advice: Record<string, { ageGroup: string; advice: string }[]> = {
    cat: [
      { ageGroup: 'Kitten (0-1)', advice: 'Feed kitten formula 3-4x daily. Lots of play for socialization. First vet visit + vaccines.' },
      { ageGroup: 'Adult (1-10)', advice: 'Annual vet checkups. Monitor weight. Keep mentally stimulated with play.' },
      { ageGroup: 'Senior (11+)', advice: 'Twice-yearly vet visits. Watch for kidney disease, hyperthyroidism. Warm bedding.' },
    ],
    dog: [
      { ageGroup: 'Puppy (0-1)', advice: 'Puppy vaccines, socialization critical. 3-4 small meals daily. Gentle play only.' },
      { ageGroup: 'Adult (1-7)', advice: 'Annual vet checkups. Regular exercise. Dental care important.' },
      { ageGroup: 'Senior (7+)', advice: 'Twice-yearly vet visits. Joint supplements. Shorter, gentler walks.' },
    ],
  }
  const all = advice[species] ?? []
  if (all.length === 0) return []
  if (species === 'cat') {
    if (ageYears < 1) return [all[0]]
    if (ageYears >= 11) return [all[2]]
    return [all[1]]
  }
  if (species === 'dog') {
    if (ageYears < 1) return [all[0]]
    if (ageYears >= 7) return [all[2]]
    return [all[1]]
  }
  return []
}

export function getRecommendedSkills(species: string) {
  const skills: Record<string, { skill: string; description: string }[]> = {
    cat: [
      { skill: 'Come when called', description: 'Use treats to train recall' },
      { skill: 'Sit', description: 'Lure with treat above head' },
      { skill: 'High five', description: 'Reward paw raises' },
      { skill: 'Use scratching post', description: 'Redirect from furniture' },
      { skill: 'Carrier training', description: 'Make carrier a safe space' },
    ],
    dog: [
      { skill: 'Sit', description: 'Foundation command' },
      { skill: 'Stay', description: 'Build duration gradually' },
      { skill: 'Come when called', description: 'Most important safety skill' },
      { skill: 'Leave it', description: 'Prevents eating dangerous items' },
      { skill: 'Loose leash walking', description: 'No pulling on walks' },
      { skill: 'Drop it', description: 'Release items from mouth' },
    ],
    bird: [
      { skill: 'Step up', description: 'Bird steps onto finger or perch on command' },
      { skill: 'Target training', description: 'Touch beak to stick' },
      { skill: 'Recall', description: 'Fly to hand on command' },
    ],
    small_mammal: [
      { skill: 'Come when called', description: 'Use treats to train recall' },
      { skill: 'Spin', description: 'Lure in a circle with treat' },
      { skill: 'Stand on hind legs', description: 'Hold treat above head' },
    ],
  }
  return skills[species] ?? []
}

export function symptomChecker(species: string) {
  const symptoms: Record<string, { symptom: string; severity: string; action: string }[]> = {
    cat: [
      { symptom: 'Not eating for 24+ hours', severity: 'critical', action: 'See vet immediately — cats can develop fatty liver disease' },
      { symptom: 'Straining in litter box', severity: 'critical', action: 'Emergency — possible urinary blockage, especially in males' },
      { symptom: 'Vomiting repeatedly', severity: 'serious', action: 'See vet within 24 hours' },
      { symptom: 'Lethargy / hiding', severity: 'moderate', action: 'Monitor closely, see vet if persists 24h+' },
      { symptom: 'Excessive thirst', severity: 'serious', action: 'Possible kidney disease or diabetes — see vet' },
    ],
    dog: [
      { symptom: 'Bloated abdomen + retching', severity: 'critical', action: 'Emergency — possible gastric torsion (bloat)' },
      { symptom: 'Not eating for 24+ hours', severity: 'serious', action: 'See vet within 24 hours' },
      { symptom: 'Persistent diarrhea', severity: 'serious', action: 'See vet if lasts 24h+ or has blood' },
      { symptom: 'Limping', severity: 'moderate', action: 'Rest 24h, see vet if persists' },
      { symptom: 'Excessive panting at rest', severity: 'serious', action: 'Possible heat stroke or heart issue — see vet' },
    ],
    bird: [
      { symptom: 'Sitting at cage bottom', severity: 'critical', action: 'Emergency — very sick bird' },
      { symptom: 'Fluffed feathers for hours', severity: 'serious', action: 'See avian vet same day' },
      { symptom: 'Not eating', severity: 'serious', action: 'Birds metabolize fast — see avian vet within 12h' },
      { symptom: 'Tail bobbing', severity: 'serious', action: 'Respiratory distress — see avian vet' },
    ],
    fish: [
      { symptom: 'Gasping at surface', severity: 'critical', action: 'Check water parameters immediately — possible ammonia spike' },
      { symptom: 'White spots on body', severity: 'serious', action: 'Ich — treat immediately with medication' },
      { symptom: 'Clamped fins', severity: 'moderate', action: 'Check water quality, add aquarium salt' },
    ],
    reptile: [
      { symptom: 'Not eating for extended period', severity: 'serious', action: 'May be normal for snakes, concerning for others — see exotic vet' },
      { symptom: 'Mouth rot (cheesy discharge)', severity: 'serious', action: 'See exotic vet — needs antibiotics' },
      { symptom: 'Retained shed', severity: 'moderate', action: 'Increase humidity, provide soaking dish' },
    ],
    small_mammal: [
      { symptom: 'Not eating or pooping', severity: 'critical', action: 'Emergency — GI stasis can be fatal within hours' },
      { symptom: 'Teeth grinding', severity: 'serious', action: 'Pain signal — see exotic vet same day' },
      { symptom: 'Head tilt', severity: 'serious', action: 'Possible ear infection — see exotic vet' },
    ],
  }
  return symptoms[species] ?? []
}

// ===== HEALTH CONDITIONS =====

export async function listHealthConditions(petId: string): Promise<HealthCondition[]> {
  const { data, error } = await supabase
    .from('health_conditions')
    .select('*')
    .eq('pet_id', petId)
    .order('created_at', { ascending: false })
  if (error) { console.error('listHealthConditions:', error); return [] }
  return data as HealthCondition[]
}

export async function addHealthCondition(args: {
  petId: string
  condition_name: string
  condition_type: string
  severity: string
  diagnosed_date?: number
  status?: string
  notes?: string
  activity_restriction?: string
  dietary_impact?: string
  medication_related?: string
}): Promise<void> {
  const { error } = await supabase.from('health_conditions').insert({
    pet_id: args.petId,
    condition_name: args.condition_name,
    condition_type: args.condition_type,
    severity: args.severity,
    diagnosed_date: args.diagnosed_date ?? null,
    status: args.status ?? 'active',
    notes: args.notes ?? null,
    activity_restriction: args.activity_restriction ?? null,
    dietary_impact: args.dietary_impact ?? null,
    medication_related: args.medication_related ?? null,
  })
  if (error) throw error
}

export async function updateHealthCondition(id: string, updates: Partial<HealthCondition>): Promise<void> {
  const { error } = await supabase.from('health_conditions').update(updates).eq('id', id)
  if (error) throw error
}

export async function deleteHealthCondition(id: string): Promise<void> {
  const { error } = await supabase.from('health_conditions').delete().eq('id', id)
  if (error) throw error
}
