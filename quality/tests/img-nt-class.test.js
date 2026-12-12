/* Wallzz - the "no transition" class of images must not be the night-layer class. Run:  node quality/tests/img-nt-class.test.js
   History: until v1.9.133 images that were already seen got class "nt", which is also the day/night cards' night layer
   (position:absolute, starfield background, opacity pulse "ntf" every 11 s), so seen images were affected by that rule. */
const fs = require('fs'), path = require('path'), assert = require('assert');
const root = path.join(__dirname, '..', '..');
const app = (['services/catalog-source.js','services/image-loader.js','app.js'].map(f=>fs.readFileSync(path.join(root,f),'utf8')).join('\n')), css = fs.readFileSync(path.join(root, 'styles.css'), 'utf8');
const T = [], test = (n, f) => T.push([n, f]);
test('image code uses nti, never nt', () => {
  const i = app.indexOf('function imgDone'), j = app.indexOf("document.addEventListener('error'", i);
  const block = app.slice(i, j);
  assert(/classList\.add\('nti'\)/.test(block) && /contains\('nti'\)/.test(block));
  assert(!/classList\.(add|contains|remove)\('nt'\)/.test(block), 'an image still gets class nt');
});
test('nav pill uses npt, never nt', () => {
  const i = app.indexOf('function navPill'), j = app.indexOf('function miniHdr', i);
  assert(!/'nt'|npill nt/.test(app.slice(i, j)), 'navPill still uses nt');
  assert(/npill npt/.test(app.slice(i, j)));
});
test('css: nti removes the blur-up transition, and nothing but the night layer is styled .nt', () => {
  assert(css.includes('img[loading].nti{transition:none!important}'));
  assert(!/img\[loading\]\.nt\b(?!i)/.test(css) && !/npill\.nt\b/.test(css));
});
let failed = 0;
for (const [n, f] of T) { try { f(); console.log('ok   ' + n); } catch (e) { failed++; console.log('FAIL ' + n + '\n     ' + e.message); } }
console.log(failed ? failed + ' failed' : 'all ' + T.length + ' passed'); process.exitCode = failed ? 1 : 0;
