/* The two Bazaar functions against a fake Bazaar and a fake Supabase: node --test tests/bazaar.test.mjs */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as mod from 'node:module';

const skip = mod.stripTypeScriptTypes ? false : 'needs Node 22.13 or newer';
const DAY = 864e5;

function load(name, { env = {}, bazaar, db }) {
  const ts = readFileSync(new URL(`../supabase/functions/${name}/index.ts`, import.meta.url), 'utf8');
  const js = mod.stripTypeScriptTypes(ts).replace(/^import .*$/m, '');
  let handler;
  const Deno = { env: { get: (k) => ({ SUPABASE_URL: 'https://sb.test', SUPABASE_SERVICE_ROLE_KEY: 'k', ...env })[k] }, serve: (h) => { handler = h; } };
  new Function('Deno', 'createClient', 'fetch', 'console', js)(Deno, () => db, async (u, o) => bazaar(String(u), o), { error() {} });
  return async (method, body) => {
    const r = await handler(new Request('https://sb.test/f', { method, headers: { Authorization: 'Bearer t' }, body: body && JSON.stringify(body) }));
    return { status: r.status, body: await r.json() };
  };
}
const json = (status, body) => new Response(JSON.stringify(body), { status });

/* a tiny table store with the few query shapes the functions use */
function fakeDb(tables, { insertError } = {}) {
  let n = 0; const users = {}, deleted = [];
  return {
    users, deleted, tables,
    from: (t) => ({
      select: () => ({ eq: (k, v) => {
        const rows = tables[t].filter((r) => r[k] === v);
        return Object.assign(Promise.resolve({ data: rows, error: null }), { maybeSingle: async () => ({ data: rows[0] ?? null, error: null }) });
      } }),
      insert: async (r) => {
        if (insertError) return { error: insertError };
        const pk = t === 'bazaar_accounts' ? 'account_id' : 'token';
        if (tables[t].some((x) => x[pk] === r[pk])) return { error: { code: '23505' } };
        tables[t].push({ checked_at: new Date().toISOString(), ...r }); return { error: null };
      },
      upsert: async (r) => { const i = tables[t].findIndex((x) => x.token === r.token); tables[t][i] = r; return { error: null }; },
    }),
    auth: {
      getUser: async () => ({ data: { user: { id: 'me' } } }),
      verifyOtp: async ({ token_hash }) => ({ data: { session: { access_token: 'at-' + token_hash, refresh_token: 'rt', expires_in: 3600, expires_at: 1, user: users[token_hash] } }, error: null }),
      admin: {
        createUser: async (u) => { const id = 'u' + ++n; users[id] = { id, ...u }; return { data: { user: users[id] }, error: null }; },
        getUserById: async (id) => ({ data: { user: users[id] }, error: null }),
        deleteUser: async (id) => { deleted.push(id); delete users[id]; },
        generateLink: async ({ email }) => ({ data: { properties: { hashed_token: Object.values(users).find((u) => u.email === email).id } }, error: null }),
      },
    },
  };
}

const verify = (o) => load('bazaar-verify', { env: { BAZAAR_API_SECRET: 's' }, ...o });
const login = (o) => load('bazaar-login', { env: { BAZAAR_CLIENT_ID: 'cid', BAZAAR_CLIENT_SECRET: 'sec' }, ...o });

