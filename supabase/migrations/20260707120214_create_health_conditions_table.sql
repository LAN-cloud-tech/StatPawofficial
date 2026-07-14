/*
# Create health_conditions table

## Overview
Creates a new table for documenting pet health conditions, injuries, chronic illnesses,
and long-term medical factors. This data feeds into Sparky's care recommendations,
adjusting exercise, diet, and activity suggestions based on documented conditions.

## New Table
1. `health_conditions` — Per-pet health condition records
- `id` (uuid, primary key)
- `pet_id` (uuid, FK to pets, cascade delete)
- `condition_name` (text, not null) — e.g. "Arthritis", "Diabetes", "ACL tear"
- `condition_type` (text) — 'chronic', 'injury', 'risk_factor', 'allergy', 'post_surgery', 'other'
- `severity` (text) — 'mild', 'moderate', 'severe'
- `diagnosed_date` (bigint) — when diagnosed (epoch ms)
- `status` (text) — 'active', 'recovering', 'resolved', 'monitoring'
- `notes` (text) — vet notes, treatment plan, restrictions
- `activity_restriction` (text) — e.g. "no jumping", "limited walks", "swimming only"
- `dietary_impact` (text) — e.g. "low protein", "prescription diet", "no treats"
- `medication_related` (text) — linked medication name if applicable
- `created_at` (bigint, default now)

## Security
- RLS enabled, anon+authenticated CRUD (single-tenant, no auth)
*/

CREATE TABLE IF NOT EXISTS health_conditions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pet_id uuid NOT NULL REFERENCES pets(id) ON DELETE CASCADE,
  condition_name text NOT NULL,
  condition_type text NOT NULL DEFAULT 'other',
  severity text NOT NULL DEFAULT 'moderate',
  diagnosed_date bigint,
  status text NOT NULL DEFAULT 'active',
  notes text,
  activity_restriction text,
  dietary_impact text,
  medication_related text,
  created_at bigint NOT NULL DEFAULT (extract(epoch from now()) * 1000)::bigint
);

CREATE INDEX IF NOT EXISTS health_conditions_by_pet ON health_conditions (pet_id);
CREATE INDEX IF NOT EXISTS health_conditions_active ON health_conditions (pet_id) WHERE status = 'active';

ALTER TABLE health_conditions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "anon_select_health_conditions" ON health_conditions;
CREATE POLICY "anon_select_health_conditions" ON health_conditions FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_insert_health_conditions" ON health_conditions;
CREATE POLICY "anon_insert_health_conditions" ON health_conditions FOR INSERT
  TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "anon_update_health_conditions" ON health_conditions;
CREATE POLICY "anon_update_health_conditions" ON health_conditions FOR UPDATE
  TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "anon_delete_health_conditions" ON health_conditions;
CREATE POLICY "anon_delete_health_conditions" ON health_conditions FOR DELETE
  TO anon, authenticated USING (true);
