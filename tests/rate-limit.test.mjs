import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { clientIp, createLimiter, restCaller, problem429 } from '../api/edge/rate-limit.mjs';

// an in-memory stand-in for rate_counters with the same rules as rl_hit / rl_peek (migrations 006, 014)
function fakeDb() {
  const n = {};
  return async (fn, a) => {
    const k = a.p_name + ':' + a.p_secs + ':' + a.p_who;
    if (fn === 'rl_hit') { const c = (n[k] || 0) + 1; if (c > a.p_max) return { status: 429, data: { code: 'PT429' } }; n[k] = c; return { status: 204, data: null }; }
    if (fn === 'rl_peek') return { status: 200, data: (n[k] || 0) >= a.p_max };
    return { status: 404, data: null };
  };
}

test('hit: allowed up to the maximum, then refused with the window length as retryAfter', async () => {
  const l = createLimiter(fakeDb());
  for (let i = 0; i < 3; i++) assert.equal((await l.hit('t', 'a', 3, 600)).ok, true);
  assert.deepEqual(await l.hit('t', 'a', 3, 600), { ok: false, retryAfter: 600 });
  assert.equal((await l.hit('t', 'b', 3, 600)).ok, true, 'another caller has its own counter');
});
test('failed-login pattern: peek first, count only failures; the caller over the limit is refused before the secret is compared', async () => {
  const l = createLimiter(fakeDb());
  let compared = 0;
  const attempt = async (ok) => {
    if (!(await l.peek('f', 'ip', 3, 600)).ok) return 429;
    compared++;
    if (ok) return 200;
    await l.hit('f', 'ip', 3, 600); return 401;
  };
  assert.equal(await attempt(true), 200);
  assert.equal(await attempt(true), 200);                         // honest calls are not counted
  for (let i = 0; i < 3; i++) assert.equal(await attempt(false), 401);
  assert.equal(await attempt(false), 429);
  assert.equal(await attempt(true), 429, 'even the right secret is refused from a blocked address, until the window ends');
  assert.equal(compared, 5, 'no comparison happened after the block');
});
test('fails open: a database error, a network error or a missing function never blocks a request', async () => {
  for (const c of [async () => ({ status: 500, data: null }), async () => ({ status: 404, data: null }), async () => { throw new Error('down'); }]) {
    const l = createLimiter(c);
    const h = await l.hit('x', 'a', 1, 60), p = await l.peek('x', 'a', 1, 60);
    assert.equal(h.ok, true); assert.ok(h.error);
    assert.equal(p.ok, true); assert.ok(p.error);
  }
});
test('clientIp: cf-connecting-ip first, forged x-forwarded-for entries after the first are ignored, IPv6 grouped by /64', () => {
  assert.equal(clientIp(new Headers({ 'cf-connecting-ip': '1.2.3.4', 'x-forwarded-for': '9.9.9.9' })), '1.2.3.4');
  assert.equal(clientIp(new Headers({ 'x-forwarded-for': '5.6.7.8, 10.0.0.1' })), '5.6.7.8');
  assert.equal(clientIp(new Headers({ 'cf-connecting-ip': '2001:db8:1:2:aaaa:bbbb:cccc:dddd' })), '2001:db8:1:2::/64');
  assert.equal(clientIp(new Headers({ 'cf-connecting-ip': '2001:db8:1:2:ffff::1' })), '2001:db8:1:2::/64');
  assert.equal(clientIp(new Headers()), null);
  assert.equal(clientIp({ 'x-real-ip': '7.7.7.7' }), '7.7.7.7');
});
test('restCaller sends the service key as apikey and Bearer, to /rest/v1/rpc/<name>', async () => {
  let seen;
  const c = restCaller('https://p.supabase.co/', 'SK', async (u, i) => { seen = { u, i }; return new Response('true', { status: 200 }); });
  const r = await c('rl_peek', { p_name: 'a' });
  assert.equal(seen.u, 'https://p.supabase.co/rest/v1/rpc/rl_peek');
  assert.equal(seen.i.headers.apikey, 'SK'); assert.equal(seen.i.headers.Authorization, 'Bearer SK');
  assert.deepEqual(r, { status: 200, data: true });
});
test('problem429 is a problem+json with Retry-After', () => {
  const p = problem429(600);
  assert.equal(p.status, 429); assert.equal(p.headers['Retry-After'], '600'); assert.equal(p.body.status, 429);
});

test('both Edge Functions are wired to the limiter; migration 014 is service-role only', () => {
  const push = readFileSync(new URL('../supabase/functions/send-push/index.ts', import.meta.url), 'utf8');
  const api = readFileSync(new URL('../api/edge/index.ts', import.meta.url), 'utf8');
  assert.ok(push.includes('limiter.peek(AUTH_FAIL.name') && push.includes('limiter.hit(AUTH_FAIL.name'));
  assert.ok(push.indexOf('limiter.peek(') < push.indexOf('await who(req)'), 'looked at BEFORE the secret is compared');
  assert.ok(api.includes('limiter.hit(write ? "api-w" : "api-r"'));
  assert.ok(api.indexOf('limiter.hit(') < api.indexOf('createRouter({'), 'limited before any work is done');
  const sql = readFileSync(new URL('../supabase/migrations/014_rl_peek.sql', import.meta.url), 'utf8');
  assert.match(sql, /revoke execute on function rl_peek\(text, text, int, int\) from public, anon, authenticated/);
  assert.match(sql, /grant\s+execute on function rl_peek\(text, text, int, int\) to service_role/);
});

test('SQL migration version prefixes are unique', () => {
  const dir = new URL('../supabase/migrations/', import.meta.url);
  const files = readdirSync(dir).filter((name) => name.endsWith('.sql'));
  const versions = files.map((name) => {
    const m = /^(\d+)_.*\.sql$/.exec(name);
    assert.ok(m, `invalid migration filename: ${name}`);
    return [m[1], name];
  });
  const seen = new Map();
  for (const [version, name] of versions) {
    assert.ok(!seen.has(version), `migration version ${version} is duplicated by ${seen.get(version)} and ${name}`);
    seen.set(version, name);
  }
});
