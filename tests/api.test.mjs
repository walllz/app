import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRouter } from '../api/router.mjs';
import { routes } from '../api/routes.mjs';
import { checkShape } from '../api/validate.mjs';
import * as S from '../api/schemas.mjs';
import { AppError } from '../src/services/errors.js';
import { buildSpec } from '../tools/gen-openapi.mjs';

const ORIGIN = 'https://wallzz.ir';
const WALL = {
  uid: 'u1', id: 'sea-1', slug: 'sea-1', title: 'Sea', type: 'img', category: 'nature', author: 'a1',
  added: '2026-01-01T00:00:00Z', likes: { all: 12 }, media: { main: 'https://x/y.jpg' },
};

function fakeDb(impl = {}) {
  const calls = [];
  return {
    calls,
    async rpc(name, args, token) {
      calls.push({ kind: 'rpc', name, args, token });
      if (impl.rpc) return impl.rpc(name, args, token);
      return null;
    },
    async insert(table, row) {
      calls.push({ kind: 'insert', table, row });
      if (impl.insert) return impl.insert(table, row);
    },
  };
}

function api(db, extra = {}) {
  return createRouter({ routes, db, allowedOrigins: [ORIGIN], ...extra });
}
const json = (o) => JSON.stringify(o);

test('GET /wallpapers: envelope with paging, defaults applied, category passed through', async () => {
  const db = fakeDb({ rpc: async () => [WALL] });
  const res = await api(db).handle({ method: 'GET', url: '/v1/wallpapers?category=nature' });
  assert.equal(res.status, 200);
  assert.deepEqual(db.calls[0].args, { p_category: 'nature', p_limit: 48, p_offset: 0 });
  assert.deepEqual(res.body.paging, { limit: 48, offset: 0, next_offset: null });
  assert.equal(res.body.data.length, 1);
  assert.equal(res.headers['Cache-Control'], 'public, max-age=60, s-maxage=300');
});

test('GET /wallpapers: next_offset is set when a full page came back', async () => {
  const rows = Array.from({ length: 10 }, (_, i) => ({ ...WALL, slug: 'w' + i, id: 'w' + i }));
  const res = await api(fakeDb({ rpc: async () => rows })).handle({ method: 'GET', url: '/v1/wallpapers?limit=10&offset=20' });
  assert.deepEqual(res.body.paging, { limit: 10, offset: 20, next_offset: 30 });
});

test('GET /wallpapers: bad query returns 400 with one error per field, unknown params rejected', async () => {
  const r = api(fakeDb());
  const a = await r.handle({ method: 'GET', url: '/v1/wallpapers?limit=500&offset=-1&category=../x&foo=1' });
  assert.equal(a.status, 400);
  assert.equal(a.headers['Content-Type'], 'application/problem+json; charset=utf-8');
  const fields = a.body.errors.map((e) => e.field).sort();
  assert.deepEqual(fields, ['category', 'foo', 'limit', 'offset']);
  const b = await r.handle({ method: 'GET', url: '/v1/wallpapers?limit=abc' });
  assert.equal(b.status, 400);
  assert.equal(b.body.errors[0].message, 'must be an integer');
});

test('GET /wallpapers/{slug}: found returns the resource itself (no envelope)', async () => {
  const db = fakeDb({ rpc: async () => ({ ...WALL, categories: ['nature'], tags: [] }) });
  const res = await api(db).handle({ method: 'GET', url: '/v1/wallpapers/sea-1' });
  assert.equal(res.status, 200);
  assert.equal(res.body.slug, 'sea-1');
  assert.equal(res.body.data, undefined);
  assert.equal(db.calls[0].args.p_slug, 'sea-1');
});

test('GET /wallpapers/{slug}: missing wallpaper is a problem 404; bad slug is 400 before any DB call', async () => {
  const db = fakeDb({ rpc: async () => null });
  const nf = await api(db).handle({ method: 'GET', url: '/v1/wallpapers/nope' });
  assert.equal(nf.status, 404);
  assert.equal(nf.body.type, 'https://wallzz.ir/problems/not-found');
  const bad = fakeDb();
  const r = await api(bad).handle({ method: 'GET', url: '/v1/wallpapers/%E0%A4%A' });
  assert.equal(r.status, 400);
  const bad2 = await api(bad).handle({ method: 'GET', url: '/v1/wallpapers/a.b' });
  assert.equal(bad2.status, 400);
  assert.equal(bad.calls.length, 0);
});

