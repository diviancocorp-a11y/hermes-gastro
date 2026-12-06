// Ingreso publico con identidad de tenant fija, validacion y limite por IP.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";
import { readFoundationContactBody, validateFoundationContact } from "./validation.ts";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const TENANT_SLUG = "ciudadanosdelmundo";

function json(body: unknown, status: number) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
}

async function rateLimitKey(req: Request) {
  const ip = req.headers.get("cf-connecting-ip")?.trim()
    || req.headers.get("x-forwarded-for")?.split(",")[0]?.trim()
    || "unknown";
  const bytes = new TextEncoder().encode(ip);
  const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
  return `foundation-contact:${TENANT_SLUG}:${Array.from(hash, (b) => b.toString(16).padStart(2, "0")).join("")}`;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
  if (req.method !== "POST") return json({ code: "method_not_allowed" }, 405);

  try {
    const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: allowed, error: limitError } = await supabase.rpc("check_rate_limit", {
      p_key: await rateLimitKey(req),
      p_max_requests: 10,
      p_window_seconds: 3600,
    });
    if (limitError) return json({ code: "unavailable" }, 503);
    if (allowed !== true) return json({ code: "rate_limited" }, 429);

    const body = await readFoundationContactBody(req);
    if (body.tooLarge) return json({ code: "too_large" }, 413);
    const contact = validateFoundationContact(body.value);
    if (!contact) return json({ code: "invalid_contact" }, 400);

    const { data: tenant, error: tenantError } = await supabase.from("tenants")
      .select("id")
      .eq("slug", TENANT_SLUG)
      .eq("status", "active")
      .maybeSingle();
    if (tenantError || !tenant) return json({ code: "unavailable" }, 503);

    const { error } = await supabase.from("foundation_contact_requests").insert({
      ...contact,
      tenant_id: tenant.id,
      consent_at: new Date().toISOString(),
    });
    // La PK tenant_id + id es la unica restriccion de unicidad de esta tabla.
    // Un reintento no lee ni sobrescribe los datos de una solicitud anterior.
    if (error && error.code !== "23505") return json({ code: "unavailable" }, 503);
    return json({ id: contact.id, received: true }, 201);
  } catch {
    return json({ code: "unavailable" }, 503);
  }
});
