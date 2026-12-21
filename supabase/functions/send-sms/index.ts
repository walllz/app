// Supabase Auth "Send SMS" hook: delivers the one-time code through IPPanel.
// Secrets: SEND_SMS_HOOK_SECRET, IPPANEL_API_KEY, IPPANEL_SENDER, IPPANEL_PATTERN
import { Webhook } from "npm:standardwebhooks@1.0.0";

// Supabase Auth hides the body of a non-200 hook reply (401 shows only as
// "Hook requires authorization token"), so errors are sent with status 200.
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
  const m = /^\+?98(9\d{9})$/.exec(data.user.phone);
  if (!m) return fail(400, "phone number not allowed");   // Iranian mobiles only: limits SMS abuse

  // Same request as sendPattern() in github.com/ippanelcom/node-sdk
  try {
    const r = await fetch("https://edge.ippanel.com/v1/api/send", {
      method: "POST",
      headers: { "Authorization": Deno.env.get("IPPANEL_API_KEY")!, "Content-Type": "application/json" },
      body: JSON.stringify({
        sending_type: "pattern",
        from_number: Deno.env.get("IPPANEL_SENDER"),
        recipients: ["+98" + m[1]],
        code: Deno.env.get("IPPANEL_PATTERN"),
        params: { user_code: data.sms.otp },
      }),
      signal: AbortSignal.timeout(4000),
    });
    const text = await r.text();
    let j: { meta?: { status?: boolean; message?: string; message_code?: string } } | null = null;
    try { j = JSON.parse(text); } catch { /* not JSON */ }
    if (!r.ok || j?.meta?.status !== true) {
      console.error("ippanel reply", r.status, text.slice(0, 500));
      return fail(502, `sms provider error ${r.status} ${j?.meta?.message ?? text.slice(0, 80)}`);
    }
  } catch {
    return fail(502, "sms provider unreachable");
  }
  return new Response("{}", { headers: { "Content-Type": "application/json" } });
});
