import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const app = readFileSync(new URL('../app.js', import.meta.url), 'utf8');

test('splash shows the app name below the logo and the version below the progress bar', () => {
  const brand = html.match(/<div class="sp-brand">([\s\S]*?)<\/div><div class="sp-st"/);
  assert.ok(brand, 'splash has a grouped brand block');
  assert.match(brand[1], /<svg[\s\S]*?<\/svg>\s*<div class="sp-w"[^>]*>Wallzz<\/div>/, 'app name follows the logo');
  assert.match(html, /<div class="sp-pg"[^>]*>[\s\S]*?<\/div><div class="sp-v" id="splash-version"/, 'version follows the progress bar');
  assert.match(html, /window\.APP_VER="1\.9\.143"/);
  assert.match(html, /document\.documentElement\.lang==='fa'\?'نسخه ':'Version '/);
  assert.match(app, /document\.querySelector\('#splash \.sp-st'\)/, 'update status stays above the progress bar so the version remains visible');
});

test('mobile selected navigation label is horizontal beside its icon', () => {
  assert.match(html, /@media\(max-width:859px\)\{nav button\.on\{[^}]*flex-direction:row[^}]*\}/);
  assert.match(html, /@media\(max-width:859px\)\{nav button\.on\{[^}]*gap:6px[^}]*\}/);
  assert.match(html, /nav button:not\(\.on\) \.nl\{display:none\}/);
});
