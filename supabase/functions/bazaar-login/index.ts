// "Sign in with Bazaar" (OAuth 2): swaps Bazaar's one-time code for a Supabase session.
// Docs: https://developers.cafebazaar.ir/fa/guidelines/feature/bazaar-login/web
// Secrets: BAZAAR_CLIENT_ID and BAZAAR_CLIENT_SECRET (Pishkhan > Login with Bazaar).
// GET = {client_id} (public; null = sign-in is off). POST {code} = {access_token, refresh_token, ...}.
import { createClient } from "npm:@supabase/supabase-js@2";

const ACCOUNT = "https://account.cafebazaar.ir/api/v0";
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};
const reply = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json", "Cache-Control": "no-store" } });
const env = (k: string) => (Deno.env.get(k) ?? "").trim();
const admin = () => createClient(env("SUPABASE_URL"), env("SUPABASE_SERVICE_ROLE_KEY"), { auth: { persistSession: false, autoRefreshToken: false } });

// Bazaar's stable id of the person behind the code. null = Bazaar does not accept the code.
async function accountId(code: string): Promise<string | null> {
  const r = await fetch(`${ACCOUNT}/tokens`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "authorization_code", code, client_id: env("BAZAAR_CLIENT_ID"), client_secret: env("BAZAAR_CLIENT_SECRET") }),
    signal: AbortSignal.timeout(8000),
  });
  const t = await r.json().catch(() => ({}));
  if (r.status >= 500) throw new Error("bazaar tokens " + r.status);
  if (!r.ok || !t.access_token) { console.error("bazaar tokens", r.status, String(t.error ?? "").slice(0, 80)); return null; }
  const u = await fetch(`${ACCOUNT}/userinfo`, {
    headers: { Authorization: `${t.token_type || "Bearer"} ${t.access_token}` }, signal: AbortSignal.timeout(8000),
  });
  const info = await u.json().catch(() => ({}));
  if (!u.ok || !info.account_id) throw new Error("bazaar userinfo " + u.status);
  return String(info.account_id);
}

// The Supabase user of this Bazaar account; created on the first sign-in.
async function userFor(db: ReturnType<typeof admin>, account: string): Promise<string> {
  const find = async () => {
    const { data, error } = await db.from("bazaar_accounts").select("user_id").eq("account_id", account).maybeSingle();
    if (error) throw error;
    return data?.user_id as string | undefined;
  };
  const known = await find();
  if (known) return known;
  // Supabase needs an address. This one is random and can never receive mail (.invalid is reserved).
  const { data, error } = await db.auth.admin.createUser({
    email: `${crypto.randomUUID()}@bazaar.invalid`, email_confirm: true, app_metadata: { bazaar: true },
  });
  if (error || !data.user) throw error ?? new Error("createUser");
  const ins = await db.from("bazaar_accounts").insert({ account_id: account, user_id: data.user.id });
  if (!ins.error) return data.user.id;
  await db.auth.admin.deleteUser(data.user.id); // two first sign-ins at the same moment: keep the one that was saved
  const other = await find();
  if (!other) throw ins.error;
  return other;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const ready = !!(env("BAZAAR_CLIENT_ID") && env("BAZAAR_CLIENT_SECRET"));
  if (req.method === "GET") return reply(200, { client_id: ready ? env("BAZAAR_CLIENT_ID") : null });
  if (req.method !== "POST") return reply(405, { error: "method" });
  if (!ready) return reply(503, { error: "BAZAAR_CLIENT_ID or BAZAAR_CLIENT_SECRET is not set" });
  try {
    let { code } = await req.json().catch(() => ({}));
    if (typeof code !== "string" || !code || code.length > 1000) return reply(400, { error: "input" });
    try { code = decodeURIComponent(code); } catch { /* it was not escaped */ }
    const account = await accountId(code);
    if (!account) return reply(400, { error: "code" });

    const db = admin();
    const { data: u, error: ue } = await db.auth.admin.getUserById(await userFor(db, account));
    if (ue || !u.user?.email) throw ue ?? new Error("no user");
    // generateLink sends no mail; its one-time hash is used here, on the server, to open the session
    const { data: link, error: le } = await db.auth.admin.generateLink({ type: "magiclink", email: u.user.email });
    if (le) throw le;
    const { data: v, error: ve } = await admin().auth.verifyOtp({ type: "magiclink", token_hash: link.properties.hashed_token });
    if (ve || !v.session) throw ve ?? new Error("no session");
    const { access_token, refresh_token, expires_in, expires_at, user } = v.session;
    return reply(200, { access_token, refresh_token, expires_in, expires_at, user });
  } catch (e) {
    console.error("bazaar-login", (e as Error).message);
    return reply(502, { error: "unavailable" });
  }
});
