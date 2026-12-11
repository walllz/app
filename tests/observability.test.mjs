import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { scrubString, sanitize, REQUEST_ID_RE } from '../src/observability/redact.mjs';
import { createLogger, memorySink } from '../src/observability/logger.mjs';
import { createRouter } from '../api/router.mjs';
import { routes } from '../api/routes.mjs';
import { AppError } from '../src/services/errors.js';
import { parseLines, summarize, evaluate, percentile, fingerprint } from '../tools/log-report.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const b64u = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const JWT = `${b64u({ alg: 'HS256' })}.${b64u({ role: 'anon' })}.signature_part_here`;

test('redaction removes e-mail, JWT, Supabase keys, bearer tokens, phone numbers and query strings', () => {
  const s = scrubString(`mail a.b@example.com key sb_secret_abcdefgh tok ${JWT} Bearer abc.def-ghi phone 09123456789 see https://wallzz.ir/x?token=1#frag`);
  assert.ok(!/a\.b@example/.test(s));
  assert.ok(!/sb_secret_abc/.test(s));
  assert.ok(!/signature_part/.test(s));
  assert.ok(!/abc\.def-ghi/.test(s));
  assert.ok(!/09123456789/.test(s));
  assert.ok(!/token=1/.test(s) && !/#frag/.test(s));
  assert.match(s, /\[email\]/); assert.match(s, /\[key\]/); assert.match(s, /\[token\]/); assert.match(s, /\[phone\]/);
});

test('sanitize drops values under secret-like keys, caps depth and length', () => {
  const v = sanitize({ authorization: 'Bearer x', nested: { apikey: 'k', ok: 'fine' }, long: 'a'.repeat(900) });
  assert.equal(v.authorization, '[redacted]');
  assert.equal(v.nested.apikey, '[redacted]');
  assert.equal(v.nested.ok, 'fine');
  assert.ok(v.long.length <= 501);
  let deep = { a: { b: { c: { d: { e: 1 } } } } };
  assert.equal(sanitize(deep).a.b.c.d, '[depth]');
});

test('request id rule: 8 to 64 safe characters only', () => {
  assert.ok(REQUEST_ID_RE.test('abcd1234'));
  assert.ok(!REQUEST_ID_RE.test('short'));
  assert.ok(!REQUEST_ID_RE.test('has space and ! chars'));
  assert.ok(!REQUEST_ID_RE.test('x'.repeat(65)));
});

test('logger: one JSON line per event with the base fields; levels filter; child adds context', () => {
  const m = memorySink();
  const log = createLogger({ service: 'api', env: 'staging', release: '1.2.3', level: 'warn', sink: m.sink, now: () => new Date('2026-12-11T00:00:00Z') });
  log.info('dropped', {});
  log.warn('kept', { a: 1 });
  log.child({ request_id: 'rid-123456' }).error('boom', { status: 500 });
  const [w, e] = m.parsed();
  assert.equal(m.lines.length, 2);
  assert.deepEqual(Object.keys(w).sort(), ['a', 'env', 'event', 'level', 'release', 'service', 'ts'].sort());
  assert.equal(w.ts, '2026-12-11T00:00:00.000Z');
  assert.equal(e.request_id, 'rid-123456');
});

test('logger: errors are reduced to name, message, kind, status; stack only outside production', () => {
  const dev = memorySink();
  const err = new AppError('server', 'SQL failed for a.b@example.com', { status: 503 });
  createLogger({ service: 'api', env: 'staging', sink: dev.sink }).error('x', { error: err });
  const d = dev.parsed()[0].error;
  assert.equal(d.kind, 'server');
  assert.equal(d.status, 503);
  assert.ok(!d.message.includes('a.b@example.com'));
  assert.ok(d.stack, 'stack in staging');
  const prod = memorySink();
  createLogger({ service: 'api', env: 'production', sink: prod.sink }).error('x', { error: err });
  assert.equal(prod.parsed()[0].error.stack, undefined);
});

test('logger: a failing sink never throws into the request', () => {
  const log = createLogger({ service: 'api', sink: () => { throw new Error('disk full'); } });
  assert.doesNotThrow(() => log.info('x', {}));
});

test('drift check: the browser copy in errlog.js uses the same redaction rules (run with WALLZZ_APP=<app folder>)', { skip: !process.env.WALLZZ_APP }, () => {
  const errlog = readFileSync(join(process.env.WALLZZ_APP, 'errlog.js'), 'utf8');
  for (const token of ['sb_(publishable|secret)_', 'eyJ[\\w-]{5,}', '[email]', '[token]', '[key]', '[long]']) {
    assert.ok(errlog.includes(token), 'errlog.js lacks: ' + token);
  }
});

/* ---- router integration ---- */
const db = { async rpc() { throw new AppError('server', 'relation "wallpapers" does not exist for user a@b.co'); }, async insert() {} };
const okDb = { async rpc() { return []; }, async insert() {} };
const missingDb = { async rpc() { return null; }, async insert() {} };
function harness(database) {
  const m = memorySink();
  const logger = createLogger({ service: 'api', env: 'staging', release: '1.9.94', sink: m.sink });
  return { m, router: createRouter({ routes, db: database, allowedOrigins: [], logger }) };
}

test('router: every response has X-Request-Id; a safe incoming id is kept; an unsafe one is replaced', async () => {
  const { router } = harness(okDb);
  const kept = await router.handle({ method: 'GET', url: '/v1/wallpapers', headers: { 'x-request-id': 'client-req-0001' } });
  assert.equal(kept.headers['X-Request-Id'], 'client-req-0001');
  const replaced = await router.handle({ method: 'GET', url: '/v1/wallpapers', headers: { 'x-request-id': 'bad id!!' } });
  assert.notEqual(replaced.headers['X-Request-Id'], 'bad id!!');
  assert.match(replaced.headers['X-Request-Id'], /^[0-9a-f-]{36}$/);
});

test('router: problem bodies carry request_id, and it matches the header', async () => {
  const { router } = harness(missingDb);
  const res = await router.handle({ method: 'GET', url: '/v1/wallpapers/nope', headers: { 'x-request-id': 'rid-abcdef12' } });
  assert.equal(res.status, 404);
  assert.equal(res.body.request_id, 'rid-abcdef12');
});

test('router: one access line per request, with the route template, not the raw path or query', async () => {
  const { router, m } = harness(missingDb);
  await router.handle({ method: 'GET', url: '/v1/wallpapers/secret-slug-123?token=zzz', headers: {} });
  const line = m.parsed().find((r) => r.event === 'http.request');
  assert.ok(line, 'http.request logged');
  assert.equal(line.route, 'getWallpaper');
  assert.equal(line.template, '/wallpapers/{slug}');
  assert.equal(line.status, 400, 'unknown query parameter is rejected');
  assert.equal(line.version, 'v1');
  assert.equal(typeof line.duration_ms, 'number');
  assert.ok(!m.lines.join('\n').includes('zzz'), 'query string not logged');
});

test('router: a database failure is logged as api.error with a scrubbed message, and the client sees no detail', async () => {
  const { router, m } = harness(db);
  const res = await router.handle({ method: 'GET', url: '/v1/notifications', headers: {} });
  assert.equal(res.status, 502);
  assert.ok(!JSON.stringify(res.body).includes('relation'), 'no database text in the response');
  const err = m.parsed().find((r) => r.event === 'api.error');
  assert.ok(err, 'api.error logged');
  assert.equal(err.level, 'error');
  assert.equal(err.error_kind, 'server');
  assert.ok(!err.error.message.includes('a@b.co'), 'e-mail scrubbed');
  assert.equal(err.request_id, res.body.request_id);
});

test('router: a client-side backend error is a warning, not an error', async () => {
  const badInput = { async rpc() { throw new AppError('client', 'invalid input', { status: 400 }); }, async insert() {} };
  const { router, m } = harness(badInput);
  const res = await router.handle({ method: 'GET', url: '/v1/notifications', headers: {} });
  assert.equal(res.status, 400);
  const line = m.parsed().find((r) => r.event === 'api.backend_error');
  assert.equal(line.level, 'warn');
});

test('router: bearer tokens and request bodies never appear in any log line', async () => {
  const { router, m } = harness(okDb);
  const token = 'tok_' + 'x'.repeat(30);
  await router.handle({ method: 'GET', url: '/v1/me/sync', headers: { authorization: 'Bearer ' + token } });
  await router.handle({ method: 'POST', url: '/v1/events', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ev: 'open', route: 'x@y.com' }) });
  const all = m.lines.join('\n');
  assert.ok(!all.includes(token), 'token not logged');
  assert.ok(!all.includes('x@y.com'), 'body not logged');
});

