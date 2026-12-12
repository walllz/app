/* Wallzz - image alt text (SEO step 4). Run:  node quality/tests/seo-alt.test.js
   1) app.js: wallpaper pictures carry the wallpaper title; decorative pictures (mockups, mosaics, blurred
      backgrounds) keep alt="" on purpose, so screen readers skip them.
   2) tools/build-pages.py on a fictional sample catalog: every <img> in every generated page has a non-empty alt,
      the alt is escaped (no raw < or " inside an attribute), and a wallpaper with no title still gets an alt. */
const fs = require('fs'), path = require('path'), os = require('os'), assert = require('assert');
const { execFileSync } = require('child_process');
const root = path.join(__dirname, '..', '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const T = []; const test = (n, f) => T.push([n, f]);

test('app.js: wallpaper images have alt text from the title (4 places)', () => {
  const s = read('app.js');
  const titled = s.split('alt="${esc(tl(w.title)||\'Wallzz\')}"').length - 1;
  assert.strictEqual(titled, 4, 'expected 4 wallpaper images with alt, found ' + titled);
});
test('app.js: decorative images keep alt="" (mockups, mosaics, previews of settings)', () => {
  const s = read('app.js');
  const empty = s.split('alt=""').length - 1;
  assert.strictEqual(empty, 16, 'decorative alt="" count changed to ' + empty + ': review the new image before accepting');
});

test('build-pages.py on the sample catalog: every generated <img> has a non-empty, escaped alt', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'wz-alt-'));
  fs.mkdirSync(path.join(tmp, 'tools')); fs.mkdirSync(path.join(tmp, 'data'));
  fs.copyFileSync(path.join(root, 'tools', 'build-pages.py'), path.join(tmp, 'tools', 'build-pages.py'));
  fs.copyFileSync(path.join(__dirname, 'fixtures', 'catalog-sample.json'), path.join(tmp, 'data', 'catalog.json'));
  const out = path.join(tmp, 'out');
  execFileSync('python3', [path.join(tmp, 'tools', 'build-pages.py'), '--out', out, '--base', 'https://wallzz.ir'], { stdio: 'pipe' });
  const pages = [];
  (function walk(d) {
    for (const f of fs.readdirSync(d)) {
      const p = path.join(d, f);
      if (fs.statSync(p).isDirectory()) walk(p); else if (f.endsWith('.html')) pages.push(p);
    }
  })(out);
  assert(pages.length >= 4, 'expected several generated pages, got ' + pages.length);
  let imgs = 0;
  for (const p of pages) {
    const html = fs.readFileSync(p, 'utf8');
    for (const m of html.matchAll(/<img\b[^>]*>/g)) {
      imgs++;
      const alt = (m[0].match(/\salt="([^"]*)"/) || [])[1];
      assert(alt && alt.trim().length > 0, 'empty alt in ' + path.relative(out, p) + ': ' + m[0].slice(0, 120));
      assert(!/[<>]/.test(alt), 'unescaped markup in alt: ' + alt);
    }
  }
  assert(imgs > 0, 'no images generated');
  // the wallpaper with no title still gets a usable alt (fallback text, not empty)
  const detail = fs.readFileSync(path.join(out, 'w', 'w-002', 'index.html'), 'utf8');
  assert(/<img[^>]*alt="[^"]+"/.test(detail), 'untitled wallpaper has no alt');
  // the escaped title in the detail page
  const d1 = fs.readFileSync(path.join(out, 'w', 'w-001', 'index.html'), 'utf8');
  assert(d1.includes('&quot;طلایی&quot;') && d1.includes('&lt;b&gt;'), 'title not escaped on the detail page');
  fs.rmSync(tmp, { recursive: true, force: true });
});

let fails = 0;
for (const [n, f] of T) { try { f(); console.log('ok   ' + n); } catch (e) { fails++; console.log('FAIL ' + n + '\n     ' + e.message); } }
console.log(fails ? fails + ' failed' : 'all ' + T.length + ' passed');
process.exit(fails ? 1 : 0);
