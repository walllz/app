#!/usr/bin/env node
// Post-deploy smoke test against a live API base URL. Read-only; sends no writes.
//   node tools/smoke-test.mjs https://<project>.supabase.co/functions/v1/api
// Exit 1 on the first failing check, with the reason printed.
export const CHECKS = [
  { name: 'current version answers', path: '/v1/wallpapers?limit=1', expect: { status: 200, json: true, header: ['x-api-version', 'v1'] } },
  { name: 'envelope has paging', path: '/v1/wallpapers?limit=1', expect: { status: 200, json: true, body: (b) => Array.isArray(b.data) && b.paging && b.paging.limit === 1 } },
  { name: 'unknown slug is a problem 404', path: '/v1/wallpapers/__smoke_missing__', expect: { status: 404, type: 'application/problem+json' } },
  { name: 'bad query is a problem 400', path: '/v1/wallpapers?limit=9999', expect: { status: 400, type: 'application/problem+json' } },
  { name: 'unversioned path redirects to v1', path: '/wallpapers?limit=1', expect: { status: 308, headerEndsWith: ['location', '/v1/wallpapers?limit=1'] }, manualRedirect: true },
  { name: 'sitemap source answers', path: '/v1/sitemap-entries', expect: { status: 200, json: true } },
];

/** runs the checks; fetchImpl is injectable for tests */
export async function runSmoke(base, fetchImpl = fetch) {
  const root = String(base).replace(/\/+$/, '');
  const results = [];
  for (const c of CHECKS) {
    let res;
    try {
      res = await fetchImpl(root + c.path, { redirect: c.manualRedirect ? 'manual' : 'follow', headers: { Accept: 'application/json' } });
    } catch (err) {
      results.push({ name: c.name, ok: false, problems: ['network error: ' + (err && err.message || err)] });
      continue;
    }
    const text = await res.text();
    const problems = [];
    const e = c.expect;
    if (res.status !== e.status) problems.push(`status ${res.status}, expected ${e.status}`);
    const ctype = res.headers.get('content-type') || '';
    if (e.type && !ctype.startsWith(e.type)) problems.push(`content-type "${ctype}", expected ${e.type}`);
    if (e.json) {
      try {
        const body = JSON.parse(text);
        if (e.body && !e.body(body)) problems.push('body shape is wrong');
      } catch (err) {
        problems.push('body is not JSON');
      }
    }
    if (e.header) {
      const [h, v] = e.header;
      const got = res.headers.get(h);
      if (got !== v) problems.push(`header ${h} is "${got}", expected "${v}"`);
    }
    if (e.headerEndsWith) {
      // the Edge Function adds its own prefix to redirects, so only the tail is fixed
      const [h, v] = e.headerEndsWith;
      const got = res.headers.get(h) || '';
      if (!got.endsWith(v)) problems.push(`header ${h} is "${got}", expected it to end with "${v}"`);
    }
    results.push({ name: c.name, ok: problems.length === 0, problems });
  }
  return results;
}

async function main() {
  const base = process.argv[2];
  if (!base || !/^https:\/\//.test(base)) {
    console.error('usage: node tools/smoke-test.mjs https://<host>/<api base>');
    process.exit(2);
  }
  const results = await runSmoke(base);
  let bad = 0;
  for (const r of results) {
    console.log(`${r.ok ? 'ok  ' : 'FAIL'} ${r.name}${r.problems.length ? ' - ' + r.problems.join('; ') : ''}`);
    if (!r.ok) bad++;
  }
  console.log(`\n${results.length - bad}/${results.length} smoke checks passed`);
  process.exit(bad ? 1 : 0);
}

if (import.meta.url === `file://${process.argv[1]}`) main();