/* ---- reporter ---- */
const sample = [
  { level: 'info', event: 'http.request', route: 'listWallpapers', status: 200, duration_ms: 10 },
  { level: 'info', event: 'http.request', route: 'listWallpapers', status: 200, duration_ms: 30 },
  { level: 'info', event: 'http.request', route: 'listWallpapers', status: 200, duration_ms: 500 },
  // a failing request is one access line with status 502 (the source of the error rate) plus its error line
  { level: 'info', event: 'http.request', route: 'getWallpaper', status: 502, duration_ms: 20 },
  { level: 'error', event: 'api.error', route: 'getWallpaper', status: 502, error: { name: 'AppError', message: 'boom 1' } },
  { level: 'info', event: 'http.request', route: 'getWallpaper', status: 502, duration_ms: 25 },
  { level: 'error', event: 'api.error', route: 'getWallpaper', status: 502, error: { name: 'AppError', message: 'boom 2' } },
  { level: 'warn', event: 'api.backend_error', route: 'getWallpaper', status: 400, error: { name: 'AppError', message: 'bad' } },
];
sample.forEach((r) => (r.ts = '2026-12-11T00:00:00Z'));

test('reporter: percentiles, error rate and per-route numbers', () => {
  assert.equal(percentile([1, 2, 3, 4], 50), 2);
  assert.equal(percentile([], 50), null);
  const s = summarize(sample);
  assert.equal(s.requests, 5);
  assert.equal(s.server_errors, 2);
  assert.equal(s.routes.listWallpapers.count, 3);
  assert.equal(s.routes.listWallpapers.p95_ms, 500);
  assert.equal(s.routes.getWallpaper.errors, 2);
  assert.equal(s.by_level.error, 2);
});

