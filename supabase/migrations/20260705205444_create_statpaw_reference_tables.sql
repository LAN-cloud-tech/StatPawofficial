/*
# StatPaw Reference & Lookup Tables

## Overview
Creates reference data tables for the Explore tab: vet contacts, pet stores,
specialty care, food ratings, product ratings, recommendations, treat recommendations,
pet-friendly places, lost pet alerts, and share codes.

## New Tables (10)
1. `vet_contacts` — Static vet directory data
2. `pet_stores` — Static pet store directory data
3. `specialty_care` — Static specialty vet directory data
4. `food_ratings` — Food product ratings by species
5. `product_ratings` — General product ratings by species
6. `recommendations` — Care recommendations by species and category
7. `treat_recommendations` — Treat recommendations by species
8. `pet_friendly_places` — Pet-friendly places directory
9. `lost_pet_alerts` — Lost pet alert records
10. `share_codes` — Pet profile sharing codes

## Security
- RLS enabled on all tables.
- All policies use `TO anon, authenticated` — single-tenant, no auth, intentionally shared.
*/

-- ===== VET_CONTACTS =====
CREATE TABLE IF NOT EXISTS vet_contacts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  address text,
  phone text,
  hours text,
  rating numeric,
  emergency boolean DEFAULT false,
  lat numeric,
  lng numeric
);
ALTER TABLE vet_contacts ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "anon_select_vet_contacts" ON vet_contacts;
CREATE POLICY "anon_select_vet_contacts" ON vet_contacts FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_vet_contacts" ON vet_contacts;
CREATE POLICY "anon_insert_vet_contacts" ON vet_contacts FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_vet_contacts" ON vet_contacts;
CREATE POLICY "anon_update_vet_contacts" ON vet_contacts FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_vet_contacts" ON vet_contacts;
CREATE POLICY "anon_delete_vet_contacts" ON vet_contacts FOR DELETE TO anon, authenticated USING (true);

-- ===== PET_STORES =====
CREATE TABLE IF NOT EXISTS pet_stores (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  address text,
  phone text,
  hours text,
  rating numeric,
  lat numeric,
  lng numeric
);
ALTER TABLE pet_stores ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "anon_select_pet_stores" ON pet_stores;
CREATE POLICY "anon_select_pet_stores" ON pet_stores FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_pet_stores" ON pet_stores;
CREATE POLICY "anon_insert_pet_stores" ON pet_stores FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_pet_stores" ON pet_stores;
CREATE POLICY "anon_update_pet_stores" ON pet_stores FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_pet_stores" ON pet_stores;
CREATE POLICY "anon_delete_pet_stores" ON pet_stores FOR DELETE TO anon, authenticated USING (true);

-- ===== SPECIALTY_CARE =====
CREATE TABLE IF NOT EXISTS specialty_care (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  specialty text NOT NULL,
  address text,
  phone text,
  hours text,
  rating numeric,
  lat numeric,
  lng numeric
);
ALTER TABLE specialty_care ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "anon_select_specialty_care" ON specialty_care;
CREATE POLICY "anon_select_specialty_care" ON specialty_care FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_specialty_care" ON specialty_care;
CREATE POLICY "anon_insert_specialty_care" ON specialty_care FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_specialty_care" ON specialty_care;
CREATE POLICY "anon_update_specialty_care" ON specialty_care FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_specialty_care" ON specialty_care;
CREATE POLICY "anon_delete_specialty_care" ON specialty_care FOR DELETE TO anon, authenticated USING (true);

-- ===== FOOD_RATINGS =====
CREATE TABLE IF NOT EXISTS food_ratings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  species text NOT NULL,
  brand text NOT NULL,
  product text NOT NULL,
  type text,
  rating numeric NOT NULL DEFAULT 0,
  price text,
  ingredient_quality text,
  description text
);
CREATE INDEX IF NOT EXISTS food_ratings_by_species ON food_ratings (species);
ALTER TABLE food_ratings ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "anon_select_food_ratings" ON food_ratings;
CREATE POLICY "anon_select_food_ratings" ON food_ratings FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_food_ratings" ON food_ratings;
CREATE POLICY "anon_insert_food_ratings" ON food_ratings FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_food_ratings" ON food_ratings;
CREATE POLICY "anon_update_food_ratings" ON food_ratings FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_food_ratings" ON food_ratings;
CREATE POLICY "anon_delete_food_ratings" ON food_ratings FOR DELETE TO anon, authenticated USING (true);

-- ===== PRODUCT_RATINGS =====
CREATE TABLE IF NOT EXISTS product_ratings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  species text NOT NULL,
  category text NOT NULL,
  brand text NOT NULL,
  product text NOT NULL,
  rating numeric NOT NULL DEFAULT 0,
  price text,
  description text
);
CREATE INDEX IF NOT EXISTS product_ratings_by_species_category ON product_ratings (species, category);
ALTER TABLE product_ratings ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "anon_select_product_ratings" ON product_ratings;
CREATE POLICY "anon_select_product_ratings" ON product_ratings FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_product_ratings" ON product_ratings;
CREATE POLICY "anon_insert_product_ratings" ON product_ratings FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_product_ratings" ON product_ratings;
CREATE POLICY "anon_update_product_ratings" ON product_ratings FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_product_ratings" ON product_ratings;
CREATE POLICY "anon_delete_product_ratings" ON product_ratings FOR DELETE TO anon, authenticated USING (true);

