import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, mkdirSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { loadConfig, clientConfig, looksSecret, ConfigError } from '../config/env.mjs';
import { VARS, BY_NAME, CI_SECRETS, ENVIRONMENTS } from '../config/env.schema.mjs';
import { parseEnvFile, renderCloudConfig } from '../tools/build-config.mjs';
import { scan } from '../tools/check-env.mjs';

const b64u = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const jwt = (role) => `${b64u({ alg: 'HS256' })}.${b64u({ role, iss: 'supabase' })}.sig_signature_part`;
const PUB = 'sb_publishable_abcdefghijklmnop';
const SEC = 'sb_secret_abcdefghijklmnop';
const GOOD_PROD = {
  WALLZZ_ENV: 'production',
  WALLZZ_SUPABASE_URL: 'https://abc.supabase.co',
  WALLZZ_SUPABASE_PUBLISHABLE_KEY: PUB,
  WALLZZ_APP_URL: 'https://wallzz.ir',
};

test('schema: names are unique, kinds are valid, every variable has a file that uses it', () => {
  const kinds = new Set(['public', 'server', 'secret', 'build', 'ci']);
  const names = VARS.map((v) => v.name);
  assert.equal(new Set(names).size, names.length);
  for (const v of VARS) {
    assert.match(v.name, /^[A-Z][A-Z0-9_]*$/);
    assert.ok(kinds.has(v.kind), v.name);
    assert.ok(v.used && v.used.length, v.name + ' has no used files');
  }
  const legacy = VARS.flatMap((v) => v.legacy || []);
  assert.equal(new Set(legacy).size, legacy.length);
  for (const s of CI_SECRETS) assert.ok(s.used.length);
  assert.deepEqual(ENVIRONMENTS, ['development', 'staging', 'production']);
});

test('development needs no configuration and falls back to defaults', () => {
  const r = loadConfig({ source: {}, scope: 'server' });
  assert.equal(r.env, 'development');
  assert.equal(r.values.WALLZZ_API_ALLOWED_ORIGINS, 'https://wallzz.ir,https://walllz.github.io');
});

test('production lists every missing required variable at once', () => {
  try {
    loadConfig({ source: { WALLZZ_ENV: 'production' }, scope: 'client' });
    assert.fail('should throw');
  } catch (e) {
    assert.ok(e instanceof ConfigError);
    const text = e.problems.join('\n');
    assert.match(text, /WALLZZ_SUPABASE_URL is required in production/);
    assert.match(text, /WALLZZ_SUPABASE_PUBLISHABLE_KEY is required in production/);
    assert.match(text, /WALLZZ_APP_URL is required in production/);
  }
});

test('an unknown environment name is refused', () => {
  assert.throws(() => loadConfig({ source: { WALLZZ_ENV: 'prod' }, scope: 'client' }), /WALLZZ_ENV must be one of/);
});

test('publishable key: a secret key or a service_role JWT is refused even when it is in the public slot', () => {
  assert.throws(() => loadConfig({ source: { ...GOOD_PROD, WALLZZ_SUPABASE_PUBLISHABLE_KEY: SEC }, scope: 'client' }), /secret key|invalid format/);
  assert.throws(() => loadConfig({ source: { ...GOOD_PROD, WALLZZ_SUPABASE_PUBLISHABLE_KEY: jwt('service_role') }, scope: 'client' }), /service_role/);
});

test('a legacy publishable key is accepted (anon JWT) and the old name is reported as a warning', () => {
  const r = loadConfig({ source: { ...GOOD_PROD, WALLZZ_SUPABASE_PUBLISHABLE_KEY: undefined, SUPABASE_KEY: jwt('anon') }, scope: 'client' });
  assert.equal(r.values.WALLZZ_SUPABASE_PUBLISHABLE_KEY, jwt('anon'));
  assert.ok(r.warnings.some((w) => /SUPABASE_KEY is a legacy name/.test(w)));
});

test('client scope never returns secrets, and it only warns about them', () => {
  const r = loadConfig({
    source: { ...GOOD_PROD, PUSH_SECRET: 'x'.repeat(40), VAPID_PRIVATE_KEY: 'AAAAAAAAAAAAAAAAAAAAAAAAAAAA', SUPABASE_SERVICE_ROLE_KEY: jwt('service_role') },
    scope: 'client',
  });
  const cc = clientConfig(r);
  const text = JSON.stringify(cc);
  assert.ok(!text.includes('x'.repeat(40)));
  assert.ok(!text.includes('AAAAAAAAAAAAAAAAAAAAAAAA'));
  assert.ok(!text.includes('service_role'));
  assert.deepEqual(Object.keys(cc).sort(), ['anonKey', 'appUrl', 'env', 'url', 'vapidKey']);
  assert.ok(r.warnings.some((w) => /PUSH_SECRET is set but is not part of client output/.test(w)));
});

