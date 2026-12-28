import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

// Credited: WSAVA Global Nutrition Guidelines (RER = 70 * weight_kg^0.75)
function computeWsavaRerKcal(weightLbs?: number | null): number | null {
  if (!weightLbs || weightLbs <= 0) return null;
  const weightKg = weightLbs * 0.45359237;
  return Math.round(70 * Math.pow(weightKg, 0.75));
}

Deno.serve(async (req) => {
  const payload = await req.json();
  const pet = payload.record ?? payload;

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
  );

  const sp = (pet.species ?? "").toLowerCase();
  const isDogOrCat = sp === "dog" || sp === "cat";
  const rerKcal = isDogOrCat ? computeWsavaRerKcal(pet.weight_lbs) : null;

  const summaryText = [
    `Pet: ${pet.name} (${pet.species})`,
    pet.breed_or_morph ? `Breed/Morph: ${pet.breed_or_morph}` : null,
    pet.weight_lbs ? `Weight: ${pet.weight_lbs} lbs` : null,
    rerKcal ? `WSAVA RER: ~${rerKcal} kcal/day (treats <10%)` : null,
    pet.diet_notes ? `Diet: ${pet.diet_notes}` : null,
    pet.habitat_notes ? `Habitat: ${pet.habitat_notes}` : null,
  ]
    .filter(Boolean)
    .join(" | ");

  const geminiKey = Deno.env.get("GEMINI_API_KEY");
  let embedding: number[] | null = null;
  if (geminiKey) {
    const embRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-embedding-001:embedContent?key=${geminiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "models/gemini-embedding-001",
          content: { parts: [{ text: summaryText }] },
          outputDimensionality: 1536,
        }),
      }
    );
    if (embRes.ok) {
      const embJson = await embRes.json();
      embedding = embJson?.embedding?.values ?? null;
    }
  }

  const uuidRe = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  const validUserId = pet.user_id && uuidRe.test(String(pet.user_id)) ? String(pet.user_id) : null;
  let validPetId: string | null = null;
  if (pet.id && uuidRe.test(String(pet.id))) {
    const { data: existingPet } = await supabase.from("pets").select("id").eq("id", pet.id).maybeSingle();
    if (existingPet?.id) validPetId = existingPet.id;
  }

  const { error } = await supabase.from("sparky_knowledge_chunks").upsert({
    user_id: validUserId,
    pet_id: validPetId,
    content: summaryText,
    source_label: `Pet Profile: ${pet.name ?? "Custom"}`,
    ...(embedding ? { embedding } : {}),
    updated_at: new Date().toISOString(),
  });

  if (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }

  await supabase.from("agent_audit_logs").insert({
    agent_name: "embed-sparky-context",
    status: "ok",
    summary: `Indexed ${pet.name} (${pet.species})${rerKcal ? ` with WSAVA RER ${rerKcal} kcal/day` : ""}.`,
  });

  return new Response(JSON.stringify({ indexed: pet.id, rerKcal, summaryText }), {
    headers: { "Content-Type": "application/json" },
  });
});
