/* Wallzz - robots.txt checks (SEO step 1). Run:  node quality/tests/seo-robots.test.js
   Parses the User-agent: * group the way crawlers do (longest matching rule wins, '*' wildcard, '$' end anchor)
   and checks the public pages stay open, the internal areas stay closed, and the Sitemap line matches the canonical host. */
const fs = require('fs'), path = require('path'), assert = require('assert');
const root = path.join(__dirname, '..', '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const robots = read('robots.txt');

function rules(text) {
  const out = []; let applies = false;
  for (let line of text.split(/\r?\n/)) {
    line = line.replace(/#.*/, '').trim();
    if (!line) continue;
    const m = line.match(/^([A-Za-z-]+)\s*:\s*(.*)$/); if (!m) continue;
    const k = m[1].toLowerCase(), v = m[2].trim();
    if (k === 'user-agent') applies = v === '*';
    else if (applies && (k === 'allow' || k === 'disallow')) out.push({ type: k, path: v });
  }
  return out;
}
function toRegex(p) {
  const end = p.endsWith('$'); const body = end ? p.slice(0, -1) : p;
  const src = body.split('*').map(s => s.replace(/[.+?^${}()|[\]\\]/g, '\\$&')).join('.*');
  return new RegExp('^' + src + (end ? '$' : ''));
}
function allowed(urlPath) {
  let best = null;
  for (const r of rules(robots)) {
    if (r.path === '') continue;                       // empty Disallow = allow all
    if (!toRegex(r.path).test(urlPath)) continue;
    if (!best || r.path.length > best.path.length || (r.path.length === best.path.length && r.type === 'allow')) best = r;
  }
  return !best || best.type === 'allow';
}

const T = []; const test = (n, f) => T.push([n, f]);

test('public pages are crawlable', () => {
  for (const p of ['/', '/index.html', '/privacy.html', '/terms.html', '/w/some-wallpaper/', '/c/animals/', '/a/author-name/', '/collection/summer/', '/sitemap.xml'])
    assert(allowed(p), 'should be allowed: ' + p);
});
test('internal and sensitive paths are closed', () => {
  for (const p of ['/admin.html', '/admin-backup.json', '/supabase/schema.sql', '/tools/build-pages.py', '/quality/tests/errlog.test.js', '/security/README-fa.md', '/.github/workflows/tests.yml', '/index.html?preview=1', '/index.html?noanalytics=1'])
    assert(!allowed(p), 'should be blocked: ' + p);
});
test('the Sitemap line points to the canonical host', () => {
  const sm = (robots.match(/^Sitemap:\s*(\S+)/m) || [])[1];
  assert(sm, 'no Sitemap line');
  const canon = (read('index.html').match(/<link rel="canonical" href="([^"]+)"/) || [])[1];
  assert.strictEqual(new URL(sm).host, new URL(canon).host);
});
test('admin and offline pages are noindex (robots.txt alone does not de-index)', () => {
  assert(/noindex/.test(read('admin.html').match(/<meta name="robots"[^>]*>/)[0]));
  assert(/noindex/.test(read('offline.html').match(/<meta name="robots"[^>]*>/)[0]));
});
test('index.html stays indexable', () => {
  assert(/index,follow/.test(read('index.html').match(/<meta name="robots"[^>]*>/)[0]));
});

let fails = 0;
for (const [n, f] of T) { try { f(); console.log('ok   ' + n); } catch (e) { fails++; console.log('FAIL ' + n + '\n     ' + e.message); } }
console.log(fails ? fails + ' failed' : 'all ' + T.length + ' passed');
process.exit(fails ? 1 : 0);
