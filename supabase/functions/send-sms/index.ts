// Supabase Auth "Send SMS" hook: delivers the one-time code through Kavenegar.
// Secrets: SEND_SMS_HOOK_SECRET, KAVENEGAR_API_KEY, KAVENEGAR_TEMPLATE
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

  const q = new URLSearchParams({
    receptor: "0" + m[1], token: data.sms.otp, template: Deno.env.get("KAVENEGAR_TEMPLATE")!,
  });
  try {
    const r = await fetch(`https://api.kavenegar.com/v1/${Deno.env.get("KAVENEGAR_API_KEY")}/verify/lookup.json?${q}`,
      { signal: AbortSignal.timeout(4000) });
    if (!r.ok) return fail(502, "sms provider error " + r.status);
  } catch {
    return fail(502, "sms provider unreachable");
  }
  return new Response("{}", { headers: { "Content-Type": "application/json" } });
});
