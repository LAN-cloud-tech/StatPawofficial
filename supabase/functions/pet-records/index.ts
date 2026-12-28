import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

/**
 * PetKind Live Pet & Vet Reminder Persistence Bridge
 * - list-reminders / add-reminder / toggle-reminder -> public.vet_reminders
 * - create-pet -> public.pets + automatic embed-sparky-context RAG indexing
 */
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, serviceKey);

    const body = await req.json();
    const action = String(body.action ?? "");

    async function resolveUserId(): Promise<string> {
      if (body.user_id) return String(body.user_id);
      const { data: listed } = await supabase.auth.admin.listUsers({ page: 1, perPage: 1 });
      if (listed?.users?.[0]?.id) return listed.users[0].id;
      const { data: created, error: authErr } = await supabase.auth.admin.createUser({
        email: "demo@petkind.app",
        email_confirm: true,
      });
      if (authErr || !created?.user?.id) throw authErr ?? new Error("Unable to provision user");
      return created.user.id;
    }

    if (action === "list-pets") {
      const { data, error } = await supabase
        .from("pets")
        .select("id, name, species, breed_or_morph, weight_lbs, habitat_notes, diet_notes")
        .order("created_at", { ascending: false })
        .limit(12);
      if (error) throw error;
      return new Response(JSON.stringify({ ok: true, pets: data ?? [] }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "list-guides") {
      const { data, error } = await supabase
        .from("nutrition_guides")
        .select("id, species, topic, safety_level, summary, source_credit")
        .order("species", { ascending: true })
        .limit(60);
      if (error) throw error;
      return new Response(JSON.stringify({ ok: true, guides: data ?? [] }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "send-magic-link") {
      const email = String(body.email ?? "").trim().toLowerCase();
      if (!email || !email.includes("@")) {
        return new Response(JSON.stringify({ error: "Valid email is required" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const { data: linkData, error: linkErr } = await supabase.auth.admin.generateLink({
        type: "magiclink",
        email,
      });
      if (linkErr) throw linkErr;
      const magicLink = linkData?.properties?.action_link ?? null;
      const userId = linkData?.user?.id ?? null;

      const resendKey = Deno.env.get("RESEND_API_KEY");
      let emailSent = false;
      if (resendKey && magicLink) {
        const mailRes = await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: { Authorization: `Bearer ${resendKey}`, "Content-Type": "application/json" },
          body: JSON.stringify({
            from: "PetKind <onboarding@resend.dev>",
            to: [email],
            subject: "Your PetKind Cross-Device Sign-In Link",
            html: `<p>Tap to sync your PetKind Plus unlock, pets, and vet reminders across devices:</p><p><a href="${magicLink}">Sign in to PetKind</a></p>`,
          }),
        });
        emailSent = mailRes.ok;
      }

      return new Response(JSON.stringify({ ok: true, user_id: userId, emailSent }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "list-reminders") {
      const { data, error } = await supabase
        .from("vet_reminders")
        .select("id, pet_id, title, category, due_date, completed_at")
        .order("due_date", { ascending: true })
        .limit(20);
      if (error) throw error;
      return new Response(JSON.stringify({ ok: true, reminders: data ?? [] }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "add-reminder") {
      const title = String(body.title ?? "").trim();
      if (!title) {
        return new Response(JSON.stringify({ error: "Reminder title is required" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      let petId = body.pet_id ? String(body.pet_id) : null;
      if (!petId) {
        const { data: existingPets } = await supabase.from("pets").select("id").limit(1);
        if (existingPets?.[0]?.id) {
          petId = existingPets[0].id;
        } else {
          const userId = await resolveUserId();
          const { data: seededPet, error: petErr } = await supabase
            .from("pets")
            .insert({ user_id: userId, name: "Barnaby", species: "dog", breed_or_morph: "Golden Retriever", weight_lbs: 64 })
            .select("id")
            .single();
          if (petErr) throw petErr;
          petId = seededPet.id;
        }
      }

      const dueDate = String(body.due_date ?? new Date(Date.now() + 7 * 86400_000).toISOString().slice(0, 10));
      const category = String(body.category ?? "preventative");
      const { data: inserted, error } = await supabase
        .from("vet_reminders")
        .insert({ pet_id: petId, title, category, due_date: dueDate })
        .select("id, pet_id, title, category, due_date, completed_at")
        .single();
      if (error) throw error;

      await supabase.from("agent_audit_logs").insert({
        agent_name: "vet-reminders",
        status: "ok",
        summary: `Added reminder "${title}" due ${dueDate}.`,
      });

      return new Response(JSON.stringify({ ok: true, reminder: inserted }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "toggle-reminder") {
      const id = String(body.id ?? "").trim();
      const done = Boolean(body.done);
      if (!id) {
        return new Response(JSON.stringify({ error: "Reminder id is required" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const { data: updated, error } = await supabase
        .from("vet_reminders")
        .update({ completed_at: done ? new Date().toISOString() : null })
        .eq("id", id)
        .select("id, title, completed_at")
        .single();
      if (error) throw error;

      await supabase.from("agent_audit_logs").insert({
        agent_name: "vet-reminders",
        status: "ok",
        summary: `Marked "${updated.title}" as ${done ? "done" : "upcoming"}.`,
      });

      return new Response(JSON.stringify({ ok: true, reminder: updated }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "create-pet") {
      const rawName = String(body.name ?? "").trim();
      if (!rawName) {
        return new Response(JSON.stringify({ error: "Pet name is required" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const [parsedName, parsedSpecies] = rawName.includes("—")
        ? rawName.split("—").map((s) => s.trim())
        : [rawName, String(body.species ?? "custom").trim()];

      const speciesRaw = String(body.species ?? parsedSpecies ?? "custom").trim() || "custom";
      const species = speciesRaw.toLowerCase().replace(/\s+/g, "_");
      const breedOrMorph = String(body.breed_or_morph ?? (body.species ? "" : parsedSpecies) ?? "").trim() || null;
      const habitatNotes = [body.habitat, body.cadence ? `Feeding: ${body.cadence}` : null].filter(Boolean).join(" · ");
      const dietNotes = String(body.notes ?? "").trim();
      const weightLbs = body.weight_lbs !== undefined && body.weight_lbs !== null && body.weight_lbs !== "" && Number.isFinite(Number(body.weight_lbs))
        ? Number(body.weight_lbs)
        : null;
      const ageYears = body.age_years !== undefined && body.age_years !== null && body.age_years !== "" && Number.isFinite(Number(body.age_years))
        ? Number(body.age_years)
        : null;

      const userId = await resolveUserId();
      const { data: pet, error } = await supabase
        .from("pets")
        .insert({
          user_id: userId,
          name: parsedName,
          species,
          breed_or_morph: breedOrMorph,
          weight_lbs: weightLbs,
          age_years: ageYears,
          habitat_notes: habitatNotes || null,
          diet_notes: dietNotes || null,
        })
        .select("*")
        .single();
      if (error) throw error;

      let sparkyIndexed = false;
      let embedResult: Record<string, unknown> | null = null;
      if (body.feedToSparky !== false) {
        const embRes = await fetch(`${supabaseUrl}/functions/v1/embed-sparky-context`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${serviceKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ record: pet }),
        });
        sparkyIndexed = embRes.ok;
        try {
          embedResult = await embRes.json();
        } catch {
          embedResult = null;
        }
      }

      return new Response(
        JSON.stringify({ ok: true, pet, sparkyIndexed, embedResult }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (action === "update-pet") {
      const petId = String(body.id ?? "").trim();
      if (!petId) {
        return new Response(JSON.stringify({ error: "Pet id is required" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const patch: Record<string, unknown> = {};
      if (body.name !== undefined) {
        const nm = String(body.name).trim();
        if (!nm) {
          return new Response(JSON.stringify({ error: "Pet name cannot be empty" }), {
            status: 400,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        }
        patch.name = nm;
      }
      if (body.species !== undefined) {
        const sp = String(body.species).trim().toLowerCase().replace(/\s+/g, "_") || "custom";
        patch.species = sp;
      }
      if (body.breed_or_morph !== undefined) {
        patch.breed_or_morph = String(body.breed_or_morph).trim() || null;
      }
      if (body.weight_lbs !== undefined) {
        patch.weight_lbs = body.weight_lbs !== null && body.weight_lbs !== "" && Number.isFinite(Number(body.weight_lbs))
          ? Number(body.weight_lbs)
          : null;
      }
      if (body.age_years !== undefined) {
        patch.age_years = body.age_years !== null && body.age_years !== "" && Number.isFinite(Number(body.age_years))
          ? Number(body.age_years)
          : null;
      }
      if (body.habitat !== undefined || body.cadence !== undefined) {
        const habitatNotes = [body.habitat, body.cadence ? `Feeding: ${body.cadence}` : null]
          .filter((v) => v !== undefined && v !== null && String(v).trim() !== "")
          .join(" · ");
        patch.habitat_notes = habitatNotes || null;
      }
      if (body.notes !== undefined) {
        patch.diet_notes = String(body.notes).trim() || null;
      }

      const { data: pet, error } = await supabase
        .from("pets")
        .update(patch)
        .eq("id", petId)
        .select("*")
        .single();
      if (error) throw error;

      let sparkyIndexed = false;
      if (body.feedToSparky !== false) {
        const embRes = await fetch(`${supabaseUrl}/functions/v1/embed-sparky-context`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${serviceKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ record: pet }),
        });
        sparkyIndexed = embRes.ok;
      }

      return new Response(
        JSON.stringify({ ok: true, pet, sparkyIndexed }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (action === "log-weight") {
      const userId = String(body.userId ?? "demo-user").trim() || "demo-user";
      const petName = String(body.petName ?? "Primary Pet").trim() || "Primary Pet";
      const weightLbs = Number(body.weightLbs);
      const bcs = String(body.bcs ?? "4-5/9 (Ideal)").trim();
      const rerKcal = Number.isFinite(Number(body.rerKcal))
        ? Math.round(Number(body.rerKcal))
        : Math.round(70 * Math.pow(weightLbs / 2.20462, 0.75));

      if (!Number.isFinite(weightLbs) || weightLbs <= 0) {
        return new Response(JSON.stringify({ error: "Valid weightLbs > 0 is required" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const { data: log, error } = await supabase
        .from("pet_weight_logs")
        .insert({
          user_id: userId,
          pet_name: petName,
          weight_lbs: weightLbs,
          bcs,
          rer_kcal: rerKcal,
        })
        .select("*")
        .single();
      if (error) throw error;

      // Best-effort sync to pets.weight_lbs if matching pet exists
      await supabase
        .from("pets")
        .update({ weight_lbs: weightLbs })
        .ilike("name", petName);

      await supabase.from("agent_audit_logs").insert({
        agent_name: "pet-records",
        status: "ok",
        summary: `Logged weight ${weightLbs} lbs (${bcs}, ~${rerKcal} kcal RER) for ${petName}.`,
      });

      return new Response(JSON.stringify({ ok: true, log }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "list-weights") {
      const userId = body.userId ? String(body.userId).trim() : null;
      let query = supabase
        .from("pet_weight_logs")
        .select("*")
        .order("logged_at", { ascending: false })
        .limit(20);
      if (userId) query = query.eq("user_id", userId);
      const { data: logs, error } = await query;
      if (error) throw error;
      return new Response(JSON.stringify({ ok: true, logs: logs ?? [] }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ error: "Unsupported action" }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : (typeof err === "object" && err !== null && "message" in err ? String((err as { message: unknown }).message) : JSON.stringify(err));
    return new Response(JSON.stringify({ error: msg }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
