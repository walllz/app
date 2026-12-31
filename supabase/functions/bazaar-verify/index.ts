// Sells Wallzz+ through BazaarPay (Bazaar's payment service for TWA apps) and returns the signed-in user's entitlement.
// Docs: https://developers.cafebazaar.ir/fa/guidelines/in-app-billing/implementation/bazaarpay
// Body: {buy: sku} = {url} of the payment page; {} = status, which also completes payments made since the last call.
//       {sku, token} = a receipt of Bazaar's native purchase (not used by the web app).
// Secrets: BAZAAR_API_SECRET (Pishkhan > API), BAZAARPAY_DESTINATION (from Bazaar support), BAZAARPAY_TOKEN (only if they give one).
import { createClient } from "npm:@supabase/supabase-js@2";

const PKG = "ir.wallzz.twa";
const API = "https://pardakht.cafebazaar.ir/devapi/v2/api";
const PLAN: Record<string, number> = { "1": 0, "2": 1, "3": 2 };
const PAY = "https://api.bazaar-pay.ir/badje/v1";
const BP = "bp:"; // receipts of BazaarPay in bazaar_purchases start with this
// prices in rial; the same as PLANS in app.js (toman) and the products in Pishkhan. days: null = for ever
const SHOP: Record<string, { rial: number; days: number | null; name: string }> = {
  "1": { rial: 290000, days: 30, name: "والز+ ماهانه" },
  "2": { rial: 1490000, days: 365, name: "والز+ سالانه" },
  "3": { rial: 2490000, days: null, name: "والز+ همیشگی" },
};
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const reply = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

type Row = { token: string; user_id: string; sku: string; started_at: string; expires_at: string | null; valid: boolean; auto_renew: boolean; checked_at: string };

// Asks Bazaar about one purchase. null = Bazaar does not know it. Throws when Bazaar cannot answer.
async function ask(sku: string, token: string) {
  const t = encodeURIComponent(token);
  const path = sku === "3" ? `validate/${PKG}/inapp/${sku}/purchases/${t}/` : `applications/${PKG}/subscriptions/${sku}/purchases/${t}/`;
  const r = await fetch(`${API}/${path}`, {
    headers: { "CAFEBAZAAR-PISHKHAN-API-SECRET": Deno.env.get("BAZAAR_API_SECRET") ?? "" },
    signal: AbortSignal.timeout(8000),
  });
  // only "not_found" means there is no such purchase; "invalid_value" is a wrong package name or SKU on our side
  if (r.status === 404 && (await r.json().catch(() => ({}))).error === "not_found") return null;
  if (!r.ok) throw new Error("bazaar " + r.status);
  const j = await r.json();
  if (sku === "3") {
    if (j.purchaseState === undefined) return null;
    return { start: Number(j.purchaseTime) || Date.now(), end: null, valid: j.purchaseState === 0, auto: false };
  }
  const end = Number(j.validUntilTimestampMsec);
  if (!end) return null;
  return { start: Number(j.initiationTimestampMsec) || Date.now(), end, valid: true, auto: j.autoRenewing === true };
}

async function pay(path: string, body: unknown) {
  const key = (Deno.env.get("BAZAARPAY_TOKEN") ?? "").trim();
  return await fetch(`${PAY}/${path}/`, {
    method: "POST", headers: { "Content-Type": "application/json", ...(key ? { Authorization: `Token ${key}` } : {}) },
    body: JSON.stringify(body), signal: AbortSignal.timeout(8000),
  });
}
async function trace(token: string): Promise<string> {
  const r = await pay("trace", { checkout_token: token });
  const j = await r.json().catch(() => ({}));
  if (!j.status) throw new Error("bazaarpay trace " + r.status);
  return String(j.status);
}