test('verify: a confirmed subscription turns Wallzz+ on, with its renewal state', { skip }, async () => {
  const end = Date.now() + 30 * DAY, db = fakeDb({ bazaar_purchases: [] });
  const f = verify({ db, bazaar: async () => json(200, { initiationTimestampMsec: 5, validUntilTimestampMsec: end, autoRenewing: true }) });
  const r = await f('POST', { sku: '1', token: 'T' });
  assert.equal(r.status, 200);
  assert.deepEqual(r.body.entitlement, { plan: 0, start: 5, end, auto: true, active: true });
});
test('verify: no purchase = nothing; a forged receipt is refused', { skip }, async () => {
  const f = verify({ db: fakeDb({ bazaar_purchases: [] }), bazaar: async () => json(404, { error: 'not_found' }) });
  assert.equal((await f('POST', {})).body.entitlement, null);
  assert.equal((await f('POST', { sku: '1', token: 'fake' })).status, 400);
});
test('verify: a wrong SKU setting or a database error is not reported as a bad receipt', { skip }, async () => {
  let f = verify({ db: fakeDb({ bazaar_purchases: [] }), bazaar: async () => json(404, { error: 'invalid_value' }) });
  assert.equal((await f('POST', { sku: '1', token: 'T' })).status, 502);
  f = verify({ db: fakeDb({ bazaar_purchases: [] }, { insertError: { code: '42703', message: 'x' } }), bazaar: async () => json(200, { purchaseState: 0, purchaseTime: 1 }) });
  assert.equal((await f('POST', { sku: '3', token: 'T' })).status, 502);
});
test('verify: an ended subscription is returned as ended, a refunded purchase not at all', { skip }, async () => {
  const row = (x) => ({ token: 'a', user_id: 'me', sku: '1', started_at: new Date(1).toISOString(), expires_at: new Date(Date.now() - DAY).toISOString(), valid: true, auto_renew: true, checked_at: new Date().toISOString(), ...x });
  const none = async () => { throw new Error('not asked'); };
  let r = await verify({ db: fakeDb({ bazaar_purchases: [row()] }), bazaar: none })('POST', {});
  assert.equal(r.body.entitlement.active, false);
  r = await verify({ db: fakeDb({ bazaar_purchases: [row({ sku: '3', expires_at: null, valid: false })] }), bazaar: none })('POST', {});
  assert.equal(r.body.entitlement, null);
});
test("verify: another account's receipt is refused", { skip }, async () => {
  const db = fakeDb({ bazaar_purchases: [{ token: 'T', user_id: 'other' }] });
  assert.equal((await verify({ db, bazaar: async () => json(200, {}) })('POST', { sku: '3', token: 'T' })).status, 409);
});

const bz = (seen) => async (u, o) => {
  if (u.endsWith('/tokens')) { seen?.push(o.body.get('code')); return o.body.get('code') === 'good/1' ? json(200, { access_token: 'x', token_type: 'Bearer' }) : json(400, { error: 'invalid_grant' }); }
  return json(200, { account_id: 77 });
};
test('login: off until both keys are set', { skip }, async () => {
  const f = load('bazaar-login', { db: null, bazaar: bz() });
  assert.deepEqual((await f('GET')).body, { client_id: null });
  assert.equal((await f('POST', { code: 'good/1' })).status, 503);
  assert.deepEqual((await login({ db: null, bazaar: bz() })('GET')).body, { client_id: 'cid' });
});
test('login: the same Bazaar account always gets the same user; the code is unescaped', { skip }, async () => {
  const db = fakeDb({ bazaar_accounts: [] }), seen = [], f = login({ db, bazaar: bz(seen) });
  const a = await f('POST', { code: 'good%2F1' }), b = await f('POST', { code: 'good/1' });
  assert.deepEqual(seen, ['good/1', 'good/1']);
  assert.equal(a.status, 200); assert.ok(a.body.access_token && a.body.refresh_token);
  assert.equal(a.body.user.id, b.body.user.id);
  assert.equal(a.body.user.app_metadata.bazaar, true);
  assert.equal(Object.keys(db.users).length, 1);
});
test('login: a code Bazaar refuses creates nobody', { skip }, async () => {
  const db = fakeDb({ bazaar_accounts: [] });
  const r = await login({ db, bazaar: bz() })('POST', { code: 'bad' });
  assert.equal(r.status, 400); assert.deepEqual(r.body, { error: 'code', reason: 'invalid_grant' });
  assert.equal(Object.keys(db.users).length, 0);
});
test('login: a wrong Secret and a missing grant are named', { skip }, async () => {
  let r = await login({ db: fakeDb({ bazaar_accounts: [] }), bazaar: async () => json(401, { error: 'invalid_client' }) })('POST', { code: 'x' });
  assert.equal(r.body.reason, 'invalid_client');
  const db = fakeDb({ bazaar_accounts: [] });
  db.from = () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: null, error: { code: '42501' } }) }) }) });
  r = await login({ db, bazaar: bz() })('POST', { code: 'good/1' });
  assert.equal(r.status, 502); assert.equal(r.body.reason, 'db-42501');
});

test('app: Wallzz+ is never changed by a tap', () => {
  const app = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
  assert.doesNotMatch(app, /simcycle|simsub|S\.premium\s*=\s*true/);
  assert.doesNotMatch(app, /href="\/blog\/"/);
});
