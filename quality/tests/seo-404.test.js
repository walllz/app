/* Wallzz - 404 page and redirects (SEO step 7). Run:  node quality/tests/seo-404.test.js
   1) 404.html: noindex, Persian with an English line, links back to the app, no external resources, HTTPS guard present
   2) tools/build-pages.py with a redirect list: the old address gets a page with a canonical link and a meta refresh to
      the new address; the redirect is not in the sitemap; the target must exist
   3) invalid redirect lists stop the build (chains, loops, missing slash, unknown target, duplicates, real page) */
const fs = require('fs'), path = require('path'), os = require('os'), assert = require('assert');
const { execFileSync } = require('child_process');
const root = path.join(__dirname, '..', '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const T = []; const test = (n, f) => T.push([n, f]);

test('404.html: noindex, lang fa, title, link home, no external resources, HTTPS guard', () => {
  const h = read('404.html');
  assert(/<meta name="robots" content="noindex/.test(h), 'not noindex');
  assert(/<html lang="fa"/.test(h));
  assert(/<title>[^<]{5,}<\/title>/.test(h));
  assert(/href="\/"/.test(h), 'no link back to home');
  assert(/upgrade-insecure-requests/.test(h) && /l\.protocol==='http:'/.test(h), 'HTTPS guard missing');
  const external = [...h.matchAll(/(?:src|href)="(https?:\/\/[^"]+)"/g)].map(m => m[1]);
  assert.deepStrictEqual(external, [], 'external resources on the error page');
  assert(!/<script[^>]*src=/.test(h), 'external script on the error page');
});

function build(redirects, extra) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'wz-404-'));
  fs.mkdirSync(path.join(tmp, 'tools')); fs.mkdirSync(path.join(tmp, 'data'));
  fs.copyFileSync(path.join(root, 'tools', 'build-pages.py'), path.join(tmp, 'tools', 'build-pages.py'));
  fs.cpSync(path.join(root, 'design-system'), path.join(tmp, 'design-system'), { recursive: true });
  fs.copyFileSync(path.join(__dirname, 'fixtures', 'catalog-sample.json'), path.join(tmp, 'data', 'catalog.json'));
  fs.writeFileSync(path.join(tmp, 'tools', 'redirects.json'), typeof redirects === 'string' ? redirects : JSON.stringify(redirects));
  const out = path.join(tmp, 'out');
  execFileSync('python3', [path.join(tmp, 'tools', 'build-pages.py'), '--out', out, '--base', 'https://wallzz.ir'], { stdio: 'pipe' });
  return { tmp, out };
}

test('good redirects: canonical + meta refresh to the new address, not in the sitemap, noindex', () => {
  const { tmp, out } = build(JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'redirects-sample.json'), 'utf8')));
  try {
    const stub = fs.readFileSync(path.join(out, 'w', 'old-001', 'index.html'), 'utf8');
    assert(stub.includes('<link rel="canonical" href="https://wallzz.ir/w/w-001/">'), 'canonical');
    assert(stub.includes('<meta http-equiv="refresh" content="0; url=/w/w-001/">'), 'refresh');
    assert(stub.includes('<meta name="robots" content="noindex">'), 'noindex');
    assert(fs.existsSync(path.join(out, 'c', 'old-cars', 'index.html')), 'category redirect');
    const sm = fs.readFileSync(path.join(out, 'sitemap.xml'), 'utf8');
    assert(!sm.includes('old-001') && !sm.includes('old-cars'), 'redirect source in sitemap');
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
});

const BAD = {
  'a chain (A -> B -> C)': [{ from: '/w/old-001/', to: '/w/old-002/' }, { from: '/w/old-002/', to: '/w/w-001/' }],
  'a loop to itself': [{ from: '/w/w-001/', to: '/w/w-001/' }],
  'a missing trailing slash': [{ from: '/w/old-001', to: '/w/w-001/' }],
  'an unknown target': [{ from: '/w/old-001/', to: '/w/does-not-exist/' }],
  'a duplicate source': [{ from: '/w/old-001/', to: '/w/w-001/' }, { from: '/w/old-001/', to: '/w/w-003/' }],
  'a query string': [{ from: '/w/old-001/', to: '/w/w-001/?x=1' }],
  'a source that is a real page': [{ from: '/w/w-002/', to: '/w/w-001/' }],
};
for (const [name, list] of Object.entries(BAD)) {
  test('invalid redirects stop the build: ' + name, () => {
    let err = null;
    try { build(list); } catch (e) { err = e; }
    assert(err, 'build should have failed');
    // it must fail for the right reason (our message), not because of a crash elsewhere
    assert(/redirects\.json/.test(String(err.stderr || '')), 'wrong failure: ' + String(err.stderr || err.message).slice(0, 200));
  });
}
test('empty redirect list is valid', () => {
  const { tmp } = build([]); fs.rmSync(tmp, { recursive: true, force: true });
});

let fails = 0;
for (const [n, f] of T) { try { f(); console.log('ok   ' + n); } catch (e) { fails++; console.log('FAIL ' + n + '\n     ' + e.message); } }
console.log(fails ? fails + ' failed' : 'all ' + T.length + ' passed');
process.exit(fails ? 1 : 0);