-- ===== RECOMMENDATIONS =====
CREATE TABLE IF NOT EXISTS recommendations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  species text NOT NULL,
  category text NOT NULL,
  title text NOT NULL,
  content text NOT NULL,
  priority numeric DEFAULT 0
);
CREATE INDEX IF NOT EXISTS recommendations_by_species_category ON recommendations (species, category);
ALTER TABLE recommendations ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "anon_select_recommendations" ON recommendations;
CREATE POLICY "anon_select_recommendations" ON recommendations FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_recommendations" ON recommendations;
CREATE POLICY "anon_insert_recommendations" ON recommendations FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_recommendations" ON recommendations;
CREATE POLICY "anon_update_recommendations" ON recommendations FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_recommendations" ON recommendations;
CREATE POLICY "anon_delete_recommendations" ON recommendations FOR DELETE TO anon, authenticated USING (true);

-- ===== TREAT_RECOMMENDATIONS =====
CREATE TABLE IF NOT EXISTS treat_recommendations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  species text NOT NULL,
  treat text NOT NULL,
  brand text,
  rating numeric DEFAULT 0,
  ingredient_quality text,
  price text,
  description text,
  caution text
);
CREATE INDEX IF NOT EXISTS treat_recommendations_by_species ON treat_recommendations (species);
ALTER TABLE treat_recommendations ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "anon_select_treat_recommendations" ON treat_recommendations;
CREATE POLICY "anon_select_treat_recommendations" ON treat_recommendations FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_treat_recommendations" ON treat_recommendations;
CREATE POLICY "anon_insert_treat_recommendations" ON treat_recommendations FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_treat_recommendations" ON treat_recommendations;
CREATE POLICY "anon_update_treat_recommendations" ON treat_recommendations FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_treat_recommendations" ON treat_recommendations;
CREATE POLICY "anon_delete_treat_recommendations" ON treat_recommendations FOR DELETE TO anon, authenticated USING (true);

-- ===== PET_FRIENDLY_PLACES =====
CREATE TABLE IF NOT EXISTS pet_friendly_places (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  type text,
  address text,
  rating numeric,
  description text,
  lat numeric,
  lng numeric
);
ALTER TABLE pet_friendly_places ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "anon_select_pet_friendly_places" ON pet_friendly_places;
CREATE POLICY "anon_select_pet_friendly_places" ON pet_friendly_places FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_pet_friendly_places" ON pet_friendly_places;
CREATE POLICY "anon_insert_pet_friendly_places" ON pet_friendly_places FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_pet_friendly_places" ON pet_friendly_places;
CREATE POLICY "anon_update_pet_friendly_places" ON pet_friendly_places FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_pet_friendly_places" ON pet_friendly_places;
CREATE POLICY "anon_delete_pet_friendly_places" ON pet_friendly_places FOR DELETE TO anon, authenticated USING (true);

-- ===== LOST_PET_ALERTS =====
CREATE TABLE IF NOT EXISTS lost_pet_alerts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pet_id uuid REFERENCES pets(id) ON DELETE CASCADE,
  owner_id text NOT NULL DEFAULT 'default-user',
  last_seen_lat numeric,
  last_seen_lng numeric,
  last_seen_address text,
  notes text,
  active boolean NOT NULL DEFAULT true,
  created_at bigint NOT NULL DEFAULT (extract(epoch from now()) * 1000)::bigint
);
CREATE INDEX IF NOT EXISTS lost_pet_alerts_by_owner ON lost_pet_alerts (owner_id);
ALTER TABLE lost_pet_alerts ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "anon_select_lost_pet_alerts" ON lost_pet_alerts;
CREATE POLICY "anon_select_lost_pet_alerts" ON lost_pet_alerts FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_lost_pet_alerts" ON lost_pet_alerts;
CREATE POLICY "anon_insert_lost_pet_alerts" ON lost_pet_alerts FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_lost_pet_alerts" ON lost_pet_alerts;
CREATE POLICY "anon_update_lost_pet_alerts" ON lost_pet_alerts FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_lost_pet_alerts" ON lost_pet_alerts;
CREATE POLICY "anon_delete_lost_pet_alerts" ON lost_pet_alerts FOR DELETE TO anon, authenticated USING (true);

-- ===== SHARE_CODES =====
CREATE TABLE IF NOT EXISTS share_codes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  owner_id text NOT NULL DEFAULT 'default-user',
  redeemed boolean NOT NULL DEFAULT false,
  created_at bigint NOT NULL DEFAULT (extract(epoch from now()) * 1000)::bigint
);
CREATE INDEX IF NOT EXISTS share_codes_by_code ON share_codes (code);
ALTER TABLE share_codes ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "anon_select_share_codes" ON share_codes;
CREATE POLICY "anon_select_share_codes" ON share_codes FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_share_codes" ON share_codes;
CREATE POLICY "anon_insert_share_codes" ON share_codes FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_share_codes" ON share_codes;
CREATE POLICY "anon_update_share_codes" ON share_codes FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_share_codes" ON share_codes;
CREATE POLICY "anon_delete_share_codes" ON share_codes FOR DELETE TO anon, authenticated USING (true);
