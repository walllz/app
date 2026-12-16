/* Wallzz - duplicate content (SEO step 8). Run:  node quality/tests/seo-duplicates.test.js
   On generated sites (sample catalog with two wallpapers of the same name, and a 60-wallpaper category for pagination):
   - every page declares its own canonical URL (no query, no hash, no /page/1/)
   - no two pages share a <title> or a description; page 2 and later say which page they are
   - the sitemap lists exactly the canonical URLs, once each
   - the build reports duplicates, and the report function itself detects them. */
const fs = require('fs'), path = require('path'), os = require('os'), assert = require('assert');
const { execFileSync } = require('child_process');
const root = path.join(__dirname, '..', '..');
const T = []; const test = (n, f) => T.push([n, f]);
const BASE = 'https://wallzz.ir';

function site(catalog) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'wz-dup-'));
  fs.mkdirSync(path.join(tmp, 'tools')); fs.mkdirSync(path.join(tmp, 'data'));
  fs.copyFileSync(path.join(root, 'tools', 'build-pages.py'), path.join(tmp, 'tools', 'build-pages.py'));
  fs.cpSync(path.join(root, 'design-system'), path.join(tmp, 'design-system'), { recursive: true });
  fs.writeFileSync(path.join(tmp, 'data', 'catalog.json'), typeof catalog === 'string' ? fs.readFileSync(catalog, 'utf8') : JSON.stringify(catalog));
  const out = path.join(tmp, 'out');
  const stdout = execFileSync('python3', [path.join(tmp, 'tools', 'build-pages.py'), '--out', out, '--base', BASE], { encoding: 'utf8' });
  return { tmp, out, stdout };
}
function allHtml(out) {
  const list = [];
  (function walk(d) {
    for (const f of fs.readdirSync(d)) {
      const p = path.join(d, f);
      if (fs.statSync(p).isDirectory()) walk(p); else if (f.endsWith('.html')) list.push(p);
    }
  })(out);
  return list.map(p => ({ file: path.relative(out, p), url: BASE + '/' + path.relative(out, p).replace(/index\.html$/, ''), html: fs.readFileSync(p, 'utf8') }));
}
const index_ = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const canon_ = h => (h.match(/<link rel="canonical" href="([^"]+)"/) || [])[1];
const canonOf = h => (h.match(/<link rel="canonical" href="([^"]+)"/) || [])[1];
const titleOf = h => (h.match(/<title>([^<]*)<\/title>/) || [])[1];
const descOf = h => (h.match(/<meta name="description" content="([^"]*)"/) || [])[1];
const isStub = h => /http-equiv="refresh"/.test(h);

const small = site(path.join(__dirname, 'fixtures', 'catalog-sample.json'));
const many = (() => {
  const cat = { categories: [{ slug: 'nature', name: 'طبیعت' }], authors: [], wallpapers: [] };
  for (let i = 1; i <= 60; i++) cat.wallpapers.push({ id: 'n-' + String(i).padStart(3, '0'), title: 'والپیپر ' + i, type: 'img', categories: ['nature'],
    author: '', tags: [], added: '2026-02-' + String((i % 27) + 1).padStart(2, '0'), likes: { all: i },
    media: { main: 'https://cdn.example.test/n' + i + '.jpg', thumb: 'https://cdn.example.test/n' + i + 't.jpg' } });
  return site(cat);
})();

