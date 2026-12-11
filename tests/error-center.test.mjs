import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createErrorCenter, classify, fingerprint, messageFor, normalize, POLICY, MESSAGES } from '../src/observability/error-center.js';
import { guardEdge, PublicError } from '../src/observability/edge-guard.mjs';
import { createLogger, memorySink } from '../src/observability/logger.mjs';
import { AppError, fromResponse, isAppError } from '../src/services/errors.js';
import { createHttp } from '../src/services/http.js';
import { createTelemetryService } from '../src/services/telemetry.service.js';
import { createRouter } from '../api/router.mjs';
import { routes } from '../api/routes.mjs';
import * as S from '../api/schemas.mjs';

const b64u = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const JWT = `${b64u({ alg: 'HS256' })}.${b64u({ role: 'anon' })}.signature_part_here`;

function setup(over = {}) {
  const m = memorySink();
  const reports = [];
  const notices = [];
  let t = 1000;
  const center = createErrorCenter({
    logger: createLogger({ service: 'web', level: 'debug', sink: m.sink }),
    report: (row) => reports.push(row),
    onNotice: (n) => notices.push(n),
    getContext: () => ({ path: '/home?x=1', app_ver: '1.9.90', ua: 'UA', pwa: true }),
    now: () => t,
    ...over,
  });
  return { center, m, reports, notices, tick: (ms) => (t += ms) };
}

test('classify: AppError kinds follow the policy; 429 is a rate limit; foreign errors are unknown', () => {
  for (const k of ['network', 'auth', 'notfound', 'client', 'server']) {
    const c = classify(new AppError(k, 'x'));
    assert.equal(c.kind, k);
    assert.equal(c.report, POLICY[k].report);
  }
  assert.equal(classify(new AppError('client', 'x', { status: 429 })).key, 'ratelimit');
  assert.equal(classify(new TypeError('x is undefined')).kind, 'unknown');
  assert.equal(classify({ name: 'AppError', kind: 'bogus', message: 'x' }).kind, 'unknown');
});

test('only server and unknown failures are reported; network, auth, notfound and client are only logged', () => {
  const { center, reports, m } = setup();
  for (const k of ['network', 'auth', 'notfound', 'client']) center.handle(new AppError(k, 'oops ' + k));
  assert.equal(reports.length, 0);
  assert.equal(m.lines.length, 4);
  center.handle(new AppError('server', 'boom', { status: 503 }));
  center.handle(new TypeError('cannot read x'));
  assert.equal(reports.length, 2);
});

test('the report row fits the client_errors schema (keys and lengths) and carries the request id', () => {
  const { center, reports } = setup();
  const e = new AppError('server', 'catalog failed '.repeat(80), { status: 502, path: '/rest/v1/rpc/catalog_json?a=1', requestId: 'req-abcdef12' });
  e.stack = 'AppError\n  at x '.repeat(600);
  center.breadcrumb('route:home');
  center.handle(e, { source: 'api' });
  const row = reports[0];
  const spec = S.ClientError.properties;
  for (const [k, v] of Object.entries(row)) {
    assert.ok(k in spec, `unknown column ${k}`);
    if (spec[k].maxLength) assert.ok(String(v).length <= spec[k].maxLength + 1, `${k} too long`);
  }
  for (const k of S.ClientError.required) assert.ok(row[k], `${k} missing`);
  assert.ok(spec.kind.enum.includes(row.kind));
  assert.match(row.msg, /\[req req-abcdef12\]$/);
  assert.match(row.stack, /trail: route:home/);
  assert.equal(row.app_ver, '1.9.90');
});

test('nothing secret reaches the log line or the report row', () => {
  const { center, reports, m } = setup();
  const msg = `fail a.b@example.com ${JWT} Bearer abc.def-ghi 09123456789 sb_secret_abcdefgh https://x.io/p?token=1`;
  const e = new Error(msg);
  e.stack = msg;
  center.handle(e);
  const all = m.lines.join('\n') + JSON.stringify(reports);
  for (const bad of ['a.b@example', 'signature_part', 'abc.def-ghi', '09123456789', 'sb_secret_abc', 'token=1']) assert.ok(!all.includes(bad), bad);
});

