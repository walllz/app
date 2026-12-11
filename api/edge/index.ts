// Supabase Edge Function "api": the public REST surface at /functions/v1/api/...
// Thin wrapper only. Routing, validation, error mapping and logging live in api/router.mjs and
// src/observability/, which are covered by `npm test`. This file is NOT run by the Node test suite:
// test it with `supabase functions serve api` before deploying.
//
// Deploy:  supabase functions deploy api --no-verify-jwt
// @ts-ignore: Deno import
import { createRouter } from "../../api/router.mjs";
// @ts-ignore
import { routes } from "../../api/routes.mjs";
// @ts-ignore
import { clientIp, createLimiter, restCaller, problem429 } from "./rate-limit.mjs";
// @ts-ignore
import { createLogger } from "../../src/observability/logger.mjs";

// @ts-ignore: Deno global
const env = (k: string) => Deno.env.get(k) ?? "";
const SUPABASE_URL = env("SUPABASE_URL");
const ANON_KEY = env("SUPABASE_ANON_KEY");
const ALLOWED = (env("WALLZZ_API_ALLOWED_ORIGINS") || "https://wallzz.ir,https://walllz.github.io").split(",");

// v1.9.102: per-address limits on rate_counters (migrations 006 + 012), counted here because the database only sees this function's address.
// Writes 60 and reads 600 per 10 minutes per caller. Needs SUPABASE_SERVICE_ROLE_KEY (set by Supabase); without it the limiter is off. Fails open.
const SERVICE_KEY = env("SUPABASE_SERVICE_ROLE_KEY");
const limiter = SERVICE_KEY ? createLimiter(restCaller(SUPABASE_URL, SERVICE_KEY)) : null;

// one logger for the whole function instance; each line goes to stdout = Supabase function logs
const LOG_LEVEL = (env("WALLZZ_LOG_LEVEL") || "info") as "debug" | "info" | "warn" | "error" | "silent";
const logger = createLogger({
  service: "api",
  env: env("WALLZZ_ENV") || "production",
  release: env("WALLZZ_RELEASE"),
  level: LOG_LEVEL,
});

// Everything the router needs from the database: PostgREST calls made as the caller.
function makeDb(token: string | null) {
  // publishable keys are not JWTs: send them only as apikey, never as Bearer (see src/services/http.js)
  const headers = (extra: Record<string, string> = {}) => ({
    apikey: ANON_KEY,
    ...(token ? { Authorization: "Bearer " + token } : {}),
    "Content-Type": "application/json",
    ...extra,
  });
  const check = async (r: Response) => {
    const text = await r.text();
    if (!r.ok) {
      let message = "";
      try { message = JSON.parse(text).message ?? ""; } catch (_) { /* not json */ }
      // Keep the SQLSTATE meaning: PT429 = rate limit (see migration 006).
      const err: any = new Error(message || `HTTP ${r.status}`);
      err.status = r.status;
      err.kind = r.status === 401 || r.status === 403 ? "auth"
        : r.status === 404 ? "notfound"
        : r.status >= 500 ? "server" : "client";
      throw err;
    }
    return text ? JSON.parse(text) : null;
  };
  const network = (e: unknown) => { const x: any = new Error(String(e)); x.kind = "network"; return x; };
  return {
    async rpc(name: string, args: unknown) {
      const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${name}`, {
        method: "POST", headers: headers(), body: JSON.stringify(args ?? {}),
      }).catch((e) => { throw network(e); });
      return check(r);
    },
    async insert(table: string, row: unknown) {
      const r = await fetch(`${SUPABASE_URL}/rest/v1/${table}`, {
        method: "POST", headers: headers({ Prefer: "return=minimal" }), body: JSON.stringify(row),
      }).catch((e) => { throw network(e); });
      await check(r);
    },
  };
}

// @ts-ignore: Deno global
Deno.serve(async (req: Request) => {
  try {
    const url = new URL(req.url);
    // strip the function prefix so routes read /v1/wallpapers, not /functions/v1/api/v1/wallpapers
    const path = url.pathname.replace(/^\/functions\/v1\/api/, "").replace(/^\/api/, "") || "/";
    const token = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "") || null;
    if (limiter && req.method !== "OPTIONS") {
      const write = req.method !== "GET" && req.method !== "HEAD";
      const lim = await limiter.hit(write ? "api-w" : "api-r", clientIp(req.headers) ?? "?", write ? 60 : 600, 600);
      if (lim.error) logger.warn("api.ratelimit.skipped", { error: lim.error });
      if (!lim.ok) {
        const p = problem429(lim.retryAfter);
        const origin = req.headers.get("origin") ?? "";
        return new Response(JSON.stringify(p.body), { status: 429, headers: { ...p.headers, ...(ALLOWED.includes(origin) ? { "Access-Control-Allow-Origin": origin, Vary: "Origin" } : {}) } });
      }
    }
    const router = createRouter({
      routes,
      allowedOrigins: ALLOWED,
      db: makeDb(token),
      logger,
    });
    const body = req.method === "GET" || req.method === "HEAD" || req.method === "OPTIONS" ? undefined : await req.text();
    const headers: Record<string, string> = {};
    req.headers.forEach((v, k) => (headers[k] = v));
    const res = await router.handle({ method: req.method, url: path + url.search, headers, body });
    // the router answers redirects with paths relative to the API root; restore the Edge Function prefix
    const outHeaders = new Headers(res.headers as Record<string, string>);
    const loc = outHeaders.get("Location");
    if (loc && loc.startsWith("/")) outHeaders.set("Location", "/functions/v1/api" + loc);
    return new Response(res.body === undefined ? null : JSON.stringify(res.body), { status: res.status, headers: outHeaders });
  } catch (err) {
    // last resort: nothing in the router should get here. Log the cause, send no details.
    logger.error("api.crash", { error: err });
    return new Response(JSON.stringify({ type: "https://wallzz.ir/problems/internal", title: "Internal error", status: 500, detail: "Unexpected error." }), {
      status: 500, headers: { "Content-Type": "application/problem+json; charset=utf-8", "Cache-Control": "no-store" },
    });
  }
});
