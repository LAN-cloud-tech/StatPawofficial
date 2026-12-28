import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

// Credited: ASPCA Animal Poison Control (2025 Top Toxins) + AAV/ARAV hazards
const TOXIC_KEYWORDS = [
  "grape",
  "raisin",
  "xylitol",
  "birch sugar",
  "onion",
  "garlic",
  "lily",
  "lilies",
  "chocolate",
  "avocado",
  "ptfe",
  "teflon",
  "rodenticide",
  "sago palm",
  "ibuprofen",
  "acetaminophen",
  "poinsettia",
  "mistletoe",
  "holly",
  "amaryllis",
  "antifreeze",
  "ethylene glycol",
];

Deno.serve(async () => {
  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
  );

  const { data: guides, error } = await supabase
    .from("nutrition_guides")
    .select("id, species, topic, safety_level, source_credit");

  if (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }

  let fixedCount = 0;
  let missingCreditCount = 0;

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
    if (!guide.source_credit || guide.source_credit.trim().length < 3) {
      missingCreditCount++;
    }
  }

  const status = fixedCount > 0 ? "fixed" : missingCreditCount > 0 ? "flagged" : "ok";
  const summary = [
    `Audited ${guides?.length ?? 0} guides (ASPCA 2025 + ARAV/AAV).`,
    fixedCount > 0 ? `Auto-corrected ${fixedCount} toxin(s).` : "0 toxin errors.",
    missingCreditCount > 0 ? `${missingCreditCount} missing source credit.` : "All credited.",
  ].join(" ");

  await supabase.from("agent_audit_logs").insert({
    agent_name: "qa-mistake-audit",
    status,
    summary,
  });

  return new Response(JSON.stringify({ status, summary }), {
    headers: { "Content-Type": "application/json" },
  });
});
