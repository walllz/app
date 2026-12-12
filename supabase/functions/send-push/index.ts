// Wallzz · Edge Function send-push  (Web Push to the devices in push_subscriptions)
//
// POST {}              -> sends every notification that is due (system=true, show_from reached, not pushed yet,
//                         not hidden, not older than 2 days). This is what the cron job calls every few minutes,
//                         so scheduled notifications go out at their "Show from" time.
// POST {"id": "n123"}  -> sends that one notification right now (admin button "Send push now"), even if it was sent before.
//
// Who may call it: the cron job (header  x-push-secret: <PUSH_SECRET>)  or a signed-in admin (Authorization: Bearer <token>).
// Secrets (supabase secrets set ...): VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT (mailto:you@example.com), PUSH_SECRET.
// SUPABASE_URL, SUPABASE_ANON_KEY and SUPABASE_SERVICE_ROLE_KEY are provided by Supabase.
// Deploy:  supabase functions deploy send-push --no-verify-jwt     (the function does its own check above)
import { createClient } from "npm:@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";
import { clientIp, createLimiter, restCaller } from "../../../api/edge/rate-limit.mjs";

const env = (k: string) => Deno.env.get(k) ?? "";
const sb = createClient(env("SUPABASE_URL"), env("SUPABASE_SERVICE_ROLE_KEY"), { auth: { persistSession: false } });
webpush.setVapidDetails(env("VAPID_SUBJECT") || "mailto:admin@wallzz.ir", env("VAPID_PUBLIC_KEY"), env("VAPID_PRIVATE_KEY"));

// v1.9.102: failed attempts are counted in rate_counters (migrations 006 + 014). 10 wrong secrets / tokens per address in 10 minutes,
// then 429 BEFORE the secret is compared. Correct calls (the cron job, the admin button) are never counted. Fails open if the counters are unreachable.
const limiter = createLimiter(restCaller(env("SUPABASE_URL"), env("SUPABASE_SERVICE_ROLE_KEY")));
const AUTH_FAIL = { name: "push-auth-fail", max: 10, secs: 600 };

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, content-type, x-push-secret, apikey",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (o: unknown, status = 200, extra: Record<string, string> = {}) =>
  new Response(JSON.stringify(o), { status, headers: { ...CORS, "Content-Type": "application/json", ...extra } });

function same(a: string, b: string) { // constant-time compare
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

async function who(req: Request): Promise<"cron" | "admin" | ""> {
  const sec = env("PUSH_SECRET"), got = req.headers.get("x-push-secret") || "";
  if (sec && got && same(sec, got)) return "cron";
  const tok = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  if (!tok) return "";
  const u = createClient(env("SUPABASE_URL"), env("SUPABASE_ANON_KEY"), {
    global: { headers: { Authorization: "Bearer " + tok } }, auth: { persistSession: false },
  });
  const { data } = await u.auth.getUser(tok);
  if (!data?.user) return "";
  const { data: ok } = await u.rpc("is_admin");
  return ok === true ? "admin" : "";
}

// sends one notification to every matching subscription; returns counts
async function sendOne(n: any) {
  const payload = JSON.stringify({
    id: n.id, title: n.title, body: n.body, type: n.type, link: { k: n.link_kind, v: n.link_value },
  });
  let from = 0, sent = 0, failed = 0;
  const gone: string[] = [];
  for (;;) {
    let q = sb.from("push_subscriptions").select("endpoint,key_p256dh,key_auth").order("endpoint").range(from, from + 999);
    if (n.audience === "free" || n.audience === "premium") q = q.eq("plan", n.audience);
    const { data, error } = await q;
    if (error) throw error;
    if (!data || !data.length) break;
    for (let i = 0; i < data.length; i += 40) {
      const res = await Promise.allSettled(data.slice(i, i + 40).map((s) =>
        webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.key_p256dh, auth: s.key_auth } }, payload,
          { TTL: 3 * 86400, urgency: "normal" }).then(() => s.endpoint, (e: any) => {
            if (e && (e.statusCode === 404 || e.statusCode === 410)) gone.push(s.endpoint); // the user removed the app / revoked permission
            throw e;
          })));
      res.forEach((r) => (r.status === "fulfilled" ? sent++ : failed++));
    }
    if (data.length < 1000) break;
    from += 1000;
  }
  for (let i = 0; i < gone.length; i += 100) await sb.from("push_subscriptions").delete().in("endpoint", gone.slice(i, i + 100));
  return { id: n.id, sent, failed, removed: gone.length };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
  if (req.method !== "POST") return json({ error: "POST only" }, 405);
  if (!env("VAPID_PUBLIC_KEY") || !env("VAPID_PRIVATE_KEY")) return json({ error: "VAPID keys are not set" }, 500);
  const ip = clientIp(req.headers) ?? "?";
  const gate = await limiter.peek(AUTH_FAIL.name, ip, AUTH_FAIL.max, AUTH_FAIL.secs);
  if (gate.error) console.log(JSON.stringify({ level: "warn", service: "send-push", event: "ratelimit.skipped", error: gate.error }));
  if (!gate.ok) return json({ error: "too many failed attempts" }, 429, { "Retry-After": String(gate.retryAfter) });
  const by = await who(req);
  if (!by) {
    await limiter.hit(AUTH_FAIL.name, ip, AUTH_FAIL.max, AUTH_FAIL.secs);
    return json({ error: "not allowed" }, 401);
  }
  let body: any = {};
  try { body = await req.json(); } catch { /* empty body = send what is due */ }
  const now = new Date().toISOString();
  try {
    let list: any[] = [];
    if (body && body.id) {
      const { data, error } = await sb.from("notifications").select("*").eq("id", String(body.id)).limit(1);
      if (error) throw error;
      list = data || [];
      if (!list.length) return json({ error: "notification not found (publish it from the admin first)" }, 404);
      await sb.from("notifications").update({ pushed_at: now }).eq("id", list[0].id);
    } else {
      const since = new Date(Date.now() - 2 * 86400e3).toISOString();
      const { data, error } = await sb.from("notifications").select("*").eq("system", true).is("pushed_at", null)
        .lte("show_from", now).gte("show_from", since).or(`hide_after.is.null,hide_after.gt.${now}`);
      if (error) throw error;
      for (const n of data || []) { // claim first: two overlapping runs never send the same notification twice
        const { data: c } = await sb.from("notifications").update({ pushed_at: now }).eq("id", n.id).is("pushed_at", null).select("id");
        if (c && c.length) list.push(n);
      }
    }
    const out = [];
    for (const n of list) out.push(await sendOne(n));
    console.log(JSON.stringify({ ts: new Date().toISOString(), level: "info", service: "send-push",
      event: "push.run", release: Deno.env.get("WALLZZ_RELEASE") ?? "", notifications: out.length,
      sent: out.reduce((a, o) => a + o.sent, 0), failed: out.reduce((a, o) => a + o.failed, 0) }));
    return json({ by, notifications: out });
  } catch (e) {
    const requestId = crypto.randomUUID();
    // log the cause for the operator; send the client nothing but a reference
    console.error(JSON.stringify({ ts: new Date().toISOString(), level: "error", service: "send-push",
      event: "push.failed", request_id: requestId, release: Deno.env.get("WALLZZ_RELEASE") ?? "",
      error: { name: (e as any)?.name ?? "Error", message: String((e as any)?.message ?? e).slice(0, 300) } }));
    return json({ error: "Push failed. Quote this reference to the support team.", request_id: requestId }, 500);
  }
});
