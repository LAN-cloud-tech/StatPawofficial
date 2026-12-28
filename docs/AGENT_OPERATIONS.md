# PetKind Autonomous Brain & Connected AI Architecture (v2)

This runbook defines PetKind's **approval-gated autonomous brain**, **10 specialized agents**, and **connected AI/app ecosystem** on Supabase (`ocbwsdhpccpeovhpnqus`).

---

## 1. Connected Services & What Each One Does

| Connection | Status | Role for You & PetKind |
| :--- | :--- | :--- |
| **Supabase (Postgres + `pgvector` + Edge Functions)** | **Live** | Stores all 6 tables (`pets`, `vet_reminders`, `nutrition_guides`, `sparky_knowledge_chunks`, `user_entitlements`, `agent_audit_logs`) with Row-Level Security and runs all 7 TypeScript Edge Functions. |
| **Google AI Studio (`gemini-embedding-001` & `gemini-3-flash-preview`)** | **Live** | Powers Sparky's `1536`-dimension RAG vector search and live veterinary-grounded chat & Vision replies with deterministic ER escalation. |
| **Stripe (`stripe-entitlements`)** | **Live** | Creates `$5` one-time PetKind Plus checkouts and unlocks `user_entitlements` automatically on `checkout.session.completed` (with anonymous UUID auto-provisioning). |
| **OneSignal (`Pet Kind App`)** | **Live** | Sends push notifications from Agent 5 when AAHA/AVMA vaccines or medications are due within 7 days. |
| **OpenStreetMap Overpass + Nominatim (`vet-clinic-finder`)** | **Live** | Free, zero-key live lookup of nearby veterinary clinics and 24/7 hospitals for Agent 6 and Emergency Triage (with 5-min client cache). |
| **GitHub (`LAN-cloud-tech/StatPawofficial`)** | **Live** | Holds the complete PetKind codebase and runs a 6-hour GitHub Actions cron to trigger `autonomous-brain` and keep Supabase active. |
| **Sentry / PostHog / Resend** | **Optional** | Add `SENTRY_DSN`, `POSTHOG_API_KEY`, or `RESEND_API_KEY` in Supabase Secrets to enable error telemetry, UX funnels, and email reminders. |

---

## 2. Approval-Gated Autonomous Action Model (10 Agents)

1. **Auto-Executed Safe Maintenance:**
   - **Agent 1 (`qa-mistake-audit`):** Enforces **ASPCA 2025** toxin rules (`grape`, `raisin`, `xylitol`, `onion`, `garlic`, `lily`, `chocolate`, `avocado`, `ptfe`, `rodenticide`, `sago palm`) and source credits.
   - **Agent 2 (`embed-sparky-context` + Gemini):** Computes **WSAVA RER** (`70 × kg^0.75`) and auto-backfills any missing `1536`-dim vectors in `sparky_knowledge_chunks`.
   - **Agent 3, 4 & 6:** Audits species guide coverage, keeps Supabase active on the 6-hour cron, and verifies OpenStreetMap Overpass + offline ER cache health.
   - **Agent 10 (`ui-experience-improver`):** Audits UI fluidity, active-pet continuity, progressive loading, and mobile/desktop parity across all 14 screens.
2. **Queued for Your Approval (`pending_approval` — Stopped Until You Approve):**
   - **Agent 9 (`improvement-scout-relay`):** Continuously discovers UI, veterinary, and performance improvements and **relays tasks to specialist agents** (`ui-experience-improver`, `qa-mistake-audit`, etc.)—paused at the Approval Gate until you click **Approve & Relay** or **Hold**.
   - **Agent 5 (Push/Email):** Queues/dispatches OneSignal/Resend notifications for due AAHA/AVMA reminders.
   - **Agent 7 (Template Promotion):** Proposes promoting recurring custom species (`>= 3` households) into 1-tap **ARAV/AAV/AEMV** templates.
   - **Agent 8 (Multi-Pet Conflicts):** Flags cross-species household hazards (lilies for cats, PTFE/avocado for birds, xylitol/grapes for dogs, gravel for axolotls).

---

## 3. Credited Veterinary & AI Safety Foundations
- **WSAVA Global Nutrition Guidelines:** `RER = 70 × (ideal_weight_kg ^ 0.75)`, treats `<10%` of daily calories, BCS `4–5 / 9`.
- **AAHA / AVMA Preventive Guidelines:** Initial puppy/kitten series `3–4 weeks` apart; repeat if `>6 weeks` elapses; full immunity `2–3 weeks` after final dose.
- **ASPCA Animal Poison Control (2025):** Top 10 toxins + 24/7 hotline `(888) 426-4435`.
- **ARAV / AAV / AEMV:** Exotic reptile, amphibian, avian, and small mammal husbandry standards.
- **3-Phase AI Safety Guardrails:** Pre-deployment benchmarking, real-time RAG grounding + deterministic ER escalation, and post-deployment audit logging.
