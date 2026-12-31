import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (file) => readFileSync(join(root, file), 'utf8');

test('TWA assetlinks has the configured package ID and a syntactically valid SHA-256 fingerprint', () => {
  const links = JSON.parse(read('.well-known/assetlinks.json'));
  assert.equal(links.length, 2);
  assert.deepEqual(links[1].relation, ['check_validation']); // Cafe Bazaar checks TWA apps with this entry
  assert.equal(links[1].target.namespace, 'cafebazaar_twa');
  const target = links[0].target;
  assert.equal(target.namespace, 'android_app');
  assert.equal(target.package_name, 'ir.wallzz.twa');
  assert.ok(target.sha256_cert_fingerprints.length >= 1);
  for (const fp of target.sha256_cert_fingerprints) {
    assert.match(fp, /^(?:[A-F0-9]{2}:){31}[A-F0-9]{2}$/);
    assert.ok(!fp.includes('REPLACE_WITH'));
  }
});

test('Supabase API function has a conventional entry point and delegates to the maintained handler', () => {
  const entry = 'supabase/functions/api/index.ts';
  assert.ok(existsSync(join(root, entry)), 'Supabase CLI expects this function entry point');
  assert.match(read(entry), /import ["']\.\.\/\.\.\/\.\.\/api\/edge\/index\.ts["']/);
  assert.ok(existsSync(join(root, 'api/edge/index.ts')));
});

test('Pages build passes the public VAPID key to the generated browser config', () => {
  assert.match(read('.github/workflows/pages.yml'), /WALLZZ_VAPID_PUBLIC_KEY:\s*\$\{\{\s*vars\.WALLZZ_VAPID_PUBLIC_KEY\s*\}\}/);
});

test('Wallzz+ does not unlock a subscription from a client-side click', () => {
  const app = read('app.js');
  const buy = app.match(/function buy\(b\)\{([\s\S]*?)\n\}/)?.[1] || '';
  assert.ok(buy, 'buy handler not found');
  assert.doesNotMatch(buy, /S\.premium\s*=\s*true|S\.sub\s*=/);
  assert.match(buy, /خرید آنلاین والز\+/);
});