test('same-named wallpapers get different titles and descriptions (the id tells them apart)', () => {
  const a = fs.readFileSync(path.join(small.out, 'w', 'w-003', 'index.html'), 'utf8');
  const b = fs.readFileSync(path.join(small.out, 'w', 'w-005', 'index.html'), 'utf8');
  assert.notStrictEqual(titleOf(a), titleOf(b)); assert.notStrictEqual(descOf(a), descOf(b));
  assert(titleOf(a).includes('w-003') && titleOf(b).includes('w-005'));
});
test('pagination: page 2 has its own title and description, and says which page it is', () => {
  const p1 = fs.readFileSync(path.join(many.out, 'c', 'nature', 'index.html'), 'utf8');
  const p2 = fs.readFileSync(path.join(many.out, 'c', 'nature', 'page', '2', 'index.html'), 'utf8');
  assert.notStrictEqual(titleOf(p1), titleOf(p2)); assert.notStrictEqual(descOf(p1), descOf(p2));
  assert(/صفحه 2/.test(titleOf(p2)) && /صفحه 2/.test(descOf(p2)), 'page number missing');
  assert(!/صفحه/.test(titleOf(p1)), 'page 1 should not carry a page number');
});
test('every page declares its own canonical URL (redirect stubs point to their target)', () => {
  for (const { file, url, html } of allHtml(small.out).concat(allHtml(many.out))) {
    if (isStub(html)) continue;
    if (!/^(index\.html|.*\/index\.html)$/.test(file)) continue;   // only the pages themselves
    const c = canonOf(html);
    assert(c, 'no canonical: ' + file);
    assert.strictEqual(c, url, 'canonical of ' + file + ' is ' + c);
    const u = new URL(c);
    assert.strictEqual(u.search, ''); assert.strictEqual(u.hash, '');
    assert(!/\/page\/1\/$/.test(c), 'page 1 must not have its own /page/1/ URL');
  }
});
test('no two pages share a title or a description', () => {
  for (const site_ of [small, many]) {
    const pages = allHtml(site_.out).filter(p => !isStub(p.html));
    const t = pages.map(p => titleOf(p.html)), d = pages.map(p => descOf(p.html)).filter(Boolean);
    assert.strictEqual(new Set(t).size, t.length, 'duplicate titles: ' + t.filter((x, i) => t.indexOf(x) !== i).slice(0, 3).join(' | '));
    assert.strictEqual(new Set(d).size, d.length, 'duplicate descriptions');
  }
});
test('the sitemap lists each canonical URL exactly once and no pagination-1 or hash URLs', () => {
  for (const site_ of [small, many]) {
    const sm = fs.readFileSync(path.join(site_.out, 'sitemap.xml'), 'utf8');
    const locs = [...sm.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1].replace(/&amp;/g, '&'));
    assert.strictEqual(new Set(locs).size, locs.length, 'duplicate sitemap entries');
    assert(!locs.some(l => /\/page\/1\/|[?#]/.test(l)), 'bad sitemap URL');
    // the home page is the static index.html of the project, not a generated page
    const canon = new Set([BASE + '/', canon_(index_)].filter(Boolean));
    for (const f of ['privacy.html', 'terms.html']) canon.add(canon_(fs.readFileSync(path.join(root, f), 'utf8')));
    for (const p of allHtml(site_.out)) if (!isStub(p.html) && p.file.endsWith('index.html')) canon.add(canonOf(p.html));
    for (const l of locs) assert(canon.has(l), 'sitemap URL is not a canonical page: ' + l);
  }
});
test('the build reports no duplicates on the sample sites', () => {
  assert(!/WARNING/.test(small.stdout) && !/WARNING/.test(many.stdout), (small.stdout + many.stdout).slice(0, 300));
});
test('the duplicate report detects a real duplicate', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'wz-rep-'));
  fs.mkdirSync(path.join(tmp, 'x')); fs.mkdirSync(path.join(tmp, 'y'));
  const page = t => '<html><head><title>' + t + '</title><link rel="canonical" href="' + BASE + '/z/">' + '</head></html>';
  fs.writeFileSync(path.join(tmp, 'x', 'index.html'), page('Same'));
  fs.writeFileSync(path.join(tmp, 'y', 'index.html'), page('Same'));
  const py = "import importlib.util as u;s=u.spec_from_file_location('b','" + path.join(root, 'tools', 'build-pages.py') + "');m=u.module_from_spec(s);s.loader.exec_module(m);m.report_duplicates('" + tmp + "')";
  const o = execFileSync('python3', ['-c', py], { encoding: 'utf8' });
  assert(/WARNING duplicate title 'Same'/.test(o) && /WARNING duplicate canonical/.test(o), o);
  fs.rmSync(tmp, { recursive: true, force: true });
});

let fails = 0;
for (const [n, f] of T) { try { f(); console.log('ok   ' + n); } catch (e) { fails++; console.log('FAIL ' + n + '\n     ' + e.message); } }
console.log(fails ? fails + ' failed' : 'all ' + T.length + ' passed');
for (const s_ of [small, many]) fs.rmSync(s_.tmp, { recursive: true, force: true });
process.exit(fails ? 1 : 0);
