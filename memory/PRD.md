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

## Implemented (2026-06 — rebuild)
- ✅ Google login (Emergent OAuth), session tokens in expo-secure-store
- ✅ Home dashboard: greeting, stats (pets/overdue/due-soon), pet cards with 6 quick-action loggers (Feed/Walk/Play/Water/Litter/Clean) + overdue dots + "time ago", add-pet FAB, premium upsell
- ✅ Add Pet screen (species grid w/ premium locks, form, free-tier enforcement)
- ✅ Pet Detail: hero image, vitals, tabbed Health (weight LineChart)/Meds (+interaction checker)/Vet (appointments)/Training (progress bars), share health summary, delete pet
- ✅ Sparky AI chat: streaming responses (gpt-5.5), suggestion chips, persistent history
- ✅ Explore: category-filtered care guides w/ premium-locked content + reader modal
- ✅ Profile: user info, premium badge, upgrade CTA, sign out
- ✅ Paywall + Stripe checkout ($5) + payment-success polling; premium unlocks unlimited pets & all species
- ✅ Backend tested 15/15 (bidirectional med-interaction bug fixed)

## Backlog / Remaining
- P1: Voice logging (mic) for activities; local push notifications for overdue reminders (requires native build)
- P1: Photo upload for pets (image picker → base64)
- P2: Streaks/achievement badges & weekly digest on home; multi-pet horizontal selector
- P2: Editable pet profile fields (microchip/insurance/allergies/emergency)

## Next Tasks
- Frontend E2E validation once a real Google account is available; add pet photo upload; add reminder notifications.
