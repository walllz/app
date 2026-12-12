import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { applyCsp } from '../tools/csp-build.mjs';

const admin = fs.readFileSync(new URL('../admin.html', import.meta.url), 'utf8');
const client = fs.readFileSync(new URL('../supabase-lite.js', import.meta.url), 'utf8');

function extract(source, re, label) {
  const match = source.match(re);
  assert.ok(match, `${label} should exist`);
  return match[0];
}

test('admin mode is set before loading the Supabase client', () => {
  const flag = admin.indexOf('window.WALLZZ_ADMIN_MODE=true');
  const clientTag = admin.indexOf('<script src="supabase-lite.js"></script>');
  assert.ok(flag >= 0 && clientTag > flag, 'admin mode must be set before the shared client loads');
});

test('admin auth uses tab-scoped storage without changing public-app storage', () => {
  assert.match(client, /ADMIN\?window\.sessionStorage:window\.localStorage/);
  assert.match(client, /ADMIN\?'walls:sb:admin-session':'walls:sb'/);
  assert.match(client, /STORE\.getItem\(KEY\)/);
  assert.match(client, /STORE\.setItem\(KEY,JSON\.stringify\(s\)\)/);
  assert.match(client, /STORE\.removeItem\(KEY\)/);
  assert.match(client, /storageFallback/);
});


test('Supabase client survives browsers where web storage is blocked', () => {
  for (const adminMode of [true, false]) {
    const window = {
      WALLS_CLOUD: {},
      WALLZZ_ADMIN_MODE: adminMode,
      get sessionStorage() { throw new Error('storage blocked'); },
      get localStorage() { throw new Error('storage blocked'); },
    };
    vm.runInNewContext(client, { window, console: { warn() {} } });
    assert.equal(window.SB.on(), false);
    assert.equal(window.SB.signedIn(), false);
  }
});

test('admin media URL allow-list rejects executable and insecure schemes', () => {
  const fn = extract(admin, /function safeMediaUrl\(v\)\{[^\n]+/, 'safeMediaUrl');
  const context = {
    URL,
    location: { href: 'https://wallzz.ir/admin.html', origin: 'https://wallzz.ir' },
  };
  vm.runInNewContext(`${fn};globalThis.check=safeMediaUrl;`, context);
  assert.equal(context.check('javascript:alert(1)'), '');
  assert.equal(context.check('data:text/html,<script>alert(1)</script>'), '');
  assert.equal(context.check('http://example.com/image.jpg'), '');
  assert.equal(context.check('https://cdn.example.com/image.webp'), 'https://cdn.example.com/image.webp');
  assert.equal(context.check('/media/w1/cover.webp'), 'https://wallzz.ir/media/w1/cover.webp');
  assert.equal(context.check('blob:https://evil.example/123'), '');
  assert.equal(context.check('blob:https://wallzz.ir/123'), 'blob:https://wallzz.ir/123');
});

test('admin page requests no-referrer even when the edge Worker is not configured', () => {
  assert.match(admin, /<meta name="referrer" content="no-referrer">/);
});

test('dynamic wallpaper, category and notification identifiers are escaped in attributes', () => {
  for (const token of [
    'data-edit="${esc(w.id)}"',
    'data-delw="${esc(w.id)}"',
    'data-wid="${esc(w.id)}"',
    'data-cw="${esc(i+\'|\'+w.id)}"',
    'data-ecat="${esc(c.slug)}"',
    'data-ecov="${esc(c.slug)}"',
    'data-bcc="${esc(c.slug)}"',
    'data-ntog="${esc(n.id)}"',
    'data-nedit="${esc(n.id)}"',
    'data-ndup="${esc(n.id)}"',
    'data-ndel="${esc(n.id)}"',
    'data-setcov="${esc(i+\'|\'+w.id)}"',
  ]) assert.ok(admin.includes(token), `expected escaped attribute: ${token}`);
});

test('dynamic media backgrounds use the allow-listed URL helper', () => {
  assert.match(admin, /const bgStyle=v=>\{const u=safeMediaUrl\(v\)/);
  assert.doesNotMatch(admin, /background-image:url\(\$\{/);
  assert.match(admin, /src="\$\{esc\(safeMediaUrl\(u\)\)\}"/);
});

test('ad preview remains sandboxed and external scripts must pass URL validation', () => {
  assert.match(admin, /function adScriptTag\(v\)[\s\S]*?safeMediaUrl\(raw\)/);
  assert.match(admin, /setAttribute\('sandbox','allow-scripts allow-popups'\)/);
  assert.match(admin, /setAttribute\('referrerpolicy','no-referrer'\)/);
});

test('admin document builds a CSP with structural protections and Google sign-in allowed', () => {
  const built = applyCsp(admin, 'admin.html');
  assert.equal(built.error, null);
  const policy = (built.html.match(/<meta http-equiv="Content-Security-Policy" content="([^"]+)"/) || [])[1] || '';
  assert.match(policy, /base-uri 'self'/);
  assert.match(policy, /object-src 'none'/);
  assert.match(policy, /form-action 'self' https:\/\/accounts\.google\.com/);
  assert.match(policy, /upgrade-insecure-requests/);
  assert.doesNotMatch(policy, /script-src[^;]*'unsafe-inline'|script-src[^;]*'unsafe-eval'/);
});

test('admin cloud pull and publish require a successful server-side admin check first', () => {
  assert.match(admin, /async function requireCloudAdmin\(\)[\s\S]*?CL\.rest\.rpc\('is_admin'\)[\s\S]*?admin only/);
  assert.match(admin, /async function cloudPull\(\)\{await requireCloudAdmin\(\);/);
  assert.match(admin, /async function cloudPublish\(P\)\{await requireCloudAdmin\(\);/);
});
