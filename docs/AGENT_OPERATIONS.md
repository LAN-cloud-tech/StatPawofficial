# PetKind Autonomous Agent Architecture & Credited Knowledge Runbook

This runbook defines the **8 autonomous background agents** and **3-phase AI safety architecture** for **PetKind** across mobile, desktop, and Supabase (`ocbwsdhpccpeovhpnqus`). Every rule is backed by credited veterinary and health-tech sources.

---

## Credited Knowledge Foundations

1. **WSAVA Global Nutrition Guidelines (`wsava.org`):**
   - Resting Energy Requirement: `RER = 70 × (ideal_weight_kg ^ 0.75)`
   - Life-stage/activity multipliers: `1.2` (calm neutered adult), `1.4–1.6` (active adult), `2.0–3.0` (puppy/kitten or athletic).
   - Treats must stay **<10%** of daily calories; Body Condition Score (BCS) target `4–5 / 9`.
2. **AAHA / AVMA Preventive Healthcare & Vaccination Guidelines (`aaha.org`, `avma.org`):**
   - Initial puppy/kitten vaccine series spaced **3–4 weeks apart**; if **>6 weeks** elapses between doses, guidelines recommend repeating the series. Full immunity develops **2–3 weeks** after the final dose.
   - Annual wellness exams, VOHC dental care, and year-round parasite prevention.
3. **ASPCA Animal Poison Control Center — Top 10 Pet Toxins (`aspca.org`, `aspcapro.org` 2025):**
   - Over-the-counter items (`16.9%`, including topical creams), Food & drink (`16.4%` — grapes/raisins, xylitol, onions/garlic), Human prescription meds (cardiac, antidepressants, ADHD), Chocolate (`13.6%`), Flavored veterinary soft chews (`9.1%`), Plants/fungi (`7.5%` — e.g. lilies in cats, sago palm), Rodenticides (`6.5%`), Household cleaners (`6.4%`), Insecticides (`3.8%`), Recreational drugs (`1.9%`).
   - 24/7 Hotline: **(888) 426-4435**.
4. **ARAV / AAV / AEMV Exotic Husbandry Standards:**
   - **ARAV** (Reptiles & Amphibians): Bearded Dragon, Leopard Gecko, Axolotl thermal/UVB/substrate rules.
   - **AAV** (Avian): Cockatiel `70%` pellets, fatal PTFE/non-stick fume & avocado warnings.
   - **AEMV** (Exotic Mammals): Rabbit hay ratios, Sugar Glider `2:1 Ca:P` nocturnal nectar diet.
5. **Built-In AI Safety & Pet App Maintenance Best Practices:**
   - **3-Phase RAG Guardrails:** (1) *Pre-deployment* benchmarking in Arena AI; (2) *Real-time* grounding strictly in `sparky_knowledge_chunks` + deterministic red-flag escalation to ER/ASPCA without delay; (3) *Post-deployment* audit logging & drift detection.
   - **App Reliability:** Offline-first emergency & poison cache, timezone-safe reminder scheduling, Row-Level Security (RLS), and Supabase keep-alive health checks.

---

## Divided Responsibilities Across All 8 Agents

### 1. QA & Mistake-Correction Agent (`qa-mistake-audit`)
- **Cadence:** Every 15 minutes (`*/15 * * * *`) + on any profile/guide write.
- **Refreshed Checks:**
  - Enforces **ASPCA 2025** toxin list (`grape`, `raisin`, `xylitol`, `onion`, `garlic`, `lily`, `chocolate`, `avocado`, `ptfe`, `rodenticide`, `sago palm`, `ibuprofen`, `acetaminophen`) never marked `safe`.
  - Validates **WSAVA** `RER` calorie ranges and measurement units (`kcal/day`, `ml/lb`, `°F`).
  - Confirms Free (`Dog`, `Cat`) vs. `$5 one-time Plus` (`Exotic`, `Custom`) tier gating.

### 2. Sparky Knowledge & RAG Safety Agent (`embed-sparky-context`)
- **Cadence:** Real-time trigger on `pets`, `vet_reminders`, and `nutrition_guides`.
- **Refreshed Pipeline:**
  - Computes baseline **WSAVA RER** (`70 × kg^0.75`) for dogs/cats and attaches it to each pet's retrieval chunk.
  - Enforces **3-Phase AI Guardrails**: grounds every Sparky reply in verified household records + credited sources, and triggers immediate ER/ASPCA escalation on red-flag symptoms.

### 3. Veterinary Research & Curation Agent
- **Cadence:** Weekly sync.
- **Refreshed Sources:** Maintains credited entries from **WSAVA**, **AAHA/AVMA**, **ASPCA (2025)**, **ARAV**, **AAV**, and **AEMV**—including Axolotl, Cockatiel, Leopard Gecko, and Sugar Glider.

### 4. Continuous UX & App Maintenance Agent
- **Cadence:** Daily audit.
- **Refreshed Focus:** Monitors offline-first ER cache freshness, Supabase free-tier activity (preventing 7-day pause), timezone-safe reminder math, and WCAG contrast/tap targets.

### 5. Medication & Vaccine Adherence Agent
- **Cadence:** Hourly check.
- **Refreshed Rules:** Applies **AAHA/AVMA** intervals—flags puppy/kitten booster gaps approaching **6 weeks** so owners don't have to restart the series, plus annual exams and parasite preventatives.

### 6. Emergency Clinic Availability Agent
- **Cadence:** Every 30 minutes.
- **Refreshed Focus:** Refreshes nearby 24/7 hospitals, holiday hours, drive times, and exotic-vet on-call status into the offline-first triage cache.

### 7. Custom Species Template Agent
- **Cadence:** Daily digest.
- **Refreshed Focus:** Detects recurring custom species entries (`>= 3` households) and drafts researched **ARAV/AAV/AEMV** 1-tap templates.

### 8. Multi-Pet Household Conflict Agent
- **Cadence:** On profile edit & daily brain cycle.
- **Refreshed Rules:** Cross-checks multi-species homes for cross-hazards: **Lilies** (fatal to cats), **PTFE/non-stick fumes & avocado** (fatal to birds), **grapes/xylitol/flavored soft chews** (dogs), and **loose gravel/sand** (axolotls/geckos).
