// Supabase Auth "Send SMS" hook: delivers the one-time code through IPPanel.
// Secrets: SEND_SMS_HOOK_SECRET, IPPANEL_API_KEY, IPPANEL_SENDER, IPPANEL_PATTERN
import { Webhook } from "npm:standardwebhooks@1.0.0";

const fail = (code: number, message: string) =>
  new Response(JSON.stringify({ error: { http_code: code, message } }), {
    status: code, headers: { "Content-Type": "application/json" },
  });

Deno.serve(async (req) => {
  const body = await req.text();
  let data: { user: { phone: string }; sms: { otp: string } };
  try {
    const secret = Deno.env.get("SEND_SMS_HOOK_SECRET")!.replace("v1,whsec_", "");
    data = new Webhook(secret).verify(body, Object.fromEntries(req.headers)) as typeof data;
  } catch {
    return fail(401, "bad signature");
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
    const j = await r.json().catch(() => null);
    if (!r.ok || j?.meta?.status !== true) {
      console.error("ippanel", r.status, j?.meta?.message_code);
      return fail(502, `sms provider error ${r.status} ${j?.meta?.message_code ?? ""} ${j?.meta?.message ?? ""}`.slice(0, 160));
    }
  } catch {
    return fail(502, "sms provider unreachable");
  }
  return new Response("{}", { headers: { "Content-Type": "application/json" } });
});
