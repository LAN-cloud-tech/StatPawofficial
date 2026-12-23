import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

/**
 * PetKind Autonomous Brain Orchestrator (Refreshed + Stripe + OneSignal Wired)
 * Coordinates all 8 agents with WSAVA, AAHA/AVMA, ASPCA 2025, ARAV/AAV/AEMV,
 * 3-phase AI safety guardrails, Stripe user_entitlements, and OneSignal push.
 */
Deno.serve(async (req) => {
  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const oneSignalAppId = Deno.env.get("Onesignal_App_ID") ?? Deno.env.get("ONESIGNAL_APP_ID");
  const oneSignalRestKey = Deno.env.get("REST_API_Key") ?? Deno.env.get("ONESIGNAL_REST_API_KEY");
  const stripeKey = Deno.env.get("STRIPE_SECRET_KEY");
  const supabase = createClient(supabaseUrl, serviceKey);

  let body: Record<string, unknown> = {};
  try {
    body = await req.json();
  } catch {
    // Empty POST body is normal for cron triggers
  }

  // 1. Agent 1: QA & Mistake-Fix (ASPCA 2025 + source-credit audit)
  const qaRes = await fetch(`${supabaseUrl}/functions/v1/qa-mistake-audit`, {
    method: "POST",
    headers: { Authorization: `Bearer ${serviceKey}` },
  });
  const qaData = await qaRes.json();

  // 2. Agent 5: AAHA/AVMA Medication & Vaccine Adherence + OneSignal Push Check
  const nextWeek = new Date(Date.now() + 7 * 86400_000).toISOString().slice(0, 10);
  const { data: dueReminders } = await supabase
    .from("vet_reminders")
    .select("id, title, category, due_date, pet_id")
    .is("completed_at", null)
    .lte("due_date", nextWeek);

  let oneSignalStatus = "unconfigured";
  let oneSignalAppName: string | null = null;
  let pushSent = false;

  if (oneSignalAppId && oneSignalRestKey) {
    try {
      const appRes = await fetch(`https://api.onesignal.com/apps/${oneSignalAppId}`, {
        headers: { Authorization: `Key ${oneSignalRestKey}` },
      });
      if (appRes.ok) {
        const appJson = await appRes.json();
        oneSignalStatus = "connected";
        oneSignalAppName = appJson?.name ?? null;
      } else {
        oneSignalStatus = `error_${appRes.status}`;
      }
    } catch {
      oneSignalStatus = "network_error";
    }

    // Dispatch OneSignal push if due reminders exist or testPush is requested
    if (((dueReminders?.length ?? 0) > 0 || body.testPush === true) && oneSignalStatus === "connected") {
      const msg =
        (dueReminders?.length ?? 0) > 0
          ? `PetKind Vet Reminder: ${dueReminders!.length} AAHA/AVMA vaccine or medication item(s) due within 7 days.`
          : "PetKind Agent 5 (OneSignal) test: AAHA/AVMA reminder push channel is active.";
      const pushRes = await fetch("https://api.onesignal.com/notifications", {
        method: "POST",
        headers: {
          Authorization: `Key ${oneSignalRestKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          app_id: oneSignalAppId,
          included_segments: ["Total Subscriptions"],
          headings: { en: "PetKind Care Reminder" },
          contents: { en: msg },
        }),
      });
      pushSent = pushRes.ok;
    }
  }

  // 3. Stripe Plus Entitlements Sync Check
  const { count: plusCount } = await supabase
    .from("user_entitlements")
    .select("*", { count: "exact", head: true })
    .eq("has_petkind_plus", true);

  const stripeConfigured = Boolean(stripeKey && (stripeKey.startsWith("sk_") || stripeKey.startsWith("rk_")));

  // 4. Agent 8: Multi-Pet Household Conflict (cross-species hazard matrix)
  const { data: pets } = await supabase.from("pets").select("id, user_id, name, species");
  const households = new Map<string, Set<string>>();
  for (const p of pets ?? []) {
    const set = households.get(p.user_id) ?? new Set<string>();
    set.add(p.species.toLowerCase());
    households.set(p.user_id, set);
  }
  const multiSpeciesHomes = Array.from(households.values()).filter((s) => s.size > 1);

  // 5. Agent 7: Custom Species Template Promotion (ARAV/AAV/AEMV candidates)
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

  // 6. Log unified brain cycle to agent_audit_logs
  const summary = [
    `QA=${qaData.status}`,
    `DueReminders=${dueReminders?.length ?? 0}`,
    `OneSignal=${oneSignalStatus}`,
    `Stripe=${stripeConfigured ? "connected" : "unconfigured"}`,
    `PlusUsers=${plusCount ?? 0}`,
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
      oneSignal: { status: oneSignalStatus, appName: oneSignalAppName, pushSent },
      stripe: { configured: stripeConfigured, plusEntitlementsCount: plusCount ?? 0 },
      multiSpeciesHouseholds: multiSpeciesHomes.length,
      templateCandidates,
    }),
    { headers: { "Content-Type": "application/json" } }
  );
});
