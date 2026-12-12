// Cloudflare Worker for wallzz.ir (security step 3b, v1.9.102). Setup: security/README-fa.md, "CSP as a header".
//
//   * every answer gets HSTS, nosniff, Referrer-Policy, Permissions-Policy
//   * every HTML page gets the Content-Security-Policy HEADER: its own policy (written at build time by tools/csp-build.mjs)
//     plus frame-ancestors 'none' and a report endpoint, and X-Frame-Options: DENY
//   * POST /__csp-report receives violation reports and stores them in client_errors (admin panel > Errors)
//
// Variables (wrangler.toml / dashboard):  SUPABASE_URL, SUPABASE_KEY (the PUBLISHABLE key, same as cloud-config.js),
//   CSP_MODE = "enforce" (default) or "report-only" (try the header for a day before enforcing it).
import { REPORT_PATH, securityHeaders, cspReportRows } from './edge-headers.mjs';

const seen = new Map();   // per isolate: the same violation is sent at most once a minute

async function report(request, env, ctx) {
  if (request.method !== 'POST') return new Response('POST only', { status: 405, headers: { Allow: 'POST' } });
  const len = +(request.headers.get('content-length') || 0);
  if (len > 8192) return new Response(null, { status: 413 });
  let rows = [];
  try { rows = cspReportRows(JSON.parse((await request.text()).slice(0, 8192))); } catch { /* not JSON: ignore */ }
  const now = Date.now();
  rows = rows.filter((r) => { const t = seen.get(r.fp) || 0; if (now - t < 60000) return false; seen.set(r.fp, now); return true; });
  if (seen.size > 500) seen.clear();
  if (rows.length && env.SUPABASE_URL && env.SUPABASE_KEY) {
    ctx.waitUntil(fetch(env.SUPABASE_URL.replace(/\/$/, '') + '/rest/v1/client_errors', {
      method: 'POST',
      headers: { apikey: env.SUPABASE_KEY, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
      body: JSON.stringify(rows),
    }).catch(() => {}));
  }
  return new Response(null, { status: 204 });
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname === REPORT_PATH) return report(request, env, ctx);
    const res = await fetch(request);                         // the origin (GitHub Pages)
    const isHtml = /text\/html/i.test(res.headers.get('content-type') || '');
    const body = isHtml && request.method !== 'HEAD' ? await res.text() : res.body;
    const isAdmin = /(?:^|\/)admin(?:\.html)?$/i.test(url.pathname);
    const add = securityHeaders({ isHtml, html: typeof body === 'string' ? body : '', mode: env.CSP_MODE || 'enforce', origin: url.origin, isAdmin });
    const h = new Headers(res.headers);
    for (const [k, v] of Object.entries(add)) h.set(k, v);
    return new Response(body, { status: res.status, statusText: res.statusText, headers: h });
  },
};
