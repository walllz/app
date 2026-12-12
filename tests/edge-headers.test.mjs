import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { extractMetaCsp, headerPolicy, securityHeaders, cspReportRows, REPORT_PATH } from '../security/edge-headers.mjs';
import { applyCsp } from '../tools/csp-build.mjs';
import worker from '../security/cloudflare-worker.mjs';

const page = '<!doctype html><html><head><meta http-equiv="Content-Security-Policy" content="upgrade-insecure-requests"></head><body><script>var a=1</script></body></html>';
const built = applyCsp(page, 'p').html;

test('the policy written by csp-build is read back exactly', () => {
  const m = extractMetaCsp(built);
  assert.match(m, /^default-src 'self'; script-src 'self' 'sha256-/);
  assert.equal(extractMetaCsp('<html></html>'), null);
});
test('header policy = page policy + frame-ancestors none + report endpoints, and no duplicate of them', () => {
  const p = headerPolicy("default-src 'self'; frame-ancestors *; report-uri http://evil/x");
  assert.equal(p, "default-src 'self'; frame-ancestors 'none'; report-uri /__csp-report; report-to csp");
  assert.equal(headerPolicy(null), null);
});
test('an HTML answer gets CSP header, Reporting-Endpoints, X-Frame-Options and the static headers', () => {
  const h = securityHeaders({ isHtml: true, html: built, origin: 'https://wallzz.ir' });
  assert.ok(h['Content-Security-Policy'].includes("frame-ancestors 'none'"));
  assert.ok(h['Content-Security-Policy'].includes('sha256-'), 'the script hash travels with the page');
  assert.equal(h['Reporting-Endpoints'], 'csp="https://wallzz.ir/__csp-report"');
  assert.equal(h['X-Frame-Options'], 'DENY');
  assert.match(h['Strict-Transport-Security'], /max-age=31536000/);
  assert.equal(h['X-Content-Type-Options'], 'nosniff');
});
test('report-only mode uses the report-only header and does not send X-Frame-Options', () => {
  const h = securityHeaders({ isHtml: true, html: built, mode: 'report-only', origin: 'https://x' });
  assert.ok(h['Content-Security-Policy-Report-Only']);
  assert.equal(h['Content-Security-Policy'], undefined);
  assert.equal(h['X-Frame-Options'], undefined);
});
test('non-HTML files (sw.js, json, images) get no CSP, only the static headers', () => {
  const h = securityHeaders({ isHtml: false });
  assert.equal(h['Content-Security-Policy'], undefined);
  assert.ok(h['Strict-Transport-Security']);
});
test('every HTML page of the real site gets a header policy after csp-build', () => {
  for (const f of ['index.html', 'admin.html', '404.html', 'offline.html', 'privacy.html', 'terms.html']) {
    const r = applyCsp(readFileSync(new URL('../' + f, import.meta.url), 'utf8'), f);
    assert.equal(r.error, null, f);
    assert.ok(headerPolicy(extractMetaCsp(r.html)).includes("frame-ancestors 'none'"), f);
  }
});

test('report-uri body -> one row: no query string, no ids, limits of client_errors respected', () => {
  const rows = cspReportRows({ 'csp-report': { 'document-uri': 'https://wallzz.ir/index.html?user=a@b.c#w-1', 'effective-directive': 'script-src-elem', 'blocked-uri': 'https://evil.example/x.js?token=SECRET', 'source-file': 'https://wallzz.ir/app.js?v=1', 'line-number': 12, 'column-number': 5 } });
  assert.equal(rows.length, 1);
  const r = rows[0];
  assert.equal(r.kind, 'resource');
  assert.match(r.fp, /^[a-z0-9]{3,16}$/);
  assert.equal(r.msg, 'CSP script-src-elem blocked https://evil.example/x.js');
  assert.equal(r.path, '/index.html');
  assert.equal(r.src, 'https://wallzz.ir/app.js');
  assert.deepEqual([r.line, r.col], [12, 5]);
  assert.ok(!JSON.stringify(r).includes('SECRET') && !JSON.stringify(r).includes('a@b.c'));
});
test('report-to body is understood; same violation = same fingerprint; extension noise is dropped', () => {
  const a = cspReportRows([{ type: 'csp-violation', body: { documentURL: 'https://wallzz.ir/', effectiveDirective: 'img-src', blockedURL: 'http://x.test/i.png', lineNumber: 0 } }]);
  const b = cspReportRows({ 'csp-report': { 'document-uri': 'https://wallzz.ir/other', 'effective-directive': 'img-src', 'blocked-uri': 'http://x.test/i.png' } });
  assert.equal(a[0].fp, b[0].fp);
  assert.equal(cspReportRows({ 'csp-report': { 'effective-directive': 'script-src', 'blocked-uri': 'chrome-extension://abc/x.js' } }).length, 0);
  assert.equal(cspReportRows({ 'csp-report': { 'effective-directive': 'script-src', 'blocked-uri': 'inline' } })[0].msg, 'CSP script-src blocked inline');
  assert.deepEqual(cspReportRows('garbage'), []);
  assert.deepEqual(cspReportRows(null), []);
  assert.ok(cspReportRows({ 'csp-report': { 'effective-directive': 'x'.repeat(500), 'blocked-uri': 'y'.repeat(900) } })[0].msg.length <= 300);
  assert.equal(cspReportRows(Array.from({ length: 20 }, () => ({ type: 'csp-violation', body: { effectiveDirective: 'a', blockedURL: 'b' } }))).length, 5);
});

test('worker: adds the headers to a page, forwards reports to client_errors once a minute, refuses wrong methods and big bodies', async () => {
  const calls = [];
  globalThis.fetch = async (req, init) => {
    if (typeof req === 'string') { calls.push({ url: req, init }); return new Response(null, { status: 201 }); }
    return new Response(built, { status: 200, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'max-age=600' } });
  };
  const env = { SUPABASE_URL: 'https://p.supabase.co/', SUPABASE_KEY: 'pk' }, tasks = [], ctx = { waitUntil: (p) => tasks.push(p) };
  const res = await worker.fetch(new Request('https://wallzz.ir/'), env, ctx);
  assert.ok(res.headers.get('content-security-policy').includes("frame-ancestors 'none'"));
  assert.equal(res.headers.get('cache-control'), 'max-age=600');
  assert.equal(await res.text(), built);
  const adminRes = await worker.fetch(new Request('https://wallzz.ir/admin.html'), env, ctx);
  assert.equal(adminRes.headers.get('cache-control'), 'no-store, private, max-age=0');
  assert.equal(adminRes.headers.get('pragma'), 'no-cache');
  assert.equal(adminRes.headers.get('x-robots-tag'), 'noindex, nofollow, noarchive');

  const body = JSON.stringify({ 'csp-report': { 'document-uri': 'https://wallzz.ir/', 'effective-directive': 'img-src', 'blocked-uri': 'https://w.test/a.png' } });
  const post = () => worker.fetch(new Request('https://wallzz.ir' + REPORT_PATH, { method: 'POST', body, headers: { 'content-type': 'application/csp-report' } }), env, ctx);
  assert.equal((await post()).status, 204);
  assert.equal((await post()).status, 204);
  await Promise.all(tasks);
  assert.equal(calls.length, 1, 'the same violation is not sent twice within a minute');
  assert.equal(calls[0].url, 'https://p.supabase.co/rest/v1/client_errors');
  assert.equal(calls[0].init.headers.apikey, 'pk');
  assert.equal((await worker.fetch(new Request('https://wallzz.ir' + REPORT_PATH), env, ctx)).status, 405);
  assert.equal((await worker.fetch(new Request('https://wallzz.ir' + REPORT_PATH, { method: 'POST', body: 'x', headers: { 'content-length': '99999' } }), env, ctx)).status, 413);
});


test('admin response is never cached and remains excluded from search indexing', () => {
  const h = securityHeaders({ isHtml: true, isAdmin: true, html: '<html></html>' });
  assert.equal(h['Cache-Control'], 'no-store, private, max-age=0');
  assert.equal(h.Pragma, 'no-cache');
  assert.equal(h['X-Robots-Tag'], 'noindex, nofollow, noarchive');
});