test('notice: text in the user language, request id appended, both languages complete', () => {
  let lang = 'fa';
  const { center, notices } = setup({ getLang: () => lang });
  center.handle(new AppError('server', 'x', { requestId: 'req-abcdef12' }));
  assert.match(notices[0].text, /کد پیگیری: req-abcdef12/);
  assert.equal(notices[0].retryable, true);
  lang = 'en';
  center.handle(new AppError('network', 'down'));
  assert.equal(notices[1].text, MESSAGES.en.network);
  assert.deepEqual(Object.keys(MESSAGES.fa).sort(), Object.keys(MESSAGES.en).sort());
  assert.equal(messageFor('nonsense', 'en'), MESSAGES.en.unknown);
});

test('silent handling logs and reports but shows nothing; the later loud call shows it without a second report', () => {
  const { center, reports, notices, m } = setup();
  const e = new AppError('server', 'boom', { status: 500 });
  center.handle(e, { source: 'api', silent: true }); // transport hook
  assert.equal(notices.length, 0);
  center.handle(e); // UI catch
  assert.equal(notices.length, 1);
  assert.equal(reports.length, 1);
  assert.equal(m.lines.length, 1);
});

test('repeats within the window are reported once; a different error is reported; after the window it is reported again', () => {
  const { center, reports, tick } = setup();
  center.handle(new Error('item 12 failed'));
  center.handle(new Error('item 98 failed')); // same fingerprint (digits removed)
  assert.equal(reports.length, 1);
  center.handle(new Error('other problem'));
  assert.equal(reports.length, 2);
  tick(31000);
  center.handle(new Error('item 5 failed'));
  assert.equal(reports.length, 3);
});

test('flood limit: at most maxReports per window', () => {
  const { center, reports, tick } = setup({ maxReports: 3 });
  for (let i = 0; i < 10; i++) center.handle(new Error('distinct error ' + 'abcdefghij'[i]));
  assert.equal(reports.length, 3);
  tick(61000);
  center.handle(new Error('after the window'));
  assert.equal(reports.length, 4);
});

test('noise is ignored: ResizeObserver, cross-origin Script error, aborts, extensions', () => {
  const { center, reports, m } = setup();
  for (const x of ['ResizeObserver loop completed with undelivered notifications.', 'Script error.', Object.assign(new Error('x'), { name: 'AbortError' }), new Error('boom at chrome-extension://abc/x.js')]) {
    assert.equal(center.handle(x).ignored, true);
  }
  assert.equal(reports.length + m.lines.length, 0);
});

test('anything can be thrown: strings, objects, undefined, circular objects', () => {
  const { center } = setup();
  const circ = {};
  circ.self = circ;
  for (const x of ['plain string', { code: 5 }, undefined, null, 42, circ]) {
    const r = center.handle(x);
    assert.ok(!r.failed, String(x));
    assert.equal(r.kind, 'unknown');
  }
  assert.equal(normalize('s').message, 's');
});

test('the handler never throws, even when the report channel, the notice callback and getContext all fail', () => {
  const { center } = setup({
    report: () => { throw new Error('report down'); },
    onNotice: () => { throw new Error('ui down'); },
    getContext: () => { throw new Error('ctx down'); },
  });
  assert.doesNotThrow(() => center.handle(new Error('real problem')));
});

test('a rejected report promise is swallowed (no new unhandled rejection)', async () => {
  const { center } = setup({ report: () => Promise.reject(new Error('net')) });
  let unhandled = false;
  const on = () => (unhandled = true);
  process.once('unhandledRejection', on);
  center.handle(new Error('x'));
  await new Promise((r) => setTimeout(r, 20));
  process.off('unhandledRejection', on);
  assert.equal(unhandled, false);
});

test('install(): window error, unhandledrejection and script load failures; uninstall removes them', () => {
  const { center, reports, notices } = setup();
  const handlers = {};
  const target = {
    addEventListener: (n, fn) => (handlers[n] = fn),
    removeEventListener: (n) => delete handlers[n],
  };
  const off = center.install(target);
  handlers.error({ error: new TypeError('boom'), filename: 'https://wallzz.ir/app.js?v=1', lineno: 42 });
  handlers.unhandledrejection({ reason: new AppError('server', 'rpc died', { status: 500 }) });
  handlers.error({ target: { tagName: 'SCRIPT', src: 'https://wallzz.ir/chunk.js' } });
  handlers.error({ target: { tagName: 'IMG', src: 'https://wallzz.ir/a.jpg' } });
  assert.deepEqual(reports.map((r) => r.kind), ['error', 'rejection', 'resource']);
  assert.equal(reports[0].line, 42);
  assert.ok(!reports[0].src.includes('?v=1'));
  assert.equal(notices.length, 2); // resources never show a message
  off();
  assert.deepEqual(Object.keys(handlers), []);
  assert.equal(typeof center.install(null), 'function');
});