test('405 lists the allowed methods; unknown path is a problem 404', async () => {
  const r = api(fakeDb());
  const m = await r.handle({ method: 'POST', url: '/v1/wallpapers' });
  assert.equal(m.status, 405);
  assert.match(m.headers.Allow, /GET/);
  const n = await r.handle({ method: 'GET', url: '/v1/nope/at/all' });
  assert.equal(n.status, 404);
  assert.equal(n.body.status, 404);
});

test('user route without Bearer token is 401 and never reaches the database', async () => {
  const db = fakeDb();
  const res = await api(db).handle({ method: 'GET', url: '/v1/me/sync' });
  assert.equal(res.status, 401);
  assert.equal(res.headers['WWW-Authenticate'], 'Bearer');
  assert.equal(db.calls.length, 0);
});

test('user route with Bearer token forwards the token to the database and is not cached', async () => {
  const db = fakeDb({ rpc: async () => ({ favs: [] }) });
  const res = await api(db).handle({ method: 'GET', url: '/v1/me/sync', headers: { authorization: 'Bearer abc.def.ghi' } });
  assert.equal(res.status, 200);
  assert.equal(db.calls[0].token, 'abc.def.ghi');
  assert.equal(res.headers['Cache-Control'], 'private, no-store');
});

test('POST /events: validates body, maps fields to SQL argument names, returns 202 with no body', async () => {
  const db = fakeDb();
  const r = api(db);
  const bad = await r.handle({ method: 'POST', url: '/v1/events', headers: { 'content-type': 'application/json' }, body: json({ ev: 'Bad Name!' }) });
  assert.equal(bad.status, 400);
  const ok = await r.handle({ method: 'POST', url: '/v1/events', headers: { 'content-type': 'application/json' }, body: json({ ev: 'download', route: '/w/1' }) });
  assert.equal(ok.status, 202);
  assert.equal(ok.body, undefined);
  assert.deepEqual(db.calls[0].args, { p_ev: 'download', p_route: '/w/1', p_device: '' });
});

test('POST: wrong Content-Type is 415, broken JSON is 400, schema mismatch lists the problem', async () => {
  const r = api(fakeDb());
  const t = await r.handle({ method: 'POST', url: '/v1/events', headers: { 'content-type': 'text/plain' }, body: '{}' });
  assert.equal(t.status, 415);
  const j = await r.handle({ method: 'POST', url: '/v1/events', headers: { 'content-type': 'application/json' }, body: '{nope' });
  assert.equal(j.status, 400);
  const s = await r.handle({ method: 'POST', url: '/v1/events', headers: { 'content-type': 'application/json' }, body: json({}) });
  assert.equal(s.status, 400);
  assert.match(s.body.errors[0].message, /ev is required/);
});

test('POST /rum-samples: more than 50 samples is rejected before the database', async () => {
  const db = fakeDb();
  const body = Array.from({ length: 51 }, () => ({}));
  const res = await api(db).handle({ method: 'POST', url: '/v1/rum-samples', headers: { 'content-type': 'application/json' }, body: json(body) });
  assert.equal(res.status, 400);
  assert.equal(db.calls.length, 0);
});

test('push: DELETE needs an https endpoint; POST saves and returns 204', async () => {
  const db = fakeDb();
  const r = api(db);
  const none = await r.handle({ method: 'DELETE', url: '/v1/me/push-subscriptions' });
  assert.equal(none.status, 400);
  const http = await r.handle({ method: 'DELETE', url: '/v1/me/push-subscriptions?endpoint=http%3A%2F%2Fx' });
  assert.equal(http.status, 400);
  const del = await r.handle({ method: 'DELETE', url: '/v1/me/push-subscriptions?endpoint=' + encodeURIComponent('https://push.example/abc') });
  assert.equal(del.status, 204);
  assert.deepEqual(db.calls[0].args, { p_endpoint: 'https://push.example/abc' });
  const post = await r.handle({
    method: 'POST', url: '/v1/me/push-subscriptions', headers: { 'content-type': 'application/json' },
    body: json({ endpoint: 'https://push.example/abc', p256dh: 'k', auth: 'a', plan: 'premium' }),
  });
  assert.equal(post.status, 204);
  assert.deepEqual(db.calls[1].args, { p_endpoint: 'https://push.example/abc', p_p256dh: 'k', p_auth: 'a', p_lang: null, p_plan: 'premium' });
});

test('client errors: only documented columns are inserted', async () => {
  const db = fakeDb();
  const res = await api(db).handle({
    method: 'POST', url: '/v1/client-errors', headers: { 'content-type': 'application/json' },
    body: json({ kind: 'error', msg: 'boom', evil: 'x', pwa: true }),
  });
  assert.equal(res.status, 202);
  assert.deepEqual(db.calls[0].row, { kind: 'error', msg: 'boom', pwa: true });
});

