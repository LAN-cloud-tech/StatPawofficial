# PetKind (formerly StatPaw)

Multi-species pet care, nutrition, and veterinary triage platform powered by **Supabase** (`ocbwsdhpccpeovhpnqus`), **Google AI Studio (`gemini-embedding-001`)**, and **8 Autonomous Agents**.

## What's Included
- **Design System & UI (`DESIGN.md`, `tailwind.config.js`, `components/`, `screens/`):** Mobile & Desktop screens for Home, Add Pet & Custom Animal, Nutrition & Care, Ask Sparky AI, Emergency Triage, Vet Summary, and Autonomous Agent Ops.
- **Supabase Backend (`supabase/functions/`):**
  - `qa-mistake-audit`: Validates ASPCA 2025 toxins, units, and credible source attributions.
  - `embed-sparky-context`: Computes WSAVA RER (`70 * kg^0.75`) and generates 1536-dim `gemini-embedding-001` vectors for Sparky's RAG feed.
  - `autonomous-brain`: Orchestrates all 8 agents and logs cycles to `agent_audit_logs`.
- **Preserved PWA & Utilities (`public/`, `src/lib/`):** Offline-first Service Worker (`sw.js`), PWA manifest, and breed/haptic/image-compression helpers.
- **Automated Brain Cron (`.github/workflows/autonomous-brain-cron.yml`):** Pings `autonomous-brain` every 6 hours to run QA/adherence checks and keep the free Supabase project active.
