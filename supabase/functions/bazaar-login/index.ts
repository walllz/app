// "Sign in with Bazaar" (OAuth 2): swaps Bazaar's one-time code for a Supabase session.
// Docs: https://developers.cafebazaar.ir/fa/guidelines/feature/bazaar-login/web
// Secrets: BAZAAR_CLIENT_ID and BAZAAR_CLIENT_SECRET (Pishkhan > Login with Bazaar).
// GET = {client_id} (public; null = sign-in is off). POST {code} = {access_token, refresh_token, ...}.
// Every failure carries a short `reason` (never a secret): invalid_client = wrong Client ID or Secret, invalid_grant = old or used code,
// db-42501 = migration 040 is missing. GET ?check=1 tests the setup without anybody signing in.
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

// a failure with a short, public reason
class Fail extends Error {
  status: number; error: string; reason: string;
  constructor(status: number, error: string, reason: string) { super(reason); this.status = status; this.error = error; this.reason = reason; }
}
const word = (x: unknown) => String(x ?? "").replace(/[^\w.-]/g, "").slice(0, 40) || "unknown";
// deno-lint-ignore no-explicit-any
const down = (where: string, e: any) => new Fail(502, "unavailable", `${where}-${word(e?.code ?? e?.status ?? e?.name)}`);

function askTokens(code: string) {
  return fetch(`${ACCOUNT}/tokens`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "authorization_code", code, client_id: env("BAZAAR_CLIENT_ID"), client_secret: env("BAZAAR_CLIENT_SECRET") }),
    signal: AbortSignal.timeout(8000),
  }).catch((e) => { throw down("bazaar", e); });
}

// Name and photo, when Bazaar sends them: its consent page speaks of both, its docs name only account_id. The log lists field names, never values.
type Person = { id: string; name: string; photo: string };
// deno-lint-ignore no-explicit-any
function person(info: any): Person {
  console.log("bazaar userinfo fields:", Object.keys(info).map(word).join(" "));
  const first = (...k: string[]) => k.map((x) => info[x]).find((v) => typeof v === "string" && v.trim())?.trim() ?? "";
  const photo = first("avatar_url", "avatar", "picture", "photo", "photo_url", "profile_image", "image");
  return {
    id: String(info.account_id),
    name: (first("full_name", "name", "display_name", "nickname") || [first("first_name"), first("last_name")].filter(Boolean).join(" ")).slice(0, 24),
    photo: /^https:\/\/[^\s"'<>]{1,500}$/.test(photo) ? photo : "",
  };
}

// Bazaar's stable id of the person behind the code. Throws a Fail when Bazaar does not accept the code.
async function accountId(code: string): Promise<Person> {
  const r = await askTokens(code);
  const t = await r.json().catch(() => ({}));
  if (r.status >= 500) throw new Fail(502, "unavailable", `tokens-${r.status}`);
  if (!r.ok || !t.access_token) throw new Fail(400, "code", word(t.error ?? r.status));
  const u = await fetch(`${ACCOUNT}/userinfo`, {
    headers: { Authorization: `${t.token_type || "Bearer"} ${t.access_token}` }, signal: AbortSignal.timeout(8000),
  }).catch((e) => { throw down("userinfo", e); });
  const info = await u.json().catch(() => ({}));
  if (!u.ok || !info.account_id) throw new Fail(502, "unavailable", `userinfo-${u.status}`);
  return person(info);
}

// The Supabase user of this Bazaar account; created on the first sign-in.
async function userFor(db: ReturnType<typeof admin>, { id: account, name, photo }: Person): Promise<string> {
  const find = async () => {
    const { data, error } = await db.from("bazaar_accounts").select("user_id").eq("account_id", account).maybeSingle();
    if (error) throw down("db", error);
    return data?.user_id as string | undefined;
  };
  const meta = { ...(name ? { full_name: name } : {}), ...(photo ? { avatar_url: photo } : {}) };
  const known = await find();
  if (known) {
    if (name || photo) await db.auth.admin.updateUserById(known, { user_metadata: meta }).catch(() => null); // signing in matters more
    return known;
  }
  // Supabase needs an address. This one is random and can never receive mail (.invalid is reserved).
  const { data, error } = await db.auth.admin.createUser({
    email: `${crypto.randomUUID()}@bazaar.invalid`, email_confirm: true, app_metadata: { bazaar: true }, user_metadata: meta,
  });
  if (error || !data.user) throw down("user", error);
  const ins = await db.from("bazaar_accounts").insert({ account_id: account, user_id: data.user.id });
  if (!ins.error) return data.user.id;
  await db.auth.admin.deleteUser(data.user.id); // two first sign-ins at the same moment: keep the one that was saved
  const other = await find();
  if (!other) throw down("db", ins.error);
  return other;
}

// is the setup right? Asks Bazaar with a made-up code (a right Client ID and Secret give invalid_grant) and reads the tables once
async function check() {
  const t = await askTokens("check").then((r) => r.json()).then((j) => word(j.error)).catch((e) => word(e.reason ?? e.name));
  const db = admin();
  const { error: d } = await db.from("bazaar_accounts").select("user_id").eq("account_id", "check").maybeSingle();
  const { error: a } = await db.auth.admin.listUsers({ page: 1, perPage: 1 });
  return { bazaar: t, db: d ? word(d.code) : "ok", auth: a ? word(a.code ?? a.status) : "ok" };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const ready = !!(env("BAZAAR_CLIENT_ID") && env("BAZAAR_CLIENT_SECRET"));
  if (req.method === "GET" && ready && new URL(req.url).searchParams.has("check")) return reply(200, await check());
  if (req.method === "GET") return reply(200, { client_id: ready ? env("BAZAAR_CLIENT_ID") : null });
  if (req.method !== "POST") return reply(405, { error: "method" });
  if (!ready) return reply(503, { error: "BAZAAR_CLIENT_ID or BAZAAR_CLIENT_SECRET is not set" });
  try {
    let { code } = await req.json().catch(() => ({}));
    if (typeof code !== "string" || !code || code.length > 1000) return reply(400, { error: "input" });
    try { code = decodeURIComponent(code); } catch { /* it was not escaped */ }
    const account = await accountId(code);

    const db = admin();
    const { data: u, error: ue } = await db.auth.admin.getUserById(await userFor(db, account));
    if (ue || !u.user?.email) throw down("user", ue);
    // generateLink sends no mail; its one-time hash is used here, on the server, to open the session
    const { data: link, error: le } = await db.auth.admin.generateLink({ type: "magiclink", email: u.user.email });
    if (le) throw down("link", le);
    const { data: v, error: ve } = await admin().auth.verifyOtp({ type: "magiclink", token_hash: link.properties.hashed_token });
    if (ve || !v.session) throw down("session", ve);
    const { access_token, refresh_token, expires_in, expires_at, user } = v.session;
    return reply(200, { access_token, refresh_token, expires_in, expires_at, user });
  } catch (e) {
    const f = e instanceof Fail ? e : down("server", e);
    console.error("bazaar-login", f.reason);
    return reply(f.status, { error: f.error, reason: f.reason });
  }
});
