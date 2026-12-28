import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const RED_FLAG_TERMS = [
  "lily",
  "lilies",
  "xylitol",
  "birch sugar",
  "grape",
  "raisin",
  "chocolate",
  "ptfe",
  "teflon",
  "rat poison",
  "rodenticide",
  "seizure",
  "not breathing",
  "choking",
  "bloat",
  "collapse",
  "unconscious",
  "antifreeze",
  "ethylene glycol",
  "mistletoe",
  "holly",
  "amaryllis",
  "poinsettia",
  "sago palm",
];

/**
 * PetKind Live Sparky Chat (3-Phase RAG + Gemini)
 * Grounded in sparky_knowledge_chunks + nutrition_guides with deterministic ER escalation.
 */
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  const startedAt = Date.now();
  const { message, petContext, imageBase64, imageMimeType } = await req.json();
  const userText = (message ?? (imageBase64 ? "Please inspect this pet photo, food label, or plant for safety." : "")).trim();

  if (!userText && !imageBase64) {
    return new Response(JSON.stringify({ error: "Message or image is required" }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
  );

  const lower = userText.toLowerCase();
  const escalated = RED_FLAG_TERMS.some((term) => lower.includes(term));

  const geminiKey = Deno.env.get("GEMINI_API_KEY");
  let vectorChunks: Array<{ content: string; source_label: string; similarity?: number }> | null = null;

  if (geminiKey) {
    try {
      const embRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-embedding-001:embedContent?key=${geminiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: AbortSignal.timeout(3000),
          body: JSON.stringify({
            model: "models/gemini-embedding-001",
            content: { parts: [{ text: `${userText} ${petContext ?? ""}`.trim() }] },
            outputDimensionality: 1536,
          }),
        }
      );
      if (embRes.ok) {
        const embJson = await embRes.json();
        const vec = embJson?.embedding?.values;
        if (Array.isArray(vec) && vec.length === 1536) {
          const { data: rpcRows } = await supabase.rpc("match_sparky_chunks", {
            query_embedding: vec,
            match_count: imageBase64 ? 4 : 8,
          });
          if (Array.isArray(rpcRows) && rpcRows.length > 0) {
            vectorChunks = rpcRows;
          }
        }
      }
    } catch {
      // Fall back to standard query below
    }
  }

  const [chunksRes, { data: guides }] = await Promise.all([
    vectorChunks
      ? Promise.resolve({ data: vectorChunks })
      : supabase.from("sparky_knowledge_chunks").select("content, source_label").limit(20),
    supabase.from("nutrition_guides").select("species, topic, safety_level, summary, source_credit").limit(50),
  ]);
  const chunks = chunksRes.data;

  const ragContext = [
    ...(chunks ?? []).slice(0, imageBase64 ? 4 : 8).map((c) => `[${c.source_label}] ${c.content}`),
    ...(guides ?? []).slice(0, imageBase64 ? 6 : 12).map((g) => `[${g.source_credit} · ${g.species} · ${g.safety_level}] ${g.topic}: ${g.summary}`),
  ].join("\n");

  let replyText = "";
  let modelUsed = "";
  const modelErrors: string[] = [];

  if (geminiKey) {
    const prompt = [
      "You are Sparky, PetKind's calm, credible veterinary-grounded pet-care assistant.",
      "Always cite credible sources (WSAVA, AAHA/AVMA, ASPCA 2025, ARAV/AAV/AEMV) when relevant and keep answers concise (3-5 sentences).",
      imageBase64 ? "The user attached a photo (e.g. pet food ingredient label, houseplant, enclosure, or symptom). Identify any toxic ingredients/plants or husbandry concerns clearly." : "",
      escalated
        ? "CRITICAL: This message mentions a potential toxin or emergency symptom. Start with immediate ER escalation and ASPCA Animal Poison Control (888) 426-4435."
        : "",
      petContext ? `Household Pets:\n${petContext}` : "",
      `Grounded Knowledge Base:\n${ragContext}`,
      `User Question: ${userText}`,
    ]
      .filter(Boolean)
      .join("\n\n");

    const parts: Array<Record<string, unknown>> = [{ text: prompt }];
    if (imageBase64) {
      const mimeMatch = imageBase64.match(/^data:([^;]+);base64,/);
      const cleanBase64 = imageBase64.replace(/^data:[^;]+;base64,/, "");
      parts.push({ inlineData: { mimeType: imageMimeType || mimeMatch?.[1] || "image/jpeg", data: cleanBase64 } });
    }

    for (const model of ["gemini-3-flash-preview", "gemini-flash-latest"]) {
      try {
        const gemRes = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${geminiKey}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            signal: AbortSignal.timeout(imageBase64 ? 18000 : 12000),
            body: JSON.stringify({
              contents: [{ parts }],
              generationConfig: { temperature: 0.3, maxOutputTokens: 900 },
            }),
          }
        );

        if (gemRes.ok) {
          const gemJson = await gemRes.json();
          replyText = gemJson?.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
          if (replyText) {
            modelUsed = model;
            break;
          }
          modelErrors.push(`${model}:empty_response`);
        } else {
          const errBody = await gemRes.text().catch(() => "");
          modelErrors.push(`${model}:HTTP_${gemRes.status}:${errBody.slice(0, 120)}`);
        }
      } catch (err) {
        modelErrors.push(`${model}:${err instanceof Error ? err.message : "timeout"}`);
      }
    }

    if (!replyText && modelErrors.length > 0) {
      await supabase.from("agent_audit_logs").insert({
        agent_name: "sparky-chat-vision-error",
        status: "error",
        summary: `Gemini fallback triggered (image=${Boolean(imageBase64)}): ${modelErrors.join(" | ").slice(0, 350)}`,
      });
    }
  }

  if (!replyText) {
    if (escalated) {
      replyText = "Potential emergency or toxin exposure detected. Please contact a 24/7 emergency vet or ASPCA Animal Poison Control at (888) 426-4435 immediately—do not induce vomiting unless directed by a veterinarian.";
    } else {
      const uq = userText.toLowerCase();
      const words = uq.split(/\W+/).filter((w) => w.length > 3);
      const matchedGuides = (guides ?? []).filter((g) => uq.includes(g.species.replace(/_/g, " ").toLowerCase()) || uq.includes(g.species.toLowerCase()));
      const scoredChunks = (chunks ?? [])
        .map((c) => ({ c, score: words.filter((w) => c.content.toLowerCase().includes(w)).length }))
        .filter((x) => x.score > 0)
        .sort((a, b) => b.score - a.score);
      if (matchedGuides.length > 0) {
        replyText = matchedGuides
          .slice(0, 2)
          .map((g) => `${g.topic}: ${g.summary} (Source: ${g.source_credit})`)
          .join(" ");
      } else if (scoredChunks.length > 0) {
        replyText = `${scoredChunks[0].c.content} (Source: ${scoredChunks[0].c.source_label})`;
      } else {
        replyText = "Based on WSAVA, AAHA/AVMA, and ASPCA 2025 guidelines, keep treats under 10% of daily RER calories and check species-specific safety before introducing new foods or habitat items.";
      }
    }
  }

  const latencyMs = Date.now() - startedAt;
  await supabase.from("agent_audit_logs").insert({
    agent_name: "sparky-chat",
    status: escalated ? "flagged" : "ok",
    summary: `Answered Sparky query (${latencyMs}ms, escalated=${escalated}).`,
  });

  const posthogKey = Deno.env.get("POSTHOG_API_KEY");
  if (posthogKey) {
    fetch("https://us.i.posthog.com/capture/", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        api_key: posthogKey,
        event: "sparky_chat_query",
        distinct_id: "petkind-sparky-ai",
        properties: { latencyMs, escalated },
      }),
    }).catch(() => {});
  }

  return new Response(
    JSON.stringify({
      reply: replyText,
      escalated,
      citedSources: ["WSAVA", "ASPCA 2025", "AAHA/AVMA", "ARAV/AAV/AEMV"],
      latencyMs,
      modelUsed: modelUsed || "rag-fallback",
      ...(modelErrors.length > 0 ? { modelErrors } : {}),
    }),
    { headers: { ...corsHeaders, "Content-Type": "application/json" } }
  );
});
