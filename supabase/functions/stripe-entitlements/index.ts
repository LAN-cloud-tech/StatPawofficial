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

  const body = await req.json();
  const action = body.action ?? "create-checkout";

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

    const { error } = await supabase.from("user_entitlements").upsert({
      user_id: userId,
      has_petkind_plus: true,
      stripe_payment_intent_id: paymentIntentId ?? null,
      unlocked_at: new Date().toISOString(),
    });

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
