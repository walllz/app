/* Wallzz - release consistency (quality step 4-9 support). Run:  node quality/tests/version-sync.test.js
   Rule from the README: VER in sw.js = window.APP_VER in index.html = every ?v= script tag. A mismatch means
   users may run a new app with an old cache, or the service worker precaches a file that is not loaded. */
const fs = require('fs'), path = require('path'), assert = require('assert');
const root = path.join(__dirname, '..', '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const T = [];
const test = (n, f) => T.push([n, f]);

const sw = read('sw.js'), html = read('index.html');
const VER = (sw.match(/const VER='([0-9]+\.[0-9]+\.[0-9]+)'/) || [])[1];

test('sw.js has a version', () => assert(VER, 'VER not found in sw.js'));
test('index.html APP_VER equals sw.js VER', () => {
  assert.strictEqual((html.match(/window\.APP_VER="([0-9.]+)"/) || [])[1], VER);
});
test('the splash shows the same version even if app.js never runs', () => {
  assert.strictEqual((html.match(/<div class="sp-v">v([0-9.]+)<\/div>/) || [])[1], VER);
});
test('every app script tag uses the same ?v= (errlog, analytics, rum, app)', () => {
  const tags = {};
  for (const m of html.matchAll(/src="(errlog|analytics|rum|app)\.js\?v=([0-9.]+)"/g)) tags[m[1]] = m[2];
  assert.deepStrictEqual(Object.keys(tags).sort(), ['analytics', 'app', 'errlog', 'rum']);
  for (const k of Object.keys(tags)) assert.strictEqual(tags[k], VER, k + '.js');
});
test('index.html links styles.css with the same ?v= and the service worker precaches it', () => {
  assert.strictEqual((html.match(/<link rel="stylesheet" href="styles\.css\?v=([0-9.]+)">/) || [])[1], VER);
  assert(sw.includes("'styles.css?v='+VER"), 'styles.css not in CORE');
  assert(!/<style[\s>]/.test(html), 'index.html has an inline <style> again');
});
test('service worker precaches the same script versions', () => {
  for (const f of ['index.html', 'app.js?v=', 'errlog.js?v=', 'analytics.js?v=', 'rum.js?v=', 'offline.html']) {
    assert(sw.includes("'" + f) || sw.includes("'" + f.replace(/\?v=$/, '') + "'") || sw.includes(f), 'missing in CORE: ' + f);
  }
  assert(sw.includes("'analytics.js?v='+VER") && sw.includes("'rum.js?v='+VER"), 'analytics/rum not in CORE');
});
test('the files exist', () => {
  for (const f of ['analytics.js', 'rum.js', 'errlog.js', 'app.js', 'styles.css', 'offline.html', 'supabase/migrations/009_analytics.sql', 'supabase/migrations/010_rum.sql']) {
    assert(fs.existsSync(path.join(root, f)), f);
  }
});

let fails = 0;
for (const [n, f] of T) {
  try { f(); console.log('ok   ' + n); } catch (e) { fails++; console.log('FAIL ' + n + '\n     ' + e.message); }
}
console.log(fails ? fails + ' failed' : 'all ' + T.length + ' passed (VER ' + VER + ')');
process.exit(fails ? 1 : 0);
