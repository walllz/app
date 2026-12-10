/* Wallzz - load and stress test of the PUBLIC READ path (quality step 8, v1.9.90). Run with k6:
     PROFILE=smoke  SUPABASE_URL=https://<staging>.supabase.co  SUPABASE_KEY=sb_publishable_...  k6 run quality/load/k6-reads.js
   PROFILE: smoke (1 user, 1 min) | load (50 users, about 8 min) | stress (up to 400 users, about 10 min)

   Rules (see quality/README-fa.md, step 8):
   - RUN ON STAGING ONLY. Never point this at the production project without an agreed window.
   - Read endpoints only: home page, wallpaper_page, wallpaper_by_slug, sitemap_entries, catalog_json (the heaviest).
     Writes (reports, push subscriptions, analytics, RUM) are NOT load-tested here: they are rate-limited by
     migrations 006/009/010, and supabase/checks/rate-limit-test.sql checks those limits.
   - Think time between iterations (1-3 s) so a virtual user behaves like a visitor, not like a script.
*/
import http from 'k6/http';
import { check, group, sleep } from 'k6';

const SUPA = (__ENV.SUPABASE_URL || '').replace(/\/+$/, '');
const KEY = __ENV.SUPABASE_KEY || '';
const SITE = (__ENV.SITE_URL || 'https://wallzz.ir').replace(/\/+$/, '');
const SLUG = __ENV.SLUG || '';
const PROFILE = __ENV.PROFILE || 'smoke';

const PROFILES = {
  smoke: { executor: 'constant-vus', vus: 1, duration: '1m' },
  load: {
    executor: 'ramping-vus', startVUs: 0,
    stages: [{ duration: '2m', target: 50 }, { duration: '5m', target: 50 }, { duration: '1m', target: 0 }]
  },
  stress: {
    executor: 'ramping-vus', startVUs: 0,
    stages: [
      { duration: '2m', target: 50 }, { duration: '3m', target: 200 },
      { duration: '3m', target: 400 }, { duration: '2m', target: 0 }
    ]
  }
};
if (!PROFILES[PROFILE]) throw new Error('PROFILE must be smoke, load or stress');
if (!SUPA || !KEY) throw new Error('SUPABASE_URL and SUPABASE_KEY are required (use a STAGING project)');

export const options = {
  scenarios: { reads: PROFILES[PROFILE] },
  thresholds: {
    http_req_failed: ['rate<0.01'],                                   // under 1 % failed requests
    'http_req_duration{name:site_home}': ['p(95)<1000'],
    'http_req_duration{name:rpc_wallpaper_page}': ['p(95)<800'],
    'http_req_duration{name:rpc_sitemap_entries}': ['p(95)<1500'],
    'http_req_duration{name:rpc_catalog_json}': ['p(95)<1500'],
    'http_req_duration{name:rpc_wallpaper_by_slug}': ['p(95)<500'],
    checks: ['rate>0.99']
  }
};

const headers = { 'Content-Type': 'application/json', apikey: KEY };
if (/^eyJ/.test(KEY)) headers.Authorization = 'Bearer ' + KEY;

function rpc(fn, body, tag) {
  return http.post(`${SUPA}/rest/v1/rpc/${fn}`, JSON.stringify(body), { headers, tags: { name: 'rpc_' + tag } });
}

export default function () {
  group('home page', () => {
    const r = http.get(SITE + '/', { tags: { name: 'site_home' } });
    check(r, { 'home 200': x => x.status === 200 });
  });

  group('wallpaper list', () => {
    const offset = Math.floor(Math.random() * 5) * 48;                  // a few different pages, not just the first
    const r = rpc('wallpaper_page', { p_category: null, p_limit: 48, p_offset: offset }, 'wallpaper_page');
    check(r, { 'page 200': x => x.status === 200 });
  });

  if (SLUG) group('wallpaper detail', () => {
    const r = rpc('wallpaper_by_slug', { p_slug: SLUG }, 'wallpaper_by_slug');
    check(r, { 'detail 200': x => x.status === 200 });
  });

  if (Math.random() < 0.2) group('sitemap', () => {
    const r = rpc('sitemap_entries', {}, 'sitemap_entries');
    check(r, { 'sitemap 200': x => x.status === 200 });
  });

  if (Math.random() < 0.1) group('full catalog (heaviest, offline fallback)', () => {
    const r = rpc('catalog_json', {}, 'catalog_json');
    check(r, { 'catalog 200': x => x.status === 200 });
  });

  sleep(1 + Math.random() * 2);
}

export function handleSummary(data) {
  const p = k => (data.metrics[k] ? Math.round(data.metrics[k].values['p(95)']) : 'n/a');
  const fail = data.metrics.http_req_failed ? (data.metrics.http_req_failed.values.rate * 100).toFixed(2) : 'n/a';
  const line = `profile=${PROFILE} p95 home=${p('http_req_duration{name:site_home}')} ms, ` +
               `wallpaper_page=${p('http_req_duration{name:rpc_wallpaper_page}')} ms, ` +
               `catalog_json=${p('http_req_duration{name:rpc_catalog_json}')} ms, failed=${fail} %\n`;
  return { stdout: line, 'quality/load/last-summary.json': JSON.stringify(data, null, 2) };
}
