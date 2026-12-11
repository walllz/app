// Regression guard for security step 4 (XSS): titles and image URLs that reach HTML must go through esc().
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const app = readFileSync(join(root, 'app.js'), 'utf8');

test('no raw wallpaper title inside an HTML attribute or text', () => {
  assert.equal((app.match(/\$\{w\.title\}/g) || []).length, 0);
  assert.equal((app.match(/aria-label=\\?"\$\{w\.title\}/g) || []).length, 0);
});

test('every src attribute built from art(...) is escaped', () => {
  assert.equal((app.match(/src=\\?"\$\{art\(/g) || []).length, 0);
  assert.equal((app.match(/A=esc\(art\(w\)\)/g) || []).length, 2, 'the image variable is escaped where it is set');
});

test('admin has no inline on*= attributes in its markup', () => {
  const admin = readFileSync(join(root, 'admin.html'), 'utf8');
  assert.equal((admin.match(/\son(click|change|input|error|load)=\\?"/g) || []).length, 0);
});
