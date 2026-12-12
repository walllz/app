/* Wallzz - skeleton / image placeholder checks (UX step, v1.9.99). Run:  node quality/tests/skeleton.test.js
   1. index.html ships the first-paint skeleton inside <main id="view" aria-busy="true"> (v1.9.95).
   2. The image placeholder CSS exists and is tied to the .imok class that app.js sets.
   3. app.js sets .imok on load, loadeddata and error, and watches for boxes added later.
   4. The placeholder does not keep running for reduced-motion users (global rule in index.html). */
const fs = require('fs'), path = require('path'), assert = require('assert');
const root = path.join(__dirname, '..', '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const html = read('index.html'), app = ['services/catalog-source.js','services/image-loader.js','app.js'].map(read).join('\n'), css = read('styles.css'); /* v1.9.147: the CSS lives in styles.css */
const T = [];
const test = (n, f) => T.push([n, f]);

test('first-paint skeleton is in index.html', () => {
  assert(/<main id="view" aria-busy="true">[\s\S]{0,400}class="card sk"/.test(html));
});
test('SK() in app.js uses the same .sk class', () => {
  assert(/const SK=\(\)=>`[^`]*class="card sk"/.test(app));
});
test('placeholder CSS covers .fc, .wide and .rc until .imok', () => {
  assert(css.includes('.fc:not(.imok),.wide:not(.imok),.rc:not(.imok){'));
  assert(/\.fc:not\(\.imok\)[^}]*animation:shim/.test(css));
});
test('app.js marks boxes .imok on load, loadeddata and error', () => {
  assert(/\['load','loadeddata','error'\]/.test(app));
  assert(app.includes("classList.add('imok')"));
});
test('app.js sweeps boxes added later and boxes without media', () => {
  assert(app.includes('new MutationObserver(ask)'));
  assert(app.includes('!m.length||'));
});
test('reduced motion shortens every animation', () => {
  assert(/prefers-reduced-motion:reduce\)\{\*,::before,::after\{animation-duration:\.01ms!important/.test(css));
});

let fails = 0;
for (const [n, f] of T) {
  try { f(); console.log('ok   ' + n); } catch (e) { fails++; console.log('FAIL ' + n + '\n     ' + e.message); }
}
console.log(fails ? fails + ' failed' : 'all ' + T.length + ' passed');
process.exit(fails ? 1 : 0);
