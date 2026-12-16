/* Wallzz - breadcrumb navigation (SEO step 6). Run:  node quality/tests/seo-breadcrumb.test.js
   Builds the sample catalog and checks, on the generated files:
   - the visible trail (<nav aria-label="مسیر">) and the BreadcrumbList JSON-LD show the same names in the same order
   - the last item is the current page (aria-current, no link), the others link to pages that really exist
   - the separator and the long-title rule for RTL pages are in the stylesheet. */
const fs = require('fs'), path = require('path'), os = require('os'), assert = require('assert');
const { execFileSync } = require('child_process');
const root = path.join(__dirname, '..', '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const T = []; const test = (n, f) => T.push([n, f]);
const unesc = s => s.replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#x27;|&#39;/g, "'").replace(/&amp;/g, '&');

let out, tmp;
function build() {
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'wz-bc-'));
  fs.mkdirSync(path.join(tmp, 'tools')); fs.mkdirSync(path.join(tmp, 'data'));
  fs.copyFileSync(path.join(root, 'tools', 'build-pages.py'), path.join(tmp, 'tools', 'build-pages.py'));
  fs.cpSync(path.join(root, 'design-system'), path.join(tmp, 'design-system'), { recursive: true });
  fs.copyFileSync(path.join(__dirname, 'fixtures', 'catalog-sample.json'), path.join(tmp, 'data', 'catalog.json'));
  out = path.join(tmp, 'out');
  execFileSync('python3', [path.join(tmp, 'tools', 'build-pages.py'), '--out', out, '--base', 'https://wallzz.ir'], { stdio: 'pipe' });
}
function trail(html) {
  const nav = (html.match(/<nav aria-label="مسیر"><ol>([\s\S]*?)<\/ol><\/nav>/) || [])[1];
  assert(nav, 'no visible breadcrumb nav');
  return [...nav.matchAll(/<li(?: aria-current="page")?>(?:<a href="([^"]+)">)?([^<]*)(?:<\/a>)?<\/li>/g)]
    .map(m => ({ href: m[1] || null, name: unesc(m[2]), current: /aria-current/.test(m[0]) }));
}
function ld(html) {
  const b = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(m => JSON.parse(m[1]));
  const nodes = b.flatMap(x => (Array.isArray(x) ? x : (x['@graph'] || [x])));
  return nodes.find(n => n['@type'] === 'BreadcrumbList');
}

test('build: sample catalog generates the pages used below', () => {
  build();
  for (const f of ['w/w-001/index.html', 'c/nature/index.html', 'a/author-1/index.html']) assert(fs.existsSync(path.join(out, f)), f);
});

const pages = ['w/w-001/index.html', 'c/nature/index.html', 'a/author-1/index.html'];
for (const p of pages) {
  test(p + ': visible trail and JSON-LD agree (names and order)', () => {
    const html = fs.readFileSync(path.join(out, p), 'utf8');
    const t = trail(html), j = ld(html);
    assert(j, 'no BreadcrumbList');
    assert.deepStrictEqual(t.map(x => x.name), j.itemListElement.map(x => x.name));
    assert(t.length >= 2, 'trail too short');
  });
  test(p + ': last item is the current page (no link), the others are real links', () => {
    const html = fs.readFileSync(path.join(out, p), 'utf8');
    const t = trail(html);
    const last = t[t.length - 1];
    assert(last.current && last.href === null, 'last item must be aria-current without a link');
    for (const x of t.slice(0, -1)) {
      assert(x.href && !x.current, 'linked item expected: ' + x.name);
      const target = path.join(out, x.href.replace(/^\//, ''), 'index.html');
      if (x.href !== '/') assert(fs.existsSync(target), 'broken breadcrumb link ' + x.href);
    }
  });
  test(p + ': JSON-LD positions run 1..n and the item URLs are absolute https', () => {
    const j = ld(fs.readFileSync(path.join(out, p), 'utf8'));
    j.itemListElement.forEach((li, i) => {
      assert.strictEqual(li.position, i + 1);
      assert(/^https:\/\/wallzz\.ir\//.test(li.item), li.item);
    });
  });
}
test('wallpaper trail: Home > category > title', () => {
  const t = trail(fs.readFileSync(path.join(out, 'w/w-001/index.html'), 'utf8'));
  assert.deepStrictEqual(t.map(x => x.name), ['Wallzz', 'طبیعت', 'غروب "طلایی" <b>تست</b> & آسمان']);
});
test('stylesheet: RTL separator and long-title truncation', () => {
  const css = fs.readFileSync(path.join(out, 'w/w-001/index.html'), 'utf8');
  assert(css.includes("content:'‹'"), 'RTL separator missing');
  assert(!css.includes("content:'›'"), 'LTR separator still present');
  assert(/li:last-child\{[^}]*text-overflow:ellipsis/.test(css), 'long last item is not truncated');
});
test('wallpaper trail is the same on the page and in the JSON-LD for hostile titles', () => {
  const html = fs.readFileSync(path.join(out, 'w/w-004/index.html'), 'utf8');
  const t = trail(html), j = ld(html);
  assert.deepStrictEqual(t.map(x => x.name), j.itemListElement.map(x => x.name));
});

let fails = 0;
for (const [n, f] of T) { try { f(); console.log('ok   ' + n); } catch (e) { fails++; console.log('FAIL ' + n + '\n     ' + e.message); } }
if (tmp) fs.rmSync(tmp, { recursive: true, force: true });
console.log(fails ? fails + ' failed' : 'all ' + T.length + ' passed');
process.exit(fails ? 1 : 0);
