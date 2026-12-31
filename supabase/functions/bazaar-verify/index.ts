// Verifies Cafe Bazaar purchases and returns the signed-in user's Wallzz+ entitlement.
// Secret: BAZAAR_API_SECRET (Pishkhan > API). Body: {sku, token} after a purchase, or {} for status.
import { createClient } from "npm:@supabase/supabase-js@2";

const PKG = "ir.wallzz.twa";
const API = "https://pardakht.cafebazaar.ir/devapi/v2/api";
const PLAN: Record<string, number> = { "1": 0, "2": 1, "3": 2 };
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

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return reply(405, { error: "method" });
  if (!Deno.env.get("BAZAAR_API_SECRET")) return reply(503, { error: "BAZAAR_API_SECRET is not set" });
  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const { data: auth } = await db.auth.getUser((req.headers.get("Authorization") ?? "").replace("Bearer ", ""));
  const user = auth?.user;
  if (!user) return reply(401, { error: "login" });
  try {
    const { sku, token } = await req.json().catch(() => ({}));
    const save = async (row: Omit<Row, "checked_at">) => {
      const { error } = await db.from("bazaar_purchases").upsert({ ...row, checked_at: new Date().toISOString() });
      if (error) throw error;
    };
    if (token !== undefined) {
      if (typeof token !== "string" || !token || token.length > 500 || !(sku in PLAN)) return reply(400, { error: "input" });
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
    const { data: rows, error } = await db.from("bazaar_purchases").select("*").eq("user_id", user.id);
    if (error) throw error;
    type Ent = { plan: number; start: number; end: number | null; auto: boolean; active: boolean };
    let best: Ent | null = null, ended: Ent | null = null; // ended = the latest subscription that ran out
    for (const row of (rows ?? []) as Row[]) {
      let end = row.expires_at ? Date.parse(row.expires_at) : null, valid = row.valid, auto = row.auto_renew;
      const stale = Date.now() - Date.parse(row.checked_at) > 86400000;
      if (stale || (end !== null && end <= Date.now() && Date.now() - Date.parse(row.checked_at) > 600000)) {
        try { // renewals and refunds
          const p = await ask(row.sku, row.token);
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
    return reply(200, { entitlement: best ?? ended });
  } catch (e) {
    console.error("bazaar-verify", (e as Error).message);
    return reply(502, { error: "unavailable" });
  }
});
