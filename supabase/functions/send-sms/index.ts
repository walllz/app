// Supabase Auth "Send SMS" hook: delivers the one-time code through IPPanel.
// Secret: SEND_SMS_HOOK_SECRET. The IPPanel key, sender and pattern come from the private_settings table (or the IPPANEL_* secrets).
import { Webhook } from "npm:standardwebhooks@1.0.0";

// Supabase Auth hides the body of a non-200 hook reply (401 shows only as
// "Hook requires authorization token"), so errors are sent with status 200.
// The key, sender and pattern are read from the private_settings table (Admin > Cloud > SMS login),
// and fall back to the IPPANEL_* secrets when the table has no value.
async function dbSettings(): Promise<Record<string, string>> {
  const url = Deno.env.get("SUPABASE_URL"), key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !key) return {};
  try {
    const r = await fetch(`${url}/rest/v1/private_settings?select=key,value&key=in.(ippanel_api_key,ippanel_sender,ippanel_pattern)`, {
      headers: { apikey: key, Authorization: `Bearer ${key}` }, signal: AbortSignal.timeout(1000),
    });
    if (!r.ok) { console.error("private_settings", r.status); return {}; }
    const rows = await r.json() as { key: string; value: string }[];
    return Object.fromEntries(rows.map((x) => [x.key, String(x.value ?? "").trim()]));
  } catch (e) { console.error("private_settings failed", (e as Error)?.name); return {}; }
}

const fail = (code: number, message: string) => {
  console.error("send-sms", code, message);
  return new Response(JSON.stringify({ error: { http_code: code, message } }), {
    status: 200, headers: { "Content-Type": "application/json" },
  });
};

Deno.serve(async (req) => {
  const body = await req.text();
  let data: { user: { phone: string }; sms: { otp: string } };
  const secret = (Deno.env.get("SEND_SMS_HOOK_SECRET") ?? "").trim().replace(/^["']|["']$/g, "");
  if (!secret) return fail(500, "SEND_SMS_HOOK_SECRET is not set");
  try {
    data = new Webhook(secret.replace("v1,whsec_", "")).verify(body, Object.fromEntries(req.headers)) as typeof data;
  } catch {
    return fail(500, "SEND_SMS_HOOK_SECRET does not match the hook secret");
  }
  const db = await dbSettings();
  const cfg = {
    key: db.ippanel_api_key || (Deno.env.get("IPPANEL_API_KEY") ?? "").trim(),
    sender: db.ippanel_sender || (Deno.env.get("IPPANEL_SENDER") ?? "").trim(),
    pattern: db.ippanel_pattern || (Deno.env.get("IPPANEL_PATTERN") ?? "").trim(),
  };
  for (const [k, v] of Object.entries(cfg)) if (!v) return fail(500, `SMS ${k} is not set`);
  const m = /^\+?98(9\d{9})$/.exec(data.user.phone);
  if (!m) return fail(400, "phone number not allowed");   // Iranian mobiles only: limits SMS abuse

  // Same request as sendPattern() in github.com/ippanelcom/node-sdk
  try {
    const r = await fetch("https://edge.ippanel.com/v1/api/send", {
      method: "POST",
      headers: { "Authorization": cfg.key, "Content-Type": "application/json" },
      body: JSON.stringify({
        sending_type: "pattern",
        from_number: cfg.sender,
        recipients: ["+98" + m[1]],
        code: cfg.pattern,
        params: { user_code: data.sms.otp },
      }),
      signal: AbortSignal.timeout(3000),
    });
    const text = await r.text();
    let j: { meta?: { status?: boolean; message?: string; message_code?: string } } | null = null;
    try { j = JSON.parse(text); } catch { /* not JSON */ }
    if (!r.ok || j?.meta?.status !== true) {
      console.error("ippanel reply", r.status, text.slice(0, 500));
      return fail(502, `sms provider error ${r.status} ${j?.meta?.message ?? text.slice(0, 80)}`);
    }
  } catch (e) {
    const err = e as Error;
    console.error("ippanel fetch failed", err?.name, err?.message);   // TimeoutError = slower than 3 s, otherwise network / DNS / TLS
    return fail(502, err?.name === "TimeoutError" ? "sms provider timed out" : "sms provider unreachable");
  }
  return new Response("{}", { headers: { "Content-Type": "application/json" } });
});