// Completes the payments this person made: BazaarPay gives the money back when a paid checkout is not committed within minutes.
// deno-lint-ignore no-explicit-any
async function settle(db: any, uid: string): Promise<{ paid: boolean; open: boolean }> {
  const out = { paid: false, open: false };
  const { data, error } = await db.from("bazaar_checkouts").select("token, sku").eq("user_id", uid).eq("done", false)
    .gt("created_at", new Date(Date.now() - 86400000).toISOString()).order("created_at", { ascending: false }).limit(5);
  if (error) throw error;
  for (const c of data ?? []) {
    let s = await trace(c.token);
    if (s === "paid_not_committed") {
      await pay("commit", { checkout_token: c.token }).catch(() => null);
      s = await trace(c.token); // the truth, also when the answer to commit was lost
    }
    if (s === "unpaid" || s === "paid_not_committed") { out.open = true; continue; }
    if (s === "paid_committed") {
      const days = SHOP[c.sku].days;
      let from = Date.now();
      if (days) { // bought before the old one ran out: the days are added to it
        const { data: own, error: oe } = await db.from("bazaar_purchases").select("expires_at, valid").eq("user_id", uid);
        if (oe) throw oe;
        for (const p of own ?? []) if (p.valid && p.expires_at) from = Math.max(from, Date.parse(p.expires_at));
      }
      const ins = await db.from("bazaar_purchases").insert({
        token: BP + c.token, user_id: uid, sku: c.sku, started_at: new Date().toISOString(),
        expires_at: days ? new Date(from + days * 86400000).toISOString() : null, valid: true, auto_renew: false,
      });
      if (ins.error && ins.error.code !== "23505") throw ins.error; // stays open: the next call tries again
      out.paid = true;
    }
    const { error: ue } = await db.from("bazaar_checkouts").update({ done: true }).eq("token", c.token);
    if (ue) throw ue;
  }
  return out;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return reply(405, { error: "method" });
  if (!Deno.env.get("BAZAAR_API_SECRET")) return reply(503, { error: "BAZAAR_API_SECRET is not set" });
  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const { data: auth } = await db.auth.getUser((req.headers.get("Authorization") ?? "").replace("Bearer ", ""));
  const user = auth?.user;
  if (!user) return reply(401, { error: "login" });
  try {
    const { sku, token, buy } = await req.json().catch(() => ({}));
    if (buy !== undefined) {
      if (typeof buy !== "string" || !(buy in SHOP)) return reply(400, { error: "input" });
      const destination = (Deno.env.get("BAZAARPAY_DESTINATION") ?? "").trim();
      if (!destination || destination === "developers") return reply(503, { error: "shop" }); // "developers" is Bazaar's test shop
      const r = await pay("checkout/init", { amount: SHOP[buy].rial, destination, service_name: SHOP[buy].name });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || !j.checkout_token || !String(j.payment_url).startsWith("https://app.bazaar-pay.ir/")) throw new Error("bazaarpay init " + r.status);
      const { error } = await db.from("bazaar_checkouts").insert({ token: String(j.checkout_token), user_id: user.id, sku: buy, amount: SHOP[buy].rial });
      if (error) throw error; // nobody may pay for something the server does not remember
      return reply(200, { url: j.payment_url });
    }
    const save = async (row: Omit<Row, "checked_at">) => {
      const { error } = await db.from("bazaar_purchases").upsert({ ...row, checked_at: new Date().toISOString() });
      if (error) throw error;
    };
    if (token !== undefined) {
      if (typeof token !== "string" || !token || token.length > 500 || token.startsWith(BP) || !(sku in PLAN)) return reply(400, { error: "input" });
      const { data: old, error } = await db.from("bazaar_purchases").select("user_id").eq("token", token).maybeSingle();
      if (error) throw error;
      if (old && old.user_id !== user.id) return reply(409, { error: "used" }); // one receipt, one account
      const p = await ask(sku, token);
      if (!p || !p.valid) return reply(400, { error: "invalid" });
      const row = { token, user_id: user.id, sku, started_at: new Date(p.start).toISOString(), expires_at: p.end ? new Date(p.end).toISOString() : null, valid: true, auto_renew: p.auto };
      // insert (not upsert) so two accounts cannot claim the same receipt at the same moment
      if (!old) {
        const ins = await db.from("bazaar_purchases").insert(row);
        if (ins.error?.code === "23505") return reply(409, { error: "used" });
        if (ins.error) throw ins.error; // a database problem must not cost the buyer the receipt
      } else await save(row);
    }
    let done = { paid: false, open: false };
    try { done = await settle(db, user.id); } catch (e) { done.open = true; console.error("bazaarpay", (e as Error).message); } // the status below is still right
    const { data: rows, error } = await db.from("bazaar_purchases").select("*").eq("user_id", user.id);
    if (error) throw error;
    type Ent = { plan: number; start: number; end: number | null; auto: boolean; active: boolean };
    let best: Ent | null = null, ended: Ent | null = null; // ended = the latest subscription that ran out
    for (const row of (rows ?? []) as Row[]) {
      let end = row.expires_at ? Date.parse(row.expires_at) : null, valid = row.valid, auto = row.auto_renew;
      const stale = Date.now() - Date.parse(row.checked_at) > 86400000;
      if (stale || (end !== null && end <= Date.now() && Date.now() - Date.parse(row.checked_at) > 600000)) {
        try { // renewals and refunds
          const p = row.token.startsWith(BP)
            ? { end, valid: (await trace(row.token.slice(BP.length))) !== "refunded", auto: false }
            : await ask(row.sku, row.token);
          valid = !!p?.valid; end = p ? p.end : end; auto = !!p?.auto;
          await save({ ...row, valid, auto_renew: auto, expires_at: end ? new Date(end).toISOString() : null });
        } catch (e) { console.error("recheck", (e as Error).message); }
      }
      if (!valid) continue; // refunded or unknown
      if (end !== null && end <= Date.now()) {
        if (!ended || end > ended.end!) ended = { plan: PLAN[row.sku], start: Date.parse(row.started_at), end, auto: false, active: false };
        continue;
      }
      if (!best || end === null || (best.end !== null && end > best.end)) best = { plan: PLAN[row.sku], start: Date.parse(row.started_at), end, auto, active: true };
    }
    return reply(200, { entitlement: best ?? ended, ...done });
  } catch (e) {
    console.error("bazaar-verify", (e as Error).message);
    return reply(502, { error: "unavailable" });
  }
});
