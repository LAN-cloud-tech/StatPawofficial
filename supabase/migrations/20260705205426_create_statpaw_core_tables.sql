/*
# StatPaw Core Tables

## Overview
Creates the core tables for StatPaw, a single-tenant pet care tracking app.
No authentication/sign-in — all data is shared across the single app instance.
Uses `TO anon, authenticated` on all policies so the anon-key client can operate.

## New Tables (10)
1. `pets` — Pet profiles with activity timestamps and photo
2. `activity_logs` — Log of pet activities (feed, walk, play, etc.)
3. `reminders` — Manual/custom reminders per pet per activity
4. `care_info` — Species-specific care guidelines (static seed data)
5. `weight_history` — Weight tracking entries per pet
6. `medications` — Medication tracking per pet
7. `health_documents` — Health document metadata (file stored in Supabase Storage)
8. `training_progress` — Training skill tracking per pet
9. `user_preferences` — App-level preferences (premium status)
10. `appointments` — Vet/grooming appointments

## Security
- RLS enabled on all tables.
- All policies use `TO anon, authenticated` with `USING (true)` / `WITH CHECK (true)` — single-tenant, no auth, intentionally shared data.
*/

-- ===== PETS =====
CREATE TABLE IF NOT EXISTS pets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id text NOT NULL DEFAULT 'default-user',
  name text NOT NULL,
  species text NOT NULL,
  breed text,
  gender text,
  age numeric,
  weight numeric,
  photo_path text,
  last_fed_at bigint,
  last_walked_at bigint,
  last_played_at bigint,
  last_litter_change_at bigint,
  last_cage_clean_at bigint,
  last_water_change_at bigint,
  last_bedding_change_at bigint,
  last_misted_at bigint,
  microchip text,
  insurance_provider text,
  insurance_policy text,
  allergies text,
  emergency_contact text,
  emergency_phone text,
  color text,
  markings text,
  created_at bigint NOT NULL DEFAULT (extract(epoch from now()) * 1000)::bigint
);
CREATE INDEX IF NOT EXISTS pets_by_owner ON pets (owner_id);
ALTER TABLE pets ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "anon_select_pets" ON pets;
CREATE POLICY "anon_select_pets" ON pets FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_pets" ON pets;
CREATE POLICY "anon_insert_pets" ON pets FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_pets" ON pets;
CREATE POLICY "anon_update_pets" ON pets FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_pets" ON pets;
CREATE POLICY "anon_delete_pets" ON pets FOR DELETE TO anon, authenticated USING (true);

-- ===== ACTIVITY_LOGS =====
CREATE TABLE IF NOT EXISTS activity_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pet_id uuid NOT NULL REFERENCES pets(id) ON DELETE CASCADE,
  activity text NOT NULL,
  timestamp bigint NOT NULL DEFAULT (extract(epoch from now()) * 1000)::bigint,
  duration numeric,
  distance numeric,
  amount text,
  food_type text,
  water_amount text,
  notes text
);
CREATE INDEX IF NOT EXISTS activity_logs_by_pet_time ON activity_logs (pet_id, timestamp DESC);
ALTER TABLE activity_logs ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "anon_select_activity_logs" ON activity_logs;
CREATE POLICY "anon_select_activity_logs" ON activity_logs FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_activity_logs" ON activity_logs;
CREATE POLICY "anon_insert_activity_logs" ON activity_logs FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_activity_logs" ON activity_logs;
CREATE POLICY "anon_update_activity_logs" ON activity_logs FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_activity_logs" ON activity_logs;
CREATE POLICY "anon_delete_activity_logs" ON activity_logs FOR DELETE TO anon, authenticated USING (true);

