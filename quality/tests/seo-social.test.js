/* Wallzz - Open Graph and Twitter Card checks (SEO step 3). Run:  node quality/tests/seo-social.test.js
   Checks the static public pages and the generator template: required tags present, og:title / og:url agree with the
   <title> and canonical, the share image exists in the repository with the declared size and a 1.91:1 ratio. */
const fs = require('fs'), path = require('path'), assert = require('assert');
const root = path.join(__dirname, '..', '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const PAGES = ['index.html', 'privacy.html', 'terms.html'];
const REQUIRED_OG = ['og:type', 'og:site_name', 'og:title', 'og:description', 'og:url', 'og:image', 'og:image:width', 'og:image:height', 'og:image:alt'];
const REQUIRED_TW = ['twitter:card', 'twitter:title', 'twitter:description', 'twitter:image', 'twitter:image:alt'];

function metas(html) {
  const out = {};
  for (const m of html.matchAll(/<meta\s+(?:property|name)="([^"]+)"\s+content="([^"]*)"/g)) out[m[1]] = m[2];
  return out;
}
function pngSize(file) {
  const b = fs.readFileSync(file);
  assert.strictEqual(b.slice(1, 4).toString('ascii'), 'PNG', file + ' is not a PNG');
  return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
}
const T = []; const test = (n, f) => T.push([n, f]);

for (const f of PAGES) {
  const html = read(f), m = metas(html);
  const title = (html.match(/<title>([^<]*)<\/title>/) || [])[1];
  const canon = (html.match(/<link rel="canonical" href="([^"]+)"/) || [])[1];

  test(f + ': all Open Graph and Twitter tags are present', () => {
    for (const k of REQUIRED_OG.concat(REQUIRED_TW)) assert(m[k] !== undefined, 'missing ' + k);
  });
  test(f + ': og:title and twitter:title match the <title> (decoded)', () => {
    const dec = s => s.replace(/&amp;/g, '&');
    assert.strictEqual(dec(m['og:title']), dec(title));
    assert.strictEqual(dec(m['twitter:title']), dec(title));
  });
  test(f + ': og:url equals the canonical URL', () => {
    assert.strictEqual(m['og:url'], canon);
  });
  test(f + ': share image is an absolute https URL that exists in the repository', () => {
    const img = m['og:image'];
    assert(/^https:\/\/wallzz\.ir\//.test(img), img);
    assert.strictEqual(m['twitter:image'], img);
    assert(fs.existsSync(path.join(root, img.replace('https://wallzz.ir/', ''))), 'file not found for ' + img);
  });
  test(f + ': declared image size matches the file and is 1200x630', () => {
    const img = m['og:image'], size = pngSize(path.join(root, img.replace('https://wallzz.ir/', '')));
    assert.strictEqual(size.w, +m['og:image:width']); assert.strictEqual(size.h, +m['og:image:height']);
    assert.strictEqual(size.w, 1200); assert.strictEqual(size.h, 630);
  });
  test(f + ': twitter:card is a valid value', () => {
    assert(['summary', 'summary_large_image'].includes(m['twitter:card']), m['twitter:card']);
  });
  test(f + ': og:description is a real sentence (not empty, not the same as the title)', () => {
    assert(m['og:description'].length >= 40 && m['og:description'] !== m['og:title']);
  });
}

test('generator template emits the Twitter and alt tags for every generated page', () => {
  const g = read('tools/build-pages.py');
  for (const k of ['twitter:title', 'twitter:description', 'twitter:image', 'twitter:image:alt', 'og:image:alt'])
    assert(g.includes(k), 'build-pages.py does not emit ' + k);
  assert(g.includes("'/icons/og-card.png'"), 'default share image is not the 1200x630 card');
});

let fails = 0;
for (const [n, f] of T) { try { f(); console.log('ok   ' + n); } catch (e) { fails++; console.log('FAIL ' + n + '\n     ' + e.message); } }
console.log(fails ? fails + ' failed' : 'all ' + T.length + ' passed');
process.exit(fails ? 1 : 0);
