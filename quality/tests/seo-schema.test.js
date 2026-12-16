/* Wallzz - Schema.org structured data (SEO step 5). Run:  node quality/tests/seo-schema.test.js
   1) static pages: every JSON-LD block parses, has the schema.org context, and its nodes reference each other correctly
   2) tools/build-pages.py on the sample catalog (including a hostile title): JSON-LD parses, breadcrumbs are numbered
      from 1, image nodes have an absolute https contentUrl, and nothing can close the <script> tag early. */
const fs = require('fs'), path = require('path'), os = require('os'), assert = require('assert');
const { execFileSync } = require('child_process');
const root = path.join(__dirname, '..', '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const T = []; const test = (n, f) => T.push([n, f]);

function blocks(html) {
  return [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(m => {
    return JSON.parse(m[1]);                                   // \u003c etc. are valid JSON escapes
  });
}
function nodes(html) {
  // JSON-LD may be one node, a @graph object, or an array of nodes (the generator writes an array)
  return blocks(html).flatMap(b => (Array.isArray(b) ? b : (b['@graph'] ? b['@graph'] : [b])));
}

test('index.html: WebSite, WebApplication and Organization, linked by @id', () => {
  const ns = nodes(read('index.html'));
  const types = ns.map(n => n['@type']);
  for (const t of ['WebSite', 'WebApplication', 'Organization']) assert(types.includes(t), 'missing ' + t);
  const org = ns.find(n => n['@type'] === 'Organization');
  assert.strictEqual(org['@id'], 'https://wallzz.ir/#org');
  assert(/^https:\/\//.test(org.logo.url));
  for (const n of ns.filter(n => ['WebSite', 'WebApplication'].includes(n['@type']))) {
    assert.strictEqual(n.publisher['@id'], 'https://wallzz.ir/#org', n['@type'] + ' publisher link');
  }
  const app = ns.find(n => n['@type'] === 'WebApplication');
  assert(app.offers && app.offers['@type'] === 'Offer' && app.offers.price === '0', 'free offer missing');
  assert(/^https:\/\//.test(app.image));
});
for (const f of ['privacy.html', 'terms.html']) {
  test(f + ': one WebPage node with name, url, inLanguage and isPartOf the site', () => {
    const ns = nodes(read(f)); const p = ns.find(n => n['@type'] === 'WebPage');
    assert(p, 'no WebPage');
    assert(p.name && p.url && p.inLanguage && p.isPartOf && p.isPartOf['@id'] === 'https://wallzz.ir/#site');
    const canon = (read(f).match(/<link rel="canonical" href="([^"]+)"/) || [])[1];
    assert.strictEqual(p.url, canon, 'WebPage url must equal the canonical URL');
  });
}
test('every static page: all JSON-LD blocks parse and use the schema.org context', () => {
  for (const f of ['index.html', 'privacy.html', 'terms.html']) {
    for (const b of blocks(read(f))) assert.strictEqual(b['@context'], 'https://schema.org', f);
    for (const m of read(f).matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g))
      assert(!/<|>|&/.test(m[1]), f + ': raw < > or & inside JSON-LD');
  }
});

test('generated pages (sample catalog): valid JSON-LD, numbered breadcrumbs, https images, no early </script>', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'wz-ld-'));
  fs.mkdirSync(path.join(tmp, 'tools')); fs.mkdirSync(path.join(tmp, 'data'));
  fs.copyFileSync(path.join(root, 'tools', 'build-pages.py'), path.join(tmp, 'tools', 'build-pages.py'));
  fs.cpSync(path.join(root, 'design-system'), path.join(tmp, 'design-system'), { recursive: true });
  fs.copyFileSync(path.join(__dirname, 'fixtures', 'catalog-sample.json'), path.join(tmp, 'data', 'catalog.json'));
  const out = path.join(tmp, 'out');
  execFileSync('python3', [path.join(tmp, 'tools', 'build-pages.py'), '--out', out, '--base', 'https://wallzz.ir'], { stdio: 'pipe' });
  const detail = fs.readFileSync(path.join(out, 'w', 'w-001', 'index.html'), 'utf8');
  const ns = nodes(detail);
  const bc = ns.find(n => n['@type'] === 'BreadcrumbList');
  assert(bc, 'no BreadcrumbList on the wallpaper page');
  bc.itemListElement.forEach((li, i) => assert.strictEqual(li.position, i + 1, 'breadcrumb position'));
  const img = ns.find(n => n['@type'] === 'ImageObject');
  assert(img, 'no ImageObject'); assert(/^https:\/\//.test(img.contentUrl), 'contentUrl');
  assert(img.publisher && img.publisher.name, 'ImageObject publisher');
  // hostile title: it must not terminate the script element, in any generated page
  const hostile = fs.readFileSync(path.join(out, 'w', 'w-004', 'index.html'), 'utf8');
  const ldText = [...hostile.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(m => m[1]);
  assert(ldText.every(t => !/<|>|&/.test(t)), 'raw < > or & inside a JSON-LD block');
  assert(!/<script>alert\(1\)/.test(hostile), 'hostile markup reached the page');
  assert(blocks(hostile).length >= 1, 'JSON-LD of the hostile page does not parse');
  fs.rmSync(tmp, { recursive: true, force: true });
});

let fails = 0;
for (const [n, f] of T) { try { f(); console.log('ok   ' + n); } catch (e) { fails++; console.log('FAIL ' + n + '\n     ' + e.message); } }
console.log(fails ? fails + ' failed' : 'all ' + T.length + ' passed');
process.exit(fails ? 1 : 0);
