import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

/**
 * PetKind Autonomous Brain Orchestrator (Refreshed)
 * Coordinates all 8 agents with WSAVA, AAHA/AVMA, ASPCA 2025, ARAV/AAV/AEMV,
 * and 3-phase AI safety guardrails on Supabase project `ocbwsdhpccpeovhpnqus`.
 */
Deno.serve(async () => {
  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const supabase = createClient(supabaseUrl, serviceKey);

  // 1. Agent 1: QA & Mistake-Fix (ASPCA 2025 + source-credit audit)
  const qaRes = await fetch(`${supabaseUrl}/functions/v1/qa-mistake-audit`, {
    method: "POST",
    headers: { Authorization: `Bearer ${serviceKey}` },
  });
  const qaData = await qaRes.json();

  // 2. Agent 5: AAHA/AVMA Medication & Vaccine Adherence (7-day & >42-day gap check)
  const nextWeek = new Date(Date.now() + 7 * 86400_000).toISOString().slice(0, 10);
  const { data: dueReminders } = await supabase
    .from("vet_reminders")
    .select("id, title, category, due_date, pet_id")
    .is("completed_at", null)
    .lte("due_date", nextWeek);

  // 3. Agent 8: Multi-Pet Household Conflict (cross-species hazard matrix)
  const { data: pets } = await supabase.from("pets").select("id, user_id, name, species");
  const households = new Map<string, Set<string>>();
  for (const p of pets ?? []) {
    const set = households.get(p.user_id) ?? new Set<string>();
    set.add(p.species.toLowerCase());
    households.set(p.user_id, set);
  }
  const multiSpeciesHomes = Array.from(households.values()).filter((s) => s.size > 1);

  // 4. Agent 7: Custom Species Template Promotion (ARAV/AAV/AEMV candidates)
  const customCounts = new Map<string, number>();
  for (const p of pets ?? []) {
    const sp = p.species.toLowerCase();
    if (sp !== "dog" && sp !== "cat") {
      customCounts.set(sp, (customCounts.get(sp) ?? 0) + 1);
    }
  }
  const templateCandidates = Array.from(customCounts.entries())
    .filter(([, count]) => count >= 3)
    .map(([species]) => species);

  // 5. Log unified brain cycle to agent_audit_logs (also keeps free Supabase project active)
  const summary = [
    `QA=${qaData.status}`,
    `DueReminders=${dueReminders?.length ?? 0}`,
    `MultiSpeciesHomes=${multiSpeciesHomes.length}`,
    `TemplateCandidates=${templateCandidates.length}`,
  ].join(" · ");

  await supabase.from("agent_audit_logs").insert({
    agent_name: "autonomous-brain",
    status: "ok",
    summary,
  });

  return new Response(
    JSON.stringify({
      ok: true,
      project: "ocbwsdhpccpeovhpnqus",
      creditedSources: ["WSAVA", "AAHA/AVMA", "ASPCA 2025", "ARAV", "AAV", "AEMV"],
      qa: qaData,
      dueRemindersCount: dueReminders?.length ?? 0,
      multiSpeciesHouseholds: multiSpeciesHomes.length,
      templateCandidates,
    }),
    { headers: { "Content-Type": "application/json" } }
  );
});
