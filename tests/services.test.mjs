import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHttp } from '../src/services/http.js';
import { createServices } from '../src/services/index.js';
import { validateCatalog } from '../src/services/contracts.js';
import { AppError } from '../src/services/errors.js';

const CLOUD = { url: 'https://proj.supabase.co/', anonKey: 'sb_publishable_test' };
const GOOD = { wallpapers: [{ id: 'w1', title: 'x', type: 'img' }], categories: [], authors: [], collections: [] };

function fakeFetch(handler) {
  const calls = [];
  const fn = async (url, opts) => {
    calls.push({ url, opts });
    return handler(url, opts);
  };
  fn.calls = calls;
  return fn;
}
const res = (status, body) => ({ ok: status >= 200 && status < 300, status, text: async () => (typeof body === 'string' ? body : JSON.stringify(body)) });

test('http: strips trailing slash, sends publishable key only in apikey (not Bearer)', async () => {
  const f = fakeFetch(() => res(200, { ok: 1 }));
  const http = createHttp({ baseUrl: CLOUD.url, anonKey: CLOUD.anonKey, fetchImpl: f });
  await http.rpc('catalog_json');
  const { url, opts } = f.calls[0];
  assert.equal(url, 'https://proj.supabase.co/rest/v1/rpc/catalog_json');
  assert.equal(opts.headers.apikey, CLOUD.anonKey);
  assert.equal(opts.headers.Authorization, undefined);
});

test('http: uses session token when present', async () => {
  const f = fakeFetch(() => res(200, null));
  const http = createHttp({ baseUrl: CLOUD.url, anonKey: CLOUD.anonKey, fetchImpl: f, getAccessToken: async () => 'tok' });
  await http.rpc('my_sync');
  assert.equal(f.calls[0].opts.headers.Authorization, 'Bearer tok');
});

test('http: maps status codes to error kinds and reports 5xx', async () => {
  const reported = [];
  const cases = [[401, 'auth'], [403, 'auth'], [404, 'notfound'], [400, 'client'], [429, 'client'], [503, 'server']];
  for (const [status, kind] of cases) {
    const http = createHttp({
      baseUrl: CLOUD.url, anonKey: CLOUD.anonKey,
      fetchImpl: fakeFetch(() => res(status, { message: 'nope' })),
      onServerError: (e) => reported.push(e.kind),
    });
    await assert.rejects(http.rpc('x'), (e) => e instanceof AppError && e.kind === kind && e.status === status);
  }
  assert.deepEqual(reported, ['server']);
});

test('http: network failure becomes kind network', async () => {
  const http = createHttp({
    baseUrl: CLOUD.url, anonKey: CLOUD.anonKey,
    fetchImpl: async () => { throw new TypeError('Failed to fetch'); },
  });
  await assert.rejects(http.rpc('x'), (e) => e.kind === 'network');
});

test('http: disabled when url or key missing; never calls fetch', async () => {
  const f = fakeFetch(() => res(200, null));
  const http = createHttp({ baseUrl: '', anonKey: '', fetchImpl: f });
  assert.equal(http.enabled, false);
  await assert.rejects(http.rpc('x'), (e) => e.kind === 'network');
  assert.equal(f.calls.length, 0);
});

test('catalog: static provider reads static file, never cloud', async () => {
  const f = fakeFetch(() => res(200, GOOD));
  const svc = createServices({
    cloud: CLOUD, provider: 'static', fetchImpl: f,
    staticFetch: async () => ({ static: true }),
    cache: { save() {}, read: () => null },
  });
  assert.deepEqual(await svc.catalog.load(), { static: true });
  assert.equal(f.calls.length, 0);
});

test('catalog: cloud success validates, caches and marks _cloud', async () => {
  let saved = null;
  const svc = createServices({
    cloud: CLOUD, provider: 'supabase', fetchImpl: fakeFetch(() => res(200, GOOD)),
    staticFetch: async () => { throw new Error('should not run'); },
    cache: { save: (c) => (saved = c), read: () => null },
  });
  const c = await svc.catalog.load();
  assert.equal(c._cloud, 1);
  assert.equal(saved.wallpapers.length, 1);
});

test('catalog: network error falls back to last good cache', async () => {
  const cached = { wallpapers: [], _cloud: 1 };
  const svc = createServices({
    cloud: CLOUD, provider: 'supabase',
    fetchImpl: async () => { throw new TypeError('offline'); },
    staticFetch: async () => { throw new Error('no'); },
    cache: { save() {}, read: () => cached },
  });
  assert.equal(await svc.catalog.load(), cached);
});

test('catalog: invalid cloud shape is rejected, not rendered, and falls back', async () => {
  const bad = { wallpapers: [{ id: '', title: 1, type: 'gif' }] };
  const cached = { wallpapers: [], _cloud: 1 };
  const svc = createServices({
    cloud: CLOUD, provider: 'supabase', fetchImpl: fakeFetch(() => res(200, bad)),
    staticFetch: async () => ({}),
    cache: { save() { throw new Error('must not cache bad data'); }, read: () => cached },
  });
  // server kind triggers cache fallback
  assert.equal(await svc.catalog.load(), cached);
});

test('contracts: validateCatalog reports each problem', () => {
  const v = validateCatalog({ wallpapers: [{ id: 5, title: 'a', type: 'nope' }], categories: [], authors: [], collections: [] });
  assert.equal(v.ok, false);
  assert.ok(v.errors.some((e) => /id missing/.test(e)));
  assert.ok(v.errors.some((e) => /type unknown/.test(e)));
  assert.equal(validateCatalog(GOOD).ok, true);
});

test('user service: push subscription uses the p_ argument names of the SQL functions', async () => {
  const f = fakeFetch(() => res(200, null));
  const svc = createServices({ cloud: CLOUD, provider: 'supabase', fetchImpl: f, cache: { save() {}, read() {} }, staticFetch: async () => ({}) });
  await svc.user.savePushSubscription({ endpoint: 'e', p256dh: 'k', auth: 'a', lang: 'fa', plan: 'monthly' });
  const body = JSON.parse(f.calls[0].opts.body);
  assert.deepEqual(body, { p_endpoint: 'e', p_p256dh: 'k', p_auth: 'a', p_lang: 'fa', p_plan: 'monthly' });
});

test('telemetry: never calls the network when DNT is on', async () => {
  const f = fakeFetch(() => res(200, null));
  const svc = createServices({ cloud: CLOUD, provider: 'supabase', fetchImpl: f, dntOn: () => true, cache: { save() {}, read() {} }, staticFetch: async () => ({}) });
  svc.telemetry.trackEvent('open');
  svc.telemetry.rumTrack([{ a: 1 }]);
  svc.telemetry.reportError({ msg: 'x' });
  await new Promise((r) => setTimeout(r, 5));
  assert.equal(f.calls.length, 0);
});

test('telemetry: track_event uses SQL argument names', async () => {
  const f = fakeFetch(() => res(200, null));
  const svc = createServices({ cloud: CLOUD, provider: 'supabase', fetchImpl: f, cache: { save() {}, read() {} }, staticFetch: async () => ({}) });
  svc.telemetry.trackEvent('download', '/w/1', 'android');
  await new Promise((r) => setTimeout(r, 5));
  assert.match(f.calls[0].url, /\/rest\/v1\/rpc\/track_event$/);
  assert.deepEqual(JSON.parse(f.calls[0].opts.body), { p_ev: 'download', p_route: '/w/1', p_device: 'android' });
  assert.equal(f.calls[0].opts.keepalive, true);
});
