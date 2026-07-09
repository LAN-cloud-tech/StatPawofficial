# StatPaw — Product Requirements Document

## Original Problem Statement
Rebuild the StatPaw app (originally a Supabase web/PWA at github.com/LAN-cloud-tech/StatPawofficial) from the ground up as a **native Expo mobile app**, upgrading where possible.

## Architecture
- **Frontend:** Expo (React Native) + expo-router, custom Fredoka/Nunito fonts, coral "Tactile/Playful" design system.
- **Backend:** FastAPI (single `server.py`, all routes `/api`-prefixed) + MongoDB (motor).
- **Integrations:** Emergent-managed Google OAuth (auth), OpenAI **gpt-5.5** via Emergent LLM key (Sparky AI), **Stripe** one-time $5 payment (Emergent test proxy).

## User Persona
Pet owners who want one loving home to track daily care (feeding, walks, play, cleaning), health (weight, meds, vet visits), training, and get AI care advice.

## Core Requirements (static)
- Multi-pet profiles, activity logging with overdue tracking, weight history, medications + interaction checker, appointments, training progress, AI assistant, explore knowledge base, premium upgrade.

## Implemented (2026-06 — rebuild + overhaul)
- ✅ Google login (Emergent OAuth), session tokens in expo-secure-store
- ✅ Home dashboard: greeting, stats, pet cards w/ 6 quick-action loggers + overdue dots + "time ago", add-pet FAB, premium upsell
- ✅ Gamification (Home): 🔥 streak counter, achievement badges, weekly digest — via GET /api/stats
- ✅ Multi-pet horizontal selector (scroll-to-pet)
- ✅ Add Pet: photo upload (image picker + permission handling), species grid w/ premium locks, free-tier enforcement
- ✅ Pet Detail: hero + change-photo, editable profile modal (breed/age/gender/microchip/allergies/insurance/emergency), vitals, tabs Health(weight chart + Recent Activity timeline)/Meds(+interaction checker)/Vet/Training, share summary, delete
- ✅ Sparky AI chat: streaming gpt-5.5, suggestion chips, persistent history
- ✅ Explore: category-filtered guides + premium locks + reader modal
- ✅ Profile: user info, premium badge, upgrade CTA, sign out
- ✅ Paywall + Stripe $5 checkout + payment-success polling; premium unlocks unlimited pets & all species
- ✅ Backend tested 21/21 (bidirectional med checker; expo-image-picker Metro 500 fixed)

## Backlog / Remaining
- P1: Voice logging (mic) for activities; local push notifications for overdue reminders (requires native build)
- P2: Split server.py into routers; PetUpdate Pydantic model; move photos to object storage/GridFS; stats via aggregation pipeline

## Next Tasks
- Frontend E2E validation once a real Google account is available; add pet photo upload; add reminder notifications.
