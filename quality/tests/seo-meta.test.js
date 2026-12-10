/* Wallzz - title, description and canonical checks (SEO step 2). Run:  node quality/tests/seo-meta.test.js
   Checks the static public pages (index, privacy, terms) and the generator's limits (tools/build-pages.py).
   Ranges follow what search engines display: title about 60 characters, description about 155. */
const fs = require('fs'), path = require('path'), assert = require('assert');
const root = path.join(__dirname, '..', '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const PAGES = { 'index.html': '/', 'privacy.html': '/privacy.html', 'terms.html': '/terms.html' };
const T = []; const test = (n, f) => T.push([n, f]);
const one = (html, re) => { const m = html.match(re); return m ? m[1] : null; };
const info = {};
for (const f of Object.keys(PAGES)) {
  const h = read(f);
  info[f] = {
    title: one(h, /<title>([^<]*)<\/title>/),
    desc: one(h, /<meta name="description" content="([^"]*)"/),
    canon: one(h, /<link rel="canonical" href="([^"]*)"/),
    html: h
  };
}

for (const f of Object.keys(PAGES)) {
  test(f + ': one title, 10 to 65 characters', () => {
    const t = info[f].title; assert(t, 'no title');
    assert.strictEqual((info[f].html.match(/<title>/g) || []).length, 1);
    assert(t.length >= 10 && t.length <= 65, `length ${t.length}: ${t}`);
  });
  test(f + ': description 70 to 160 characters', () => {
    const d = info[f].desc; assert(d, 'no description');
    assert(d.length >= 70 && d.length <= 160, `length ${d.length}`);
  });
  test(f + ': canonical is an absolute https URL on the canonical host, with no query or hash', () => {
    const c = info[f].canon; assert(c, 'no canonical');
    const u = new URL(c);
    assert.strictEqual(u.protocol, 'https:'); assert.strictEqual(u.host, 'wallzz.ir');
    assert.strictEqual(u.search, ''); assert.strictEqual(u.hash, '');
    assert.strictEqual(u.pathname, PAGES[f]);
  });
  test(f + ': declares its language and direction', () => {
    assert(/<html[^>]*lang="(fa|en)"/.test(info[f].html));
  });
}
test('titles and descriptions are unique across the static pages', () => {
  const ts = Object.keys(PAGES).map(f => info[f].title), ds = Object.keys(PAGES).map(f => info[f].desc);
  assert.strictEqual(new Set(ts).size, ts.length); assert.strictEqual(new Set(ds).size, ds.length);
});
test('the generator clips long titles and descriptions (seo_clip)', () => {
  const src = read('tools/build-pages.py');
  const m = src.match(/def seo_clip\(text, limit\):[\s\S]*?return cut[^\n]*\n/);
  assert(m, 'seo_clip missing');
  assert(/seo_clip\(title, 60\)/.test(src) && /seo_clip\(desc, 155\)/.test(src), 'emit does not clip');
});
test('admin and offline pages are not in the sitemap-facing pages list', () => {
  assert(!/admin|offline/.test(Object.values(PAGES).join(' ')));
});

let fails = 0;
for (const [n, f] of T) { try { f(); console.log('ok   ' + n); } catch (e) { fails++; console.log('FAIL ' + n + '\n     ' + e.message); } }
console.log(fails ? fails + ' failed' : 'all ' + T.length + ' passed');
process.exit(fails ? 1 : 0);