test('guard(): errors go to the center and the caller gets the fallback', async () => {
  const { center, notices } = setup();
  const load = center.guard(async () => { throw new AppError('network', 'down'); }, { fallback: [] });
  assert.deepEqual(await load(), []);
  assert.equal(notices.length, 1);
  assert.equal(await center.guard(async (x) => x * 2)(4), 8);
});

test('breadcrumbs keep only the last N entries', () => {
  const { center } = setup({ maxBreadcrumbs: 3 });
  for (let i = 0; i < 6; i++) center.breadcrumb('step ' + i);
  assert.deepEqual(center.breadcrumbs().map((b) => b.m), ['step 3', 'step 4', 'step 5']);
});

test('fingerprint groups numbers and uuids together but keeps kinds apart', () => {
  assert.equal(fingerprint('server', 'item 1 failed'), fingerprint('server', 'item 22 failed'));
  assert.notEqual(fingerprint('server', 'item 1 failed'), fingerprint('unknown', 'item 1 failed'));
  assert.equal(fingerprint('server', 'id 123e4567-e89b-12d3-a456-426614174000 gone'), fingerprint('server', 'id 00000000-0000-0000-0000-000000000000 gone'));
});

// ---- services/errors.js and http.js ----

test('fromResponse: reads RFC 9457 problems (detail, request_id, type) and the X-Request-Id header', () => {
  const body = JSON.stringify({ type: 'https://wallzz.ir/problems/too-many-requests', title: 'Too many requests', status: 429, detail: 'Try again later.', request_id: 'req-body-1234' });
  const e = fromResponse({ status: 429, headers: { get: () => null } }, body, '/v1/x');
  assert.equal(e.message, 'Try again later.');
  assert.equal(e.requestId, 'req-body-1234');
  assert.equal(e.code, 'too-many-requests');
  assert.equal(e.kind, 'client');
  const h = fromResponse({ status: 500, headers: { get: (n) => (n === 'x-request-id' ? 'req-header-1234' : null) } }, 'not json', '/v1/x');
  assert.equal(h.requestId, 'req-header-1234');
  assert.equal(h.kind, 'server');
  const legacy = fromResponse({ status: 404 }, JSON.stringify({ message: 'nope' }), '/rest/v1/x'); // no headers object at all
  assert.equal(legacy.message, 'nope');
  assert.equal(legacy.requestId, '');
  assert.ok(isAppError(legacy));
});

test('http: onError sees every failure, a throwing observer does not change the error', async () => {
  const seen = [];
  const mk = (fetchImpl) => createHttp({ baseUrl: 'https://p.supabase.co', anonKey: 'sb_publishable_t', fetchImpl, onError: (e) => { seen.push(e.kind); throw new Error('observer bug'); }, onServerError: () => { throw new Error('observer bug'); } });
  await assert.rejects(mk(async () => { throw new Error('offline'); }).rpc('x'), (e) => e.kind === 'network');
  await assert.rejects(mk(async () => ({ ok: false, status: 503, text: async () => '{}' })).rpc('x'), (e) => e.kind === 'server');
  assert.deepEqual(seen, ['network', 'server']);
});

test('telemetry.reportError: a failing post does not reject (no report loop)', async () => {
  let unhandled = false;
  const on = () => (unhandled = true);
  process.once('unhandledRejection', on);
  const t = createTelemetryService({ http: { enabled: true, post: () => Promise.reject(new Error('down')) } });
  t.reportError({ kind: 'error', msg: 'x' });
  await new Promise((r) => setTimeout(r, 20));
  process.off('unhandledRejection', on);
  assert.equal(unhandled, false);
});