-- ===== REMINDERS =====
CREATE TABLE IF NOT EXISTS reminders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pet_id uuid NOT NULL REFERENCES pets(id) ON DELETE CASCADE,
  activity text NOT NULL,
  interval_hours numeric NOT NULL DEFAULT 12,
  next_due_at bigint,
  auto_calculated boolean NOT NULL DEFAULT true,
  enabled boolean NOT NULL DEFAULT true,
  manual_label text,
  last_completed_at bigint,
  UNIQUE(pet_id, activity)
);
CREATE INDEX IF NOT EXISTS reminders_by_pet ON reminders (pet_id);
CREATE INDEX IF NOT EXISTS reminders_by_pet_activity ON reminders (pet_id, activity);
ALTER TABLE reminders ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "anon_select_reminders" ON reminders;
CREATE POLICY "anon_select_reminders" ON reminders FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_reminders" ON reminders;
CREATE POLICY "anon_insert_reminders" ON reminders FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_reminders" ON reminders;
CREATE POLICY "anon_update_reminders" ON reminders FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_reminders" ON reminders;
CREATE POLICY "anon_delete_reminders" ON reminders FOR DELETE TO anon, authenticated USING (true);

-- ===== CARE_INFO =====
CREATE TABLE IF NOT EXISTS care_info (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  species text NOT NULL UNIQUE,
  food_amount text,
  feed_freq text,
  feed_interval_hours numeric DEFAULT 12,
  walk_freq text,
  walk_interval_hours numeric DEFAULT 12,
  play_interval_hours numeric DEFAULT 12,
  litter_info text,
  litter_interval_hours numeric DEFAULT 24,
  cage_clean_freq text,
  urine_normal text,
  urine_warning text,
  warning_signs text,
  general_advice text
);
CREATE INDEX IF NOT EXISTS care_info_by_species ON care_info (species);
ALTER TABLE care_info ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "anon_select_care_info" ON care_info;
CREATE POLICY "anon_select_care_info" ON care_info FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_care_info" ON care_info;
CREATE POLICY "anon_insert_care_info" ON care_info FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_care_info" ON care_info;
CREATE POLICY "anon_update_care_info" ON care_info FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_care_info" ON care_info;
CREATE POLICY "anon_delete_care_info" ON care_info FOR DELETE TO anon, authenticated USING (true);

-- ===== WEIGHT_HISTORY =====
CREATE TABLE IF NOT EXISTS weight_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pet_id uuid NOT NULL REFERENCES pets(id) ON DELETE CASCADE,
  weight numeric NOT NULL,
  notes text,
  date bigint NOT NULL DEFAULT (extract(epoch from now()) * 1000)::bigint
);
CREATE INDEX IF NOT EXISTS weight_history_by_pet_date ON weight_history (pet_id, date DESC);
ALTER TABLE weight_history ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "anon_select_weight_history" ON weight_history;
CREATE POLICY "anon_select_weight_history" ON weight_history FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_weight_history" ON weight_history;
CREATE POLICY "anon_insert_weight_history" ON weight_history FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_weight_history" ON weight_history;
CREATE POLICY "anon_update_weight_history" ON weight_history FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_weight_history" ON weight_history;
CREATE POLICY "anon_delete_weight_history" ON weight_history FOR DELETE TO anon, authenticated USING (true);

-- ===== MEDICATIONS =====
CREATE TABLE IF NOT EXISTS medications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pet_id uuid NOT NULL REFERENCES pets(id) ON DELETE CASCADE,
  name text NOT NULL,
  dosage text NOT NULL,
  frequency text NOT NULL DEFAULT 'daily',
  notes text,
  reminder_interval_hours numeric,
  active boolean NOT NULL DEFAULT true,
  last_given_at bigint
);
CREATE INDEX IF NOT EXISTS medications_by_pet ON medications (pet_id);
ALTER TABLE medications ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "anon_select_medications" ON medications;
CREATE POLICY "anon_select_medications" ON medications FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_medications" ON medications;
CREATE POLICY "anon_insert_medications" ON medications FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_medications" ON medications;
CREATE POLICY "anon_update_medications" ON medications FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_medications" ON medications;
CREATE POLICY "anon_delete_medications" ON medications FOR DELETE TO anon, authenticated USING (true);