test('server scope accepts secrets and validates their format', () => {
  const r = loadConfig({
    source: { ...GOOD_PROD, WALLZZ_API_ALLOWED_ORIGINS: 'https://wallzz.ir', SUPABASE_URL: 'https://abc.supabase.co', SUPABASE_ANON_KEY: PUB, SUPABASE_SERVICE_ROLE_KEY: jwt('service_role'), VAPID_PUBLIC_KEY: 'A'.repeat(40), VAPID_PRIVATE_KEY: 'B'.repeat(40), PUSH_SECRET: 'p'.repeat(40) },
    scope: 'server',
  });
  assert.equal(r.values.PUSH_SECRET.length, 40);
  assert.throws(() => loadConfig({ source: { WALLZZ_API_ALLOWED_ORIGINS: 'https://ok.example,http://insecure.example' }, scope: 'server' }), /WALLZZ_API_ALLOWED_ORIGINS has an invalid format/);
  assert.throws(() => loadConfig({ source: { PUSH_SECRET: 'short' }, scope: 'server' }), /PUSH_SECRET has an invalid format/);
});

test('build-config output contains public values only and refuses a secret-looking value', () => {
  const text = renderCloudConfig(clientConfig(loadConfig({ source: GOOD_PROD, scope: 'client' })));
  assert.match(text, /self\.WALLS_CLOUD = \{/);
  assert.ok(text.includes('https://abc.supabase.co'));
  assert.ok(text.includes(PUB));
  assert.throws(() => renderCloudConfig({ url: '', anonKey: SEC, vapidKey: '', appUrl: '', env: 'x' }), /secret value/);
});

test('looksSecret recognises the two credential forms and nothing else', () => {
  assert.equal(looksSecret(SEC), true);
  assert.equal(looksSecret(jwt('service_role')), true);
  assert.equal(looksSecret(jwt('anon')), false);
  assert.equal(looksSecret(PUB), false);
});

test('parseEnvFile reads quotes, comments and empty lines', () => {
  const v = parseEnvFile('# note\n\nWALLZZ_APP_URL="https://wallzz.ir"\nWALLZZ_ENV=staging\nBROKEN LINE\n');
  assert.deepEqual(v, { WALLZZ_APP_URL: 'https://wallzz.ir', WALLZZ_ENV: 'staging' });
});

test('.env.example lists every variable and sets no secret value', () => {
  const pkg = join(new URL('..', import.meta.url).pathname);
  const text = readFileSync(join(pkg, '.env.example'), 'utf8');
  for (const v of VARS) assert.match(text, new RegExp('^#?\\s*' + v.name + '=', 'm'), v.name);
  for (const v of VARS.filter((x) => x.kind === 'secret')) {
    const line = text.split('\n').find((l) => l.startsWith(v.name + '='));
    if (line) assert.equal(line.slice(v.name.length + 1).trim(), '', v.name);
  }
});

test('check-env: an unknown read, a leaked service key and a missing .env ignore are all reported', () => {
  const app = mkdtempSync(join(tmpdir(), 'wz-env-'));
  mkdirSync(join(app, 'supabase'), { recursive: true });
  writeFileSync(join(app, '.gitignore'), 'node_modules/\n');
  writeFileSync(join(app, 'app.js'), `const k = process.env.MYSTERY_VALUE; const t = "${jwt('service_role')}";`);
  const r = scan(app);
  assert.ok(r.errors.some((e) => /MYSTERY_VALUE is read in app\.js but is not in config/.test(e)), r.errors.join('\n'));
  assert.ok(r.errors.some((e) => /app\.js: contains a secret-looking key/.test(e)), r.errors.join('\n'));
  assert.ok(r.errors.some((e) => /\.gitignore does not exclude \.env/.test(e)));
});

test('check-env: a clean app folder with .env ignored has no error about env files', () => {
  const app = mkdtempSync(join(tmpdir(), 'wz-env-ok-'));
  writeFileSync(join(app, '.gitignore'), 'node_modules/\n.env\n.env.*\n!.env.example\n');
  writeFileSync(join(app, 'app.js'), 'const s = "ok";');
  const r = scan(app);
  assert.ok(!r.errors.some((e) => /gitignore/.test(e)));
  assert.ok(!r.errors.some((e) => /secret-looking/.test(e)));
});

test('CI secret names are known and each maps to a schema variable', () => {
  for (const s of CI_SECRETS) assert.ok(BY_NAME.has(s.maps) || s.maps === 'AUDIT_DB_URL', s.name);
});
