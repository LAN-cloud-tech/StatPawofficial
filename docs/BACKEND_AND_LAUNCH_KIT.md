# PetKind — Supabase Backend, Arena & Pomelli Launch Kit

## 1. Selected Free Backend: Supabase (`https://supabase.com/`)

After comparing **Supabase**, **Convex**, **Appwrite**, and **PocketBase**, **Supabase** provides the highest overall usefulness and functionality for PetKind on a **$0/month** starter plan:

- **Postgres + `pgvector`:** Stores structured pet profiles, custom animal fields, AVMA reminder schedules, and vector embeddings for **Sparky's continuous knowledge feed** in one database.
- **Auth & Row-Level Security (RLS):** 50,000 monthly active users free, protecting household pet records and `$5 one-time` PetKind Plus entitlements.
- **File Storage:** 1 GB free for pet photos, custom animal habitat images, and clinic intake packets.
- **Edge Functions & `pg_cron`:** 500,000 Edge Function invocations/month + scheduled Postgres cron jobs to run all **8 autonomous agents**.
- **Realtime & Unlimited API Requests:** 2M Realtime messages/month + unlimited REST/GraphQL API calls.
- **Native Arena AI Integration:** Arena (`https://arena.ai/`) connects directly to Supabase for rapid feature generation and schema iteration.
- **Important Free-Tier Note:** Free Supabase projects pause after 7 days of zero API activity. Once PetKind has daily active users (or scheduled agent pings), it stays awake; upgrade to Pro ($25/mo) before App Store public launch for automatic daily backups and no inactivity pause.

---

## 2. Ready-to-Run Supabase SQL Schema (`schema.sql`)

Paste this into **Supabase Dashboard → SQL Editor** after creating your free project:

```sql
-- Enable pgvector for Sparky's continuous knowledge feed
create extension if not exists vector;

-- 1. User Entitlements (Free Dog/Cat forever; $5 one-time PetKind Plus)
create table public.user_entitlements (
  user_id uuid primary key references auth.users(id) on delete cascade,
  has_petkind_plus boolean not null default false,
  stripe_payment_intent_id text,
  unlocked_at timestamptz
);

-- 2. Pet Profiles & Custom Animals
create table public.pets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  species text not null, -- 'dog', 'cat', or exotic/custom species
  is_free_species boolean generated always as (lower(species) in ('dog', 'cat')) stored,
  breed_or_morph text,
  weight_lbs numeric(6,2),
  age_years numeric(4,1),
  diet_notes text,
  habitat_notes text, -- temp, humidity, UVB, substrate for custom/exotic pets
  photo_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3. Medication & Vaccination Reminders (AVMA-aligned)
create table public.vet_reminders (
  id uuid primary key default gen_random_uuid(),
  pet_id uuid not null references public.pets(id) on delete cascade,
  title text not null,
  category text not null check (category in ('vaccine', 'medication', 'preventative', 'checkup')),
  due_date date not null,
  cadence_days integer,
  completed_at timestamptz,
  created_at timestamptz not null default now()
);

-- 4. Credited Nutrition & Safety Guides (AAFCO, WSAVA, ASPCA, AVMA, ARAV)
create table public.nutrition_guides (
  id uuid primary key default gen_random_uuid(),
  species text not null,
  topic text not null,
  safety_level text not null check (safety_level in ('safe', 'caution', 'toxic')),
  summary text not null,
  source_credit text not null, -- e.g. 'ASPCA Animal Poison Control'
  verified_at timestamptz not null default now()
);

-- 5. Sparky Continuous Knowledge Feed (Vector Retrieval)
create table public.sparky_knowledge_chunks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade, -- null = global vet guide
  pet_id uuid references public.pets(id) on delete cascade,
  content text not null,
  source_label text not null,
  embedding vector(1536),
  updated_at timestamptz not null default now()
);

-- 6. Autonomous Agent Audit Logs
create table public.agent_audit_logs (
  id bigint generated always as identity primary key,
  agent_name text not null,
  status text not null check (status in ('ok', 'fixed', 'flagged')),
  summary text not null,
  ran_at timestamptz not null default now()
);

-- Enable Row-Level Security
alter table public.user_entitlements enable row level security;
alter table public.pets enable row level security;
alter table public.vet_reminders enable row level security;
alter table public.sparky_knowledge_chunks enable row level security;

create policy "Users manage own entitlements" on public.user_entitlements
  for all using (auth.uid() = user_id);
create policy "Users manage own pets" on public.pets
  for all using (auth.uid() = user_id);
create policy "Users manage own reminders" on public.vet_reminders
  for all using (pet_id in (select id from public.pets where user_id = auth.uid()));
create policy "Users read global or own Sparky chunks" on public.sparky_knowledge_chunks
  for select using (user_id is null or auth.uid() = user_id);
```

