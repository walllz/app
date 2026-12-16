/* SEO step 1 (v1.9.104): the static pages builder, run for real against a small admin export (fixtures/content-sample.js).
   1. Pages for wallpapers, categories, authors and collections are written, and only where there is something to show.
   2. The sitemap is one file for small catalogs and a sitemap index plus parts over the cap; no part is larger than the cap.
   3. Every URL in the sitemap belongs to the one public domain (https://wallzz.ir).
   4. --patch-index links the <noscript> fallback only to pages that exist.
   5. A catalog with no wallpapers stops the build and deletes nothing.
   Needs python3 (the builder is standard library only). Run: node quality/tests/seo-pages.test.js */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const root = path.join(__dirname, '..', '..');
const fixture = path.join(__dirname, 'fixtures', 'content-sample.js');
const BASE = 'https://wallzz.ir';

function build(out, extra = []) {
  fs.mkdirSync(out, { recursive: true });
  fs.copyFileSync(path.join(root, 'index.html'), path.join(out, 'index.html'));
  return spawnSync('python3', [path.join(root, 'tools', 'build-pages.py'), '--from-content', fixture, '--out', out, '--base', BASE, ...extra], { encoding: 'utf8' });
}
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'seo-'));

test('pages are generated for wallpapers, categories, authors and collections', () => {
  const out = tmp();
  const r = build(out);
  assert.equal(r.status, 0, r.stderr);
  assert.ok(fs.existsSync(path.join(out, 'c', 'nature', 'index.html')));
  assert.ok(fs.existsSync(path.join(out, 'c', 'car', 'index.html')));
  assert.ok(!fs.existsSync(path.join(out, 'c', 'neon')), 'a category with no wallpapers must not get a page');
  assert.ok(fs.existsSync(path.join(out, 'a', 'amx2xvoilx80', 'index.html')));
  assert.ok(fs.existsSync(path.join(out, 'collection', 'col-1', 'index.html')));
  const walls = fs.readdirSync(path.join(out, 'w'));
  assert.equal(walls.length, 5);
});

test('small catalogs get one sitemap; the cap splits it into an index plus parts', () => {
  const out = tmp();
  assert.equal(build(out).status, 0);
  const single = fs.readFileSync(path.join(out, 'sitemap.xml'), 'utf8');
  assert.match(single, /<urlset /);
  const split = tmp();
  assert.equal(build(split, ['--sitemap-max', '4']).status, 0);
  const index = fs.readFileSync(path.join(split, 'sitemap.xml'), 'utf8');
  assert.match(index, /<sitemapindex /);
  const parts = fs.readdirSync(split).filter(f => /^sitemap-\d+\.xml$/.test(f)).sort();
  assert.deepEqual(parts, ['sitemap-1.xml', 'sitemap-2.xml', 'sitemap-3.xml', 'sitemap-4.xml', 'sitemap-5.xml']);
  for (const p of parts) {
    const n = (fs.readFileSync(path.join(split, p), 'utf8').match(/<url>/g) || []).length;
    assert.ok(n <= 4, p + ' has ' + n + ' URLs');
    assert.ok(index.includes(BASE + '/' + p), 'index does not point to ' + p);
  }
});

test('every sitemap URL uses the one public domain', () => {
  const out = tmp();
  build(out);
  const xml = fs.readFileSync(path.join(out, 'sitemap.xml'), 'utf8');
  const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
  assert.ok(locs.length > 5);
  for (const u of locs) assert.ok(u.startsWith(BASE + '/'), 'foreign URL: ' + u);
});

test('--patch-index links only to pages that exist', () => {
  const out = tmp();
  assert.equal(build(out, ['--patch-index']).status, 0);
  const html = fs.readFileSync(path.join(out, 'index.html'), 'utf8');
  const links = [...html.matchAll(/<noscript>[\s\S]*?<\/noscript>/g)][0][0].match(/href="(\/[^"]*)"/g) || [];
  assert.ok(links.length >= 4, 'expected category, collection and legal links');
  for (const l of links) {
    const p = l.slice(6, -1);
    if (p === '/terms.html' || p === '/privacy.html') continue;
    assert.ok(fs.existsSync(path.join(out, p.replace(/^\//, ''), 'index.html')), 'link to a page that does not exist: ' + p);
  }
  assert.ok(!html.includes('href="/c/neon/"'), 'empty category must not be linked');
});

test('a catalog without wallpapers stops the build and deletes nothing', () => {
  const out = tmp();
  assert.equal(build(out).status, 0);
  const before = fs.readdirSync(path.join(out, 'c'));
  const empty = path.join(tmp(), 'empty.js');
  fs.writeFileSync(empty, 'window.WALLS_CONTENT=' + JSON.stringify({ categories: [], authors: [], walls: [] }) + ';');
  const r = spawnSync('python3', [path.join(root, 'tools', 'build-pages.py'), '--from-content', empty, '--out', out, '--base', BASE], { encoding: 'utf8' });
  assert.notEqual(r.status, 0);
  assert.deepEqual(fs.readdirSync(path.join(out, 'c')), before, 'existing pages were removed');
});