test('database errors map to HTTP without leaking the message', async () => {
  const cases = [
    [new AppError('network', 'fetch failed'), 503, 'unavailable'],
    [new AppError('server', 'SQL: secret table'), 502, 'upstream-error'],
    [new AppError('auth', 'jwt expired'), 401, 'unauthorized'],
    [Object.assign(new AppError('client', 'rate limit exceeded', { status: 429 })), 429, 'too-many-requests'],
    [new Error('db password is abc'), 500, 'internal'],
  ];
  for (const [err, status, code] of cases) {
    const r = api(fakeDb({ rpc: async () => { throw err; } }));
    const res = await r.handle({ method: 'GET', url: '/v1/notifications' });
    assert.equal(res.status, status, code);
    assert.ok(res.body.type.endsWith(code), code);
    assert.ok(!JSON.stringify(res.body).includes('secret') && !JSON.stringify(res.body).includes('password'));
  }
});

test('catalog with an unexpected shape is a 502 and is flagged deprecated', async () => {
  const bad = await api(fakeDb({ rpc: async () => ({ wallpapers: 'nope' }) })).handle({ method: 'GET', url: '/v1/catalog' });
  assert.equal(bad.status, 502);
  const ok = await api(fakeDb({ rpc: async () => ({ wallpapers: [], categories: [], authors: [], collections: [] }) })).handle({ method: 'GET', url: '/v1/catalog' });
  assert.equal(ok.status, 200);
  assert.match(ok.headers.Deprecation, /^@\d+$/);
  assert.match(ok.headers.Sunset, /GMT$/);
  assert.match(ok.headers.Link, /successor-version/);
});

test('CORS: allowed origin gets ACAO on preflight and on responses; other origins do not', async () => {
  const r = api(fakeDb());
  const pre = await r.handle({ method: 'OPTIONS', url: '/v1/events', headers: { origin: ORIGIN } });
  assert.equal(pre.status, 204);
  assert.equal(pre.headers['Access-Control-Allow-Origin'], ORIGIN);
  assert.match(pre.headers['Access-Control-Allow-Methods'], /POST/);
  const other = await r.handle({ method: 'OPTIONS', url: '/v1/events', headers: { origin: 'https://evil.example' } });
  assert.equal(other.headers['Access-Control-Allow-Origin'], undefined);
  assert.equal(other.headers.Vary, 'Origin');
});

test('HEAD on a GET route returns the headers and no body', async () => {
  const res = await api(fakeDb({ rpc: async () => [] })).handle({ method: 'HEAD', url: '/v1/wallpapers' });
  assert.equal(res.status, 200);
  assert.equal(res.body, undefined);
});

test('every response carries nosniff and a Content-Type when it has a body', async () => {
  const res = await api(fakeDb({ rpc: async () => [] })).handle({ method: 'GET', url: '/v1/wallpapers' });
  assert.equal(res.headers['X-Content-Type-Options'], 'nosniff');
  assert.equal(res.headers['Content-Type'], 'application/json; charset=utf-8');
});

test('response shapes: a wallpaper_page row matches WallpaperSummary; a detail row matches WallpaperDetail', () => {
  assert.deepEqual(checkShape(S.WallpaperSummary, WALL), []);
  const detail = { ...WALL, categories: ['nature'], tags: ['sea'], likes: { all: 1, week: 0, month: 1 } };
  assert.deepEqual(checkShape(S.WallpaperDetail, detail), []);
  assert.ok(checkShape(S.WallpaperSummary, { ...WALL, type: 'gif' }).length > 0);
  assert.ok(checkShape(S.WallpaperSummary, { ...WALL, id: 'bad id!' }).length > 0);
});

test('OpenAPI: committed api/openapi.json matches the route table', () => {
  const committed = JSON.parse(readFileSync(new URL('../api/openapi.json', import.meta.url), 'utf8'));
  assert.deepEqual(committed, JSON.parse(JSON.stringify(buildSpec())));
});

test('OpenAPI: every route is documented once, and every operationId is unique', () => {
  const spec = buildSpec();
  const ids = [];
  for (const [path, ops] of Object.entries(spec.paths)) {
    for (const [method, op] of Object.entries(ops)) ids.push(op.operationId);
  }
  assert.equal(new Set(ids).size, ids.length);
  assert.equal(ids.length, routes.length);
  for (const r of routes) assert.ok(spec.paths['/v1' + r.path]?.[r.method.toLowerCase()], r.id);
});
