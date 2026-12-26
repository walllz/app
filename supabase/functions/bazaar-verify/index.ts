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

type Row = { token: string; user_id: string; sku: string; started_at: string; expires_at: string | null; valid: boolean; checked_at: string };

// Asks Bazaar about one purchase. null = Bazaar does not know it. Throws when Bazaar cannot answer.
async function ask(sku: string, token: string) {
  const t = encodeURIComponent(token);
  const path = sku === "3" ? `validate/${PKG}/inapp/${sku}/purchases/${t}/` : `applications/${PKG}/subscriptions/${sku}/purchases/${t}/`;
  const r = await fetch(`${API}/${path}`, {
    headers: { "CAFEBAZAAR-PISHKHAN-API-SECRET": Deno.env.get("BAZAAR_API_SECRET") ?? "" },
    signal: AbortSignal.timeout(8000),
  });
  if (r.status === 404) return null;
  if (!r.ok) throw new Error("bazaar " + r.status);
  const j = await r.json();
  if (sku === "3") {
    if (j.purchaseState === undefined) return null;
    return { start: Number(j.purchaseTime) || Date.now(), end: null, valid: j.purchaseState === 0 };
  }
  const end = Number(j.validUntilTimestampMsec);
  if (!end) return null;
  return { start: Number(j.initiationTimestampMsec) || Date.now(), end, valid: true };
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
      const row = { token, user_id: user.id, sku, started_at: new Date(p.start).toISOString(), expires_at: p.end ? new Date(p.end).toISOString() : null, valid: true };
      // insert (not upsert) so two accounts cannot claim the same receipt at the same moment
      if (!old) {
        const ins = await db.from("bazaar_purchases").insert(row);
        if (ins.error) return reply(409, { error: "used" });
      } else await save(row);
    }
    const { data: rows, error } = await db.from("bazaar_purchases").select("*").eq("user_id", user.id);
    if (error) throw error;
    let best: { plan: number; start: number; end: number | null } | null = null;
    for (const row of (rows ?? []) as Row[]) {
      let end = row.expires_at ? Date.parse(row.expires_at) : null, valid = row.valid;
      const stale = Date.now() - Date.parse(row.checked_at) > 86400000;
      if (stale || (end !== null && end <= Date.now() && Date.now() - Date.parse(row.checked_at) > 600000)) {
        try { // renewals and refunds
          const p = await ask(row.sku, row.token);
          valid = !!p?.valid; end = p ? p.end : end;
          await save({ ...row, valid, expires_at: end ? new Date(end).toISOString() : null });
        } catch (e) { console.error("recheck", (e as Error).message); }
      }
      if (!valid || (end !== null && end <= Date.now())) continue;
      if (!best || end === null || (best.end !== null && end > best.end)) best = { plan: PLAN[row.sku], start: Date.parse(row.started_at), end };
    }
    return reply(200, { entitlement: best });
  } catch (e) {
    console.error("bazaar-verify", (e as Error).message);
    return reply(502, { error: "unavailable" });
  }
});