test('end to end: a 502 problem from the API reaches the user with the same request id the server logged', async () => {
  const m = memorySink();
  const router = createRouter({
    routes,
    allowedOrigins: ['https://wallzz.ir'],
    logger: createLogger({ service: 'api', level: 'debug', sink: m.sink }),
    db: { rpc: async () => { throw Object.assign(new Error('relation "secret_table" does not exist'), { kind: 'server', status: 500 }); }, insert: async () => {} },
  });
  const r = await router.handle({ method: 'GET', url: '/v1/wallpapers', headers: { origin: 'https://wallzz.ir', 'x-request-id': 'client-id-12345' } });
  assert.ok(r.status >= 500);
  const res = { status: r.status, headers: { get: (n) => r.headers[n.replace(/(^|-)(\w)/g, (_, a, b) => a + b.toUpperCase())] }, };
  const e = fromResponse(res, JSON.stringify(r.body), '/v1/wallpapers');
  const { center, notices } = setup();
  center.handle(e);
  assert.equal(e.requestId, 'client-id-12345');
  assert.match(notices[0].text, /client-id-12345/);
  assert.ok(m.parsed().some((l) => l.request_id === 'client-id-12345' && l.level === 'error'));
  assert.ok(!JSON.stringify(r.body).includes('secret_table'));
  assert.ok(!notices[0].text.includes('secret_table'));
});

test('CORS: the browser may send and read X-Request-Id', async () => {
  const router = createRouter({ routes, allowedOrigins: ['https://wallzz.ir'], db: { rpc: async () => ({}), insert: async () => {} } });
  const pre = await router.handle({ method: 'OPTIONS', url: '/v1/wallpapers', headers: { origin: 'https://wallzz.ir' } });
  assert.match(pre.headers['Access-Control-Allow-Headers'], /X-Request-Id/);
  assert.match(pre.headers['Access-Control-Expose-Headers'], /X-Request-Id/);
  const other = await router.handle({ method: 'OPTIONS', url: '/v1/wallpapers', headers: { origin: 'https://evil.example' } });
  assert.equal(other.headers['Access-Control-Expose-Headers'], undefined);
});

// ---- edge guard ----

const req = (headers = {}) => new Request('https://x.test/fn', { method: 'POST', headers });

test('guardEdge: success gets a request id header and one access line', async () => {
  const m = memorySink();
  const h = guardEdge(async () => Response.json({ ok: 1 }), { service: 'send-push', logger: createLogger({ service: 'send-push', level: 'debug', sink: m.sink }) });
  const res = await h(req());
  assert.equal(res.status, 200);
  assert.match(res.headers.get('x-request-id'), /^[0-9a-f-]{36}$/);
  const [l] = m.parsed();
  assert.equal(l.event, 'http.request');
  assert.equal(l.request_id, res.headers.get('x-request-id'));
  assert.equal(l.service, 'send-push');
});

test('guardEdge: unexpected errors become a generic 500 with the id; the cause is only in the log, scrubbed', async () => {
  const m = memorySink();
  const h = guardEdge(async () => { throw new Error(`db password=hunter2 for a.b@example.com via ${JWT}`); }, { service: 'send-push', logger: createLogger({ service: 'send-push', level: 'debug', sink: m.sink, env: 'production' }) });
  const res = await h(req({ 'x-request-id': 'trace-abcdef12' }));
  const body = await res.json();
  assert.equal(res.status, 500);
  assert.deepEqual(body, { error: 'Unexpected error.', request_id: 'trace-abcdef12' });
  assert.equal(res.headers.get('x-request-id'), 'trace-abcdef12');
  const line = m.lines.join('');
  assert.match(line, /send-push\.failed/);
  assert.ok(!/hunter2|a\.b@example|signature_part/.test(line));
  assert.ok(!/stack/.test(line)); // production: no stack
});

test('guardEdge: PublicError passes its safe text through and is not logged as a failure', async () => {
  const m = memorySink();
  const h = guardEdge(async () => { throw new PublicError(404, 'notification not found'); }, { service: 'send-push', logger: createLogger({ service: 'send-push', level: 'debug', sink: m.sink }) });
  const res = await h(req());
  assert.equal(res.status, 404);
  assert.equal((await res.json()).error, 'notification not found');
  assert.equal(m.parsed()[0].event, 'http.request');
  assert.equal(m.parsed()[0].status, 404);
});

test('guardEdge: an unsafe incoming request id is replaced; a handler that returns nothing is a 500', async () => {
  const h = guardEdge(async () => undefined, { service: 'send-push', logger: createLogger({ service: 'x', level: 'silent' }) });
  const res = await h(req({ 'x-request-id': 'bad id with spaces!' }));
  assert.equal(res.status, 500);
  assert.notEqual(res.headers.get('x-request-id'), 'bad id with spaces!');
  assert.throws(() => guardEdge(async () => new Response()), /service is required/);
});
