#!/usr/bin/env node
/* Wallzz synthetic monitor - backend and site latency (quality step 5, v1.9.90). Node 22, no dependencies.

   Lighthouse (quality/lighthouserc.cjs) measures the page in a browser once a week. This script measures what
   Lighthouse cannot see: how long the PUBLIC read endpoints the app uses take, from the outside, every 6 hours.
   It only calls read endpoints (catalog_json, wallpaper_page, sitemap_entries, wallpaper_by_slug) and the
   home page. No writes. Sequential requests, so it is a monitor, not a load test (see quality/load/).

   Budgets (p95, ms) are starting values taken from ARCHITECTURE.md; a failed budget is a warning unless
   FAIL_ON_BUDGET=1. The same run also checks the response size (catalog_json is known to grow with the library).

   Env:  SAMPLES=10  FAIL_ON_BUDGET=0|1  SITE_URL=https://wallzz.ir  SUPABASE_URL / SUPABASE_KEY (default: cloud-config.js)
         SLUG=<a wallpaper slug>  (optional; adds wallpaper_by_slug)
   Output: quality/synthetic/results.json and a table in the GitHub job summary. */
import { readFileSync, writeFileSync, appendFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const cfg = readFileSync(join(here, '..', '..', 'cloud-config.js'), 'utf8');
const pick = re => { const m = cfg.match(re); return m ? m[1] : ''; };
const SUPA = (process.env.SUPABASE_URL || pick(/url:\s*'([^']+)'/)).replace(/\/+$/, '');
const KEY = process.env.SUPABASE_KEY || pick(/anonKey:\s*'([^']+)'/);
const SITE = (process.env.SITE_URL || 'https://wallzz.ir').replace(/\/+$/, '');
const N = Math.max(3, Number(process.env.SAMPLES) || 10);
const FAIL = process.env.FAIL_ON_BUDGET === '1';
const SLUG = process.env.SLUG || '';

const ENDPOINTS = [
  { name: 'site: home page (headers)', url: SITE + '/', kind: 'page', budget: 800 },
  { name: 'rpc wallpaper_page', rpc: 'wallpaper_page', body: { p_category: null, p_limit: 48, p_offset: 0 }, budget: 800, maxBytes: 200000 },
  { name: 'rpc sitemap_entries', rpc: 'sitemap_entries', body: {}, budget: 1500, maxBytes: 2000000 },
  { name: 'rpc catalog_json', rpc: 'catalog_json', body: {}, budget: 1500, maxBytes: 1000000 }
];
if (SLUG) ENDPOINTS.push({ name: 'rpc wallpaper_by_slug', rpc: 'wallpaper_by_slug', body: { p_slug: SLUG }, budget: 500, maxBytes: 100000 });

const sleep = ms => new Promise(r => setTimeout(r, ms));
const round = n => (n == null ? null : Math.round(n));
function pct(arr, p) {
  const s = [...arr].sort((a, b) => a - b);
  return s.length ? s[Math.min(s.length - 1, Math.ceil(p * s.length) - 1)] : null;
}

async function hit(e) {
  const t0 = performance.now();
  try {
    if (e.kind === 'page') {
      const r = await fetch(e.url, { redirect: 'follow' });
      const ms = performance.now() - t0;               // time to response headers (TTFB-like); the body is not downloaded
      await r.body?.cancel();
      return { ok: r.ok, status: r.status, ms, bytes: null };
    }
    const r = await fetch(`${SUPA}/rest/v1/rpc/${e.rpc}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', apikey: KEY, ...(/^eyJ/.test(KEY) ? { Authorization: 'Bearer ' + KEY } : {}) },
      body: JSON.stringify(e.body)
    });
    const buf = await r.arrayBuffer();
    return { ok: r.ok, status: r.status, ms: performance.now() - t0, bytes: buf.byteLength };
  } catch (err) {
    return { ok: false, status: 0, ms: performance.now() - t0, bytes: null, err: String(err.message || err) };
  }
}

const results = [];
for (const e of ENDPOINTS) {
  if (e.rpc && (!SUPA || !KEY)) { results.push({ name: e.name, skipped: 'no Supabase URL or key' }); continue; }
  const runs = [];
  for (let i = 0; i < N; i++) { runs.push(await hit(e)); await sleep(250); }   // sequential on purpose
  const ok = runs.filter(r => r.ok).length;
  const times = runs.map(r => r.ms);
  const bytes = runs.find(r => r.bytes != null)?.bytes ?? null;
  const p95 = pct(times, 0.95);
  const errRate = 1 - ok / runs.length;
  const reasons = [];
  if (p95 > e.budget) reasons.push(`p95 ${round(p95)} ms > ${e.budget}`);
  if (errRate > 0.05) reasons.push(`errors ${Math.round(errRate * 100)}%`);
  if (e.maxBytes && bytes > e.maxBytes) reasons.push(`size ${bytes} B > ${e.maxBytes}`);
  results.push({
    name: e.name, samples: runs.length, p50: round(pct(times, 0.5)), p95: round(p95), budget: e.budget,
    bytes, status: runs[runs.length - 1].status, errors: runs.length - ok,
    over: reasons.length > 0, reasons, lastError: runs.find(r => r.err)?.err || null
  });
}

const when = new Date().toISOString();
writeFileSync(join(here, 'results.json'), JSON.stringify({ at: when, site: SITE, samples: N, results }, null, 2));

const rows = results.map(r => r.skipped
  ? `| ${r.name} | skipped (${r.skipped}) | | | | |`
  : `| ${r.name} | ${r.p50} | ${r.p95} | ${r.budget} | ${r.bytes ?? '-'} | ${r.over ? 'OVER: ' + r.reasons.join('; ') : 'ok'} |`);
const md = ['## Synthetic monitor ' + when, '', '| Endpoint | p50 ms | p95 ms | Budget ms | Bytes | Result |', '|---|---|---|---|---|---|', ...rows, ''].join('\n');
console.log(md);
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, md + '\n');

const over = results.some(r => r.over);
if (over && FAIL) { console.error('Budget exceeded (FAIL_ON_BUDGET=1).'); process.exit(1); }