-- ===== HEALTH_DOCUMENTS =====
CREATE TABLE IF NOT EXISTS health_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pet_id uuid NOT NULL REFERENCES pets(id) ON DELETE CASCADE,
  name text NOT NULL,
  type text NOT NULL DEFAULT 'other',
  storage_path text NOT NULL,
  notes text,
  uploaded_at bigint NOT NULL DEFAULT (extract(epoch from now()) * 1000)::bigint
);
CREATE INDEX IF NOT EXISTS health_documents_by_pet ON health_documents (pet_id);
ALTER TABLE health_documents ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "anon_select_health_documents" ON health_documents;
CREATE POLICY "anon_select_health_documents" ON health_documents FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_health_documents" ON health_documents;
CREATE POLICY "anon_insert_health_documents" ON health_documents FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_health_documents" ON health_documents;
CREATE POLICY "anon_update_health_documents" ON health_documents FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_health_documents" ON health_documents;
CREATE POLICY "anon_delete_health_documents" ON health_documents FOR DELETE TO anon, authenticated USING (true);

-- ===== TRAINING_PROGRESS =====
CREATE TABLE IF NOT EXISTS training_progress (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pet_id uuid NOT NULL REFERENCES pets(id) ON DELETE CASCADE,
  skill text NOT NULL,
  status text NOT NULL DEFAULT 'learning',
  notes text,
  last_practiced_at bigint,
  UNIQUE(pet_id, skill)
);
CREATE INDEX IF NOT EXISTS training_progress_by_pet ON training_progress (pet_id);
ALTER TABLE training_progress ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "anon_select_training_progress" ON training_progress;
CREATE POLICY "anon_select_training_progress" ON training_progress FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_training_progress" ON training_progress;
CREATE POLICY "anon_insert_training_progress" ON training_progress FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_training_progress" ON training_progress;
CREATE POLICY "anon_update_training_progress" ON training_progress FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_training_progress" ON training_progress;
CREATE POLICY "anon_delete_training_progress" ON training_progress FOR DELETE TO anon, authenticated USING (true);

-- ===== USER_PREFERENCES =====
CREATE TABLE IF NOT EXISTS user_preferences (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id text NOT NULL UNIQUE DEFAULT 'default-user',
  purchased_upgrade boolean NOT NULL DEFAULT false
);
ALTER TABLE user_preferences ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "anon_select_user_preferences" ON user_preferences;
CREATE POLICY "anon_select_user_preferences" ON user_preferences FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_user_preferences" ON user_preferences;
CREATE POLICY "anon_insert_user_preferences" ON user_preferences FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_user_preferences" ON user_preferences;
CREATE POLICY "anon_update_user_preferences" ON user_preferences FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_user_preferences" ON user_preferences;
CREATE POLICY "anon_delete_user_preferences" ON user_preferences FOR DELETE TO anon, authenticated USING (true);

-- ===== APPOINTMENTS =====
CREATE TABLE IF NOT EXISTS appointments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pet_id uuid NOT NULL REFERENCES pets(id) ON DELETE CASCADE,
  title text NOT NULL,
  date bigint NOT NULL,
  type text NOT NULL DEFAULT 'vet',
  location text,
  notes text,
  completed boolean NOT NULL DEFAULT false
);
CREATE INDEX IF NOT EXISTS appointments_by_pet ON appointments (pet_id);
ALTER TABLE appointments ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "anon_select_appointments" ON appointments;
CREATE POLICY "anon_select_appointments" ON appointments FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_appointments" ON appointments;
CREATE POLICY "anon_insert_appointments" ON appointments FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_appointments" ON appointments;
CREATE POLICY "anon_update_appointments" ON appointments FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_appointments" ON appointments;
CREATE POLICY "anon_delete_appointments" ON appointments FOR DELETE TO anon, authenticated USING (true);

-- Create storage bucket for pet photos and documents
INSERT INTO storage.buckets (id, name, public) VALUES ('pet-assets', 'pet-assets', true)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "anon_upload_pet_assets" ON storage.objects;
CREATE POLICY "anon_upload_pet_assets" ON storage.objects FOR INSERT TO anon, authenticated WITH CHECK (bucket_id = 'pet-assets');
DROP POLICY IF EXISTS "anon_read_pet_assets" ON storage.objects;
CREATE POLICY "anon_read_pet_assets" ON storage.objects FOR SELECT TO anon, authenticated USING (bucket_id = 'pet-assets');
DROP POLICY IF EXISTS "anon_delete_pet_assets" ON storage.objects;
CREATE POLICY "anon_delete_pet_assets" ON storage.objects FOR DELETE TO anon, authenticated USING (bucket_id = 'pet-assets');