### Scheduled Agent Cron Jobs (`pg_cron` + Edge Functions)
- **Agent 1 (QA & Mistake-Fix):** Every 15 minutes (`*/15 * * * *`) — validates toxic-food flags, units, and tier gating.
- **Agent 2 (Sparky Knowledge Feed):** Postgres trigger on `pets`, `vet_reminders`, and `nutrition_guides` inserts/updates -> invokes `embed-sparky-context` Edge Function in real time.
- **Agents 3–8 (Vet Research, Continuous UX, Meds/Vaccines, ER Clinic Hours, Custom Species Templates, Multi-Pet Conflict):** Scheduled via `pg_cron` calling Supabase Edge Functions hourly/daily.

---

## 3. Arena AI (`https://arena.ai/`) Workflow & Prompt Pack

1. **Connect Supabase inside Arena:** In Arena (`https://arena.ai/`), link your new Supabase project so coding agents can read your schema and generate matching TypeScript/Edge Function code.
2. **Benchmark Sparky's Veterinary Accuracy (Side-by-Side Mode):**
   > *"You are Sparky, PetKind's calm pet-care assistant. A user owns a 14-week Golden Retriever (free tier) and a Bearded Dragon ($5 one-time Plus). They ask: 'Can my dog eat a grape that fell near my dragon's enclosure?' Cite ASPCA Animal Poison Control, give clear emergency steps, and note any multi-pet enclosure risks."*
3. **Generate Edge Functions (Agent Mode):**
   > *"Write a Supabase Edge Function in TypeScript (`qa-mistake-audit`) that scans `nutrition_guides` and `pets`, verifies toxic items (grapes, xylitol, lilies, onions) are never marked `safe`, and logs results to `agent_audit_logs`."*

---

## 4. Google Labs Pomelli (`https://labs.google.com/pomelli/about/`) Ad & Brand Brief

Paste this into **Pomelli → Business DNA** along with `images/petkind_logo.jpg`:

- **Brand Name:** PetKind
- **Tagline:** Calm, vet-credited care for every pet you love.
- **Visual Identity:** Warm linen ground (`#FAF6F1`), terracotta primary (`#A83B18`), deep sage accent (`#2F5E5B`), clean editorial typography (`Alatsi` + `Instrument Sans`). Authentic, warm, non-AI-looking photography.
- **Pricing Hook:** Free forever for dogs and cats. **$5 one-time** unlocks unlimited exotic & custom animals plus every extra tool—no subscriptions.
- **3 Launch Ad Campaigns to Generate in Pomelli:**
  1. **No-Subscription Relief:** *"Tired of $10/month pet apps? PetKind is free forever for dogs & cats—and just $5 one-time for every exotic or custom pet."*
  2. **Exotic & Custom Pet Owners:** *"From Bearded Dragons to Axolotls—build custom habitat & diet profiles in seconds, backed by ARAV/AEMV & ASPCA research."*
  3. **1-Tap Emergency Peace of Mind:** *"Nearest 24/7 & exotic vets, drive times, and offline ASPCA poison alerts—always one tap away."*

---

## 5. Napkin AI & Adobe Firefly Image Generation Prompts

- **Napkin AI (`https://www.napkin.ai/`):** Paste PetKind's Emergency Triage steps or Multi-Pet Household Conflict rules into Napkin to export clean, editable SVG/PNG flowcharts styled in `#FAF6F1`, `#A83B18`, and `#2F5E5B`.
- **Adobe Firefly (`https://www.adobe.com/products/firefly.html`):** Use these commercially safe prompts for new species cards and social ads:
  - *Exotic & Custom Species:* `"Natural daylight editorial photo of a healthy leopard gecko in a clean bioactive terrarium with warm slate basking rock, shallow depth of field, warm linen tones, no AI artifacts"`
  - *Ad Hero:* `"Warm candid morning window-light photo of a golden retriever and tabby cat resting calmly beside a ceramic water bowl on oak wood, soft natural tones"`

---

