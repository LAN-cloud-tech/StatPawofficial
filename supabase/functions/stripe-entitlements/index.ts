import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, stripe-signature",
};

/**
 * PetKind Stripe -> user_entitlements Bridge
 * Unlocks $5 one-time PetKind Plus in public.user_entitlements.
 * Requires STRIPE_SECRET_KEY (sk_... or rk_...) in Supabase Edge Function secrets.
 */
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  const stripeKey = Deno.env.get("STRIPE_SECRET_KEY");
  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
  );

  if (!stripeKey || (!stripeKey.startsWith("sk_") && !stripeKey.startsWith("rk_"))) {
    return new Response(
      JSON.stringify({
        error: "STRIPE_SECRET_KEY must be a valid Stripe secret/restricted key (sk_... or rk_...).",
        helpUrl: "https://dashboard.stripe.com/apikeys",
      }),
      { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }

  const webhookSecret = Deno.env.get("Stripe_webhook_secret") ?? Deno.env.get("STRIPE_WEBHOOK_SECRET");
  const rawBody = await req.text();
  const sigHeader = req.headers.get("stripe-signature");

  if (sigHeader && webhookSecret) {
    const parts = Object.fromEntries(sigHeader.split(",").map((p) => p.split("=")));
    if (!parts.t || !parts.v1) {
      return new Response(JSON.stringify({ error: "Invalid stripe-signature header" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const key = await crypto.subtle.importKey(
      "raw",
      new TextEncoder().encode(webhookSecret),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["sign"]
    );
    const mac = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`${parts.t}.${rawBody}`));
    const expected = Array.from(new Uint8Array(mac)).map((b) => b.toString(16).padStart(2, "0")).join("");
    if (expected !== parts.v1) {
      return new Response(JSON.stringify({ error: "Invalid Stripe webhook signature" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
  }

  const body = rawBody ? JSON.parse(rawBody) : {};
  const action = body.action ?? "create-checkout";

  if (action === "webhook-status") {
    return new Response(
      JSON.stringify({ ok: true, webhookSecretConfigured: Boolean(webhookSecret), stripeKeyConfigured: true }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }

  if (action === "create-checkout") {
    const { user_id, success_url, cancel_url } = body;
    if (!user_id) {
      return new Response(JSON.stringify({ error: "user_id is required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const params = new URLSearchParams({
      mode: "payment",
      "line_items[0][price_data][currency]": "usd",
      "line_items[0][price_data][unit_amount]": "500",
      "line_items[0][price_data][product_data][name]": "PetKind Plus — Lifetime All-Species Unlock",
      "line_items[0][quantity]": "1",
      success_url: success_url ?? "https://petkind.app/?unlocked=1",
      cancel_url: cancel_url ?? "https://petkind.app/?canceled=1",
      client_reference_id: user_id,
      "metadata[user_id]": user_id,
    });

    const stripeRes = await fetch("https://api.stripe.com/v1/checkout/sessions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${stripeKey}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: params.toString(),
    });
    const session = await stripeRes.json();
    return new Response(JSON.stringify({ sessionId: session.id, url: session.url, error: session.error }), {
      status: stripeRes.ok ? 200 : 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  if (action === "verify-unlock" || body.type === "checkout.session.completed") {
    const sessionObj = body.data?.object ?? body;
    const userId = sessionObj.client_reference_id ?? sessionObj.metadata?.user_id ?? body.user_id;
    const paymentIntentId = sessionObj.payment_intent ?? body.payment_intent_id;

    if (!userId) {
      return new Response(JSON.stringify({ error: "Missing user_id for entitlement unlock" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (!uuidRegex.test(userId)) {
      return new Response(JSON.stringify({ error: "Invalid user_id format; expected UUID" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    let { error } = await supabase.from("user_entitlements").upsert({
      user_id: userId,
      has_petkind_plus: true,
      stripe_payment_intent_id: paymentIntentId ?? null,
      unlocked_at: new Date().toISOString(),
    });

    if (error && (error.code === "23503" || error.message?.includes("foreign key constraint"))) {
      await supabase.auth.admin.createUser({
        id: userId,
        email: `${userId}@anon.petkind.app`,
        email_confirm: true,
      });
      const retry = await supabase.from("user_entitlements").upsert({
        user_id: userId,
        has_petkind_plus: true,
        stripe_payment_intent_id: paymentIntentId ?? null,
        unlocked_at: new Date().toISOString(),
      });
      error = retry.error;
    }

    if (error) {
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    await supabase.from("agent_audit_logs").insert({
      agent_name: "stripe-entitlements",
      status: "ok",
      summary: `Unlocked PetKind Plus ($5 one-time) for user ${userId}.`,
    });

    return new Response(JSON.stringify({ unlocked: true, user_id: userId }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  return new Response(JSON.stringify({ error: "Unsupported action" }), {
    status: 400,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
});
