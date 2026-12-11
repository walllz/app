import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRouter } from '../api/router.mjs';
import { routes } from '../api/routes.mjs';
import { VERSIONS, CURRENT, listVersions } from '../api/versions.mjs';
import { compare } from '../tools/api-compat.mjs';
import { buildSpec } from '../tools/gen-openapi.mjs';
import { checkAllFrozen } from '../tools/api-compat.mjs';

const db = { async rpc() { return []; }, async insert() {} };
const router = (opts = {}) => createRouter({ routes, db, allowedOrigins: ['https://wallzz.ir'], ...opts });
const get = (r, url, headers = {}) => r.handle({ method: 'GET', url, headers });

test('current version is v1 and is the only one with status current', () => {
  assert.equal(CURRENT, 'v1');
  assert.equal(listVersions().filter((v) => v.status === 'current').length, 1);
});

test('/v1 paths are served and say which version answered', async () => {
  const res = await get(router(), '/v1/wallpapers');
  assert.equal(res.status, 200);
  assert.equal(res.headers['X-API-Version'], 'v1');
});

test('unversioned path redirects with 308 to the current version and keeps the query', async () => {
  const res = await get(router(), '/wallpapers?category=nature&limit=5');
  assert.equal(res.status, 308);
  assert.equal(res.headers.Location, '/v1/wallpapers?category=nature&limit=5');
  assert.equal(res.body, undefined);
});

test('unknown version is a 404 problem that lists the supported versions', async () => {
  const res = await get(router(), '/v9/wallpapers');
  assert.equal(res.status, 404);
  assert.match(res.body.detail, /Supported: v1/);
  assert.equal(res.body.type, 'https://wallzz.ir/problems/unknown-version');
});

test('a sunset version answers 410 Gone and points to the successor', async () => {
  const r = router({ versions: { v0: { status: 'sunset' }, v1: { status: 'current' } }, current: 'v1' });
  const res = await get(r, '/v0/wallpapers');
  assert.equal(res.status, 410);
  assert.equal(res.body.status, 410);
  assert.match(res.headers.Link, /\/v1\/wallpapers/);
});

test('a deprecated operation carries Deprecation, Sunset and successor Link headers', async () => {
  const catalogDb = { async rpc() { return { wallpapers: [], categories: [], authors: [], collections: [] }; }, async insert() {} };
  const res = await get(createRouter({ routes, db: catalogDb, allowedOrigins: [] }), '/v1/catalog');
  assert.equal(res.status, 200);
  assert.match(res.headers.Deprecation, /^@1\d{9}$/);
  assert.equal(new Date(res.headers.Sunset).toISOString(), '2027-06-30T00:00:00.000Z');
  assert.match(res.headers.Link, /<\/v1\/wallpapers>; rel="successor-version"/);
});

test('non-deprecated operations do not carry deprecation headers', async () => {
  const res = await get(router(), '/v1/wallpapers');
  assert.equal(res.headers.Deprecation, undefined);
  assert.equal(res.headers.Sunset, undefined);
});

test('a route can be limited to some versions', async () => {
  const only = [{ ...routes[0], path: '/only-future', versions: ['v2'], handler: async () => ({ status: 200, data: {} }) }];
  const r = createRouter({ routes: only, db, versions: { v1: { status: 'current' }, v2: { status: 'deprecated' } }, current: 'v1' });
  assert.equal((await get(r, '/v1/only-future')).status, 404);
  assert.equal((await get(r, '/v2/only-future')).status, 200);
});