test('reporter: same message with different numbers is one fingerprint', () => {
  assert.equal(fingerprint({ event: 'e', error: { name: 'N', message: 'slow 12ms' } }), fingerprint({ event: 'e', error: { name: 'N', message: 'slow 99ms' } }));
  const s = summarize(sample);
  assert.equal(s.top_errors[0].count, 2);
});

test('reporter: thresholds only fire with enough requests', () => {
  const s = summarize(sample);
  assert.deepEqual(evaluate(s, { minRequests: 100 }), []);
  const alerts = evaluate(s, { minRequests: 1, maxErrorRate: 0.1, maxP95Ms: 100 });
  assert.ok(alerts.some((a) => /server error rate/.test(a)));
  assert.ok(alerts.some((a) => /p95 latency/.test(a)));
});

test('reporter CLI: reads a file, skips non-JSON lines, exits 1 on a breach', () => {
  const dir = mkdtempSync(join(tmpdir(), 'wz-log-'));
  const file = join(dir, 'api.log');
  writeFileSync(file, 'deploy started\n' + sample.map((r) => JSON.stringify(r)).join('\n') + '\n');
  const cli = join(here, '..', 'tools', 'log-report.mjs');
  let code = 0, out = '';
  try {
    out = execFileSync('node', [cli, file, '--min-requests', '1', '--max-error-rate', '0.01'], { encoding: 'utf8' });
  } catch (e) {
    code = e.status; out = e.stdout;
  }
  assert.equal(code, 1);
  assert.match(out, /ALERT server error rate/);
  assert.equal(parseLines('nope\n{"a":1}\n').length, 1);
});