## 6. Connect Project `ocbwsdhpccpeovhpnqus` & Override GitHub

Run these commands locally after downloading/exporting the workspace:

```bash
# 1. Link your Supabase project (ocbwsdhpccpeovhpnqus)
npx supabase login
npx supabase link --project-ref ocbwsdhpccpeovhpnqus

# 2. Deploy all three TypeScript Edge Functions (included in supabase/functions/)
npx supabase functions deploy qa-mistake-audit --project-ref ocbwsdhpccpeovhpnqus
npx supabase functions deploy embed-sparky-context --project-ref ocbwsdhpccpeovhpnqus
npx supabase functions deploy autonomous-brain --project-ref ocbwsdhpccpeovhpnqus

# 3. Override your GitHub repository with the updated PetKind workspace
git add .
git commit -m "PetKind: complete UI, 8-agent specs, species illustrations, Supabase schema & autonomous-brain"
git push --force-with-lease origin main
```

> **Unified Brain Loop:** `autonomous-brain` (`supabase/functions/autonomous-brain/index.ts`) runs on a `pg_cron` schedule to coordinate QA audits, upcoming vet/medication reminders, multi-species household conflict checks, and custom species template promotion—while returning linked service endpoints for **Arena AI**, **Pomelli**, **Napkin AI**, and **Adobe Firefly**.

---

## 7. TypeScript Edge Function Code (`supabase/functions/`)

### A. `supabase/functions/qa-mistake-audit/index.ts` (Agent 1: QA & Mistake-Fix)

```typescript
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const TOXIC_KEYWORDS = ["grape", "raisin", "xylitol", "onion", "lily", "lilies", "chocolate", "garlic"];

Deno.serve(async () => {
  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
  );

  const { data: guides, error } = await supabase
    .from("nutrition_guides")
    .select("id, species, topic, safety_level");

  if (error) {
    return new Response(JSON.stringify({ error: error.message }), { status: 500 });
  }

  let fixedCount = 0;
  for (const guide of guides ?? []) {
    const topicLower = guide.topic.toLowerCase();
    const isKnownToxin = TOXIC_KEYWORDS.some((kw) => topicLower.includes(kw));
    if (isKnownToxin && guide.safety_level !== "toxic") {
      await supabase
        .from("nutrition_guides")
        .update({ safety_level: "toxic" })
        .eq("id", guide.id);
      fixedCount++;
    }
  }

  const status = fixedCount > 0 ? "fixed" : "ok";
  const summary = fixedCount > 0
    ? `Auto-corrected ${fixedCount} toxic-food classification(s).`
    : `Audited ${guides?.length ?? 0} nutrition guides with 0 issues.`;

  await supabase.from("agent_audit_logs").insert({
    agent_name: "qa-mistake-audit",
    status,
    summary,
  });

  return new Response(JSON.stringify({ status, summary }), {
    headers: { "Content-Type": "application/json" },
  });
});
```

### B. `supabase/functions/embed-sparky-context/index.ts` (Agent 2: Sparky Knowledge Feed)

```typescript
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

Deno.serve(async (req) => {
  const payload = await req.json();
  const pet = payload.record ?? payload;

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
  );

  const summaryText = [
    `Pet: ${pet.name} (${pet.species})`,
    pet.breed_or_morph ? `Breed/Morph: ${pet.breed_or_morph}` : null,
    pet.weight_lbs ? `Weight: ${pet.weight_lbs} lbs` : null,
    pet.diet_notes ? `Diet: ${pet.diet_notes}` : null,
    pet.habitat_notes ? `Habitat: ${pet.habitat_notes}` : null,
  ].filter(Boolean).join(" | ");

  const { error } = await supabase.from("sparky_knowledge_chunks").upsert({
    user_id: pet.user_id,
    pet_id: pet.id,
    content: summaryText,
    source_label: `Pet Profile: ${pet.name}`,
    updated_at: new Date().toISOString(),
  });

  if (error) {
    return new Response(JSON.stringify({ error: error.message }), { status: 500 });
  }

  await supabase.from("agent_audit_logs").insert({
    agent_name: "embed-sparky-context",
    status: "ok",
    summary: `Indexed ${pet.name} (${pet.species}) into Sparky knowledge feed.`,
  });

  return new Response(JSON.stringify({ indexed: pet.id, summaryText }), {
    headers: { "Content-Type": "application/json" },
  });
});
```