test('OpenAPI paths and servers all carry the current version', () => {
  const spec = buildSpec(CURRENT);
  for (const p of Object.keys(spec.paths)) assert.match(p, /^\/v1\//);
  assert.match(spec.servers[0].url, /\/api\/v1$/);
});

test('frozen v1 snapshot matches the current spec exactly (no silent drift)', () => {
  const frozen = JSON.parse(readFileSync(new URL('../api/versions/v1.openapi.json', import.meta.url), 'utf8'));
  assert.equal(compare(frozen, buildSpec('v1')).breaking.length, 0);
  assert.deepEqual(frozen, JSON.parse(JSON.stringify(buildSpec('v1'))));
});

/* compatibility rules: each change below must be classified correctly */
const base = () => ({
  paths: {
    '/v1/items': {
      get: {
        operationId: 'list',
        parameters: [{ name: 'limit', in: 'query', required: false, schema: { type: 'integer', minimum: 1, maximum: 100 } }],
        responses: {
          200: { content: { 'application/json': { schema: { type: 'object', required: ['data'], properties: { data: { type: 'array', items: { type: 'object', required: ['id'], properties: { id: { type: 'string' }, title: { type: 'string' } } } } } } } } },
        },
      },
      post: {
        operationId: 'create',
        requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', required: ['ev'], properties: { ev: { type: 'string' } } } } } },
        responses: { 202: { description: 'ok' } },
      },
    },
  },
});

test('compat: identical spec has no changes', () => {
  const r = compare(base(), base());
  assert.deepEqual(r.breaking, []);
  assert.deepEqual(r.additive, []);
});

test('compat: removed path, removed operation and removed response are breaking', () => {
  const c = base(); delete c.paths['/v1/items'].post; assert.ok(compare(base(), c).breaking.some((b) => /removed operation POST/.test(b)));
  const d = base(); delete d.paths['/v1/items']; assert.ok(compare(base(), d).breaking.some((b) => /removed path/.test(b)));
  const e = base(); delete e.paths['/v1/items'].get.responses[200]; assert.ok(compare(base(), e).breaking.some((b) => /response 200 removed/.test(b)));
});

test('compat: response field removed or retyped is breaking; added field is additive', () => {
  const c = base();
  delete c.paths['/v1/items'].get.responses[200].content['application/json'].schema.properties.data.items.properties.title;
  assert.ok(compare(base(), c).breaking.some((b) => /field title removed/.test(b)));
  const d = base();
  d.paths['/v1/items'].get.responses[200].content['application/json'].schema.properties.data.items.properties.id.type = 'integer';
  assert.ok(compare(base(), d).breaking.some((b) => /type string -> integer/.test(b)));
  const e = base();
  e.paths['/v1/items'].get.responses[200].content['application/json'].schema.properties.data.items.properties.extra = { type: 'string' };
  const r = compare(base(), e);
  assert.deepEqual(r.breaking, []);
  assert.ok(r.additive.some((a) => /new field extra/.test(a)));
});

test('compat: new required request field is breaking; new optional one is not', () => {
  const c = base();
  c.paths['/v1/items'].post.requestBody.content['application/json'].schema.required.push('kind');
  c.paths['/v1/items'].post.requestBody.content['application/json'].schema.properties.kind = { type: 'string' };
  assert.ok(compare(base(), c).breaking.some((b) => /new required field kind/.test(b)));
  const d = base();
  d.paths['/v1/items'].post.requestBody.content['application/json'].schema.properties.note = { type: 'string' };
  assert.deepEqual(compare(base(), d).breaking, []);
});

test('compat: optional parameter made required, or a range narrowed, is breaking; a new optional parameter is not', () => {
  const c = base(); c.paths['/v1/items'].get.parameters[0].required = true;
  assert.ok(compare(base(), c).breaking.some((b) => /became required/.test(b)));
  const d = base(); d.paths['/v1/items'].get.parameters[0].schema.maximum = 50;
  assert.ok(compare(base(), d).breaking.some((b) => /maximum 100 -> 50/.test(b)));
  const e = base(); e.paths['/v1/items'].get.parameters.push({ name: 'sort', in: 'query', required: false, schema: { type: 'string' } });
  assert.deepEqual(compare(base(), e).breaking, []);
});

test('compat: marking an operation deprecated is additive, not breaking', () => {
  const c = base(); c.paths['/v1/items'].get.deprecated = true; c.paths['/v1/items'].get['x-sunset'] = '2027-06-30';
  const r = compare(base(), c);
  assert.deepEqual(r.breaking, []);
  assert.ok(r.additive.some((a) => /now deprecated/.test(a)));
});

test('a future version does not remove v1 routes from v1 (routes default to v1)', () => {
  const v2 = buildSpec('v2');
  assert.equal(Object.keys(v2.paths).length, 0, 'no v2 routes yet, so v2 spec is empty');
  const v1 = buildSpec('v1');
  assert.ok(v1.paths['/v1/wallpapers']);
});

test('check:compat runs over every frozen snapshot and is clean', async () => {
  const results = await checkAllFrozen({ build: buildSpec });
  assert.ok(results.length >= 1);
  for (const r of results) assert.equal(r.breaking.length, 0, r.version);
});
