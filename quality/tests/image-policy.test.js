/* Wallzz - image loading policy (v1.9.118). Run:  node quality/tests/image-policy.test.js
   1 main image            -> eager + fetchpriority=high
   2 rest of first screen  -> lazy + decoding=async
   3 below first screen    -> no src yet (data-src), filled in by the observer
   4 next scroll           -> limited preload (IMGP.MAX at a time)
   5 far away              -> never requested */
const fs = require('fs'), path = require('path'), assert = require('assert');
const app = (['services/catalog-source.js','services/image-loader.js','app.js'].map(f=>fs.readFileSync(path.join(__dirname,'..','..',f),'utf8')).join('\n'));
const T = [];
const test = (n, f) => T.push([n, f]);

const a = app.indexOf('const IMGP={'), b = app.indexOf('/* ===== v1.9.99: image placeholders');  /* IMGP ends where the placeholder code (DOM access) starts */
assert(a > 0 && b > a, 'IMGP block not found');
const mk = () => new Function(app.slice(a, b) + '; globalThis.window={innerWidth:' + (mk.w || 390) + '}; return IMGP;')();

test('the first image of a page is the main image: eager + high priority', () => {
  const P = mk(); P.reset();
  const q = P.take(0);
  assert(/loading="eager"/.test(q.a) && /fetchpriority="high"/.test(q.a)); assert(!q.d);
});
test('the rest of the first screen is lazy + async decode and keeps its src', () => {
  const P = mk(); P.reset(); P.take(0);
  for (let i = 1; i < P.K; i++) { const q = P.take(0); assert(/loading="lazy"/.test(q.a) && /decoding="async"/.test(q.a)); assert(!q.d, 'image ' + i + ' must not be deferred'); }
});
test('images below the first screen are deferred (data-src)', () => {
  const P = mk(); P.reset(); for (let i = 0; i < P.K; i++) P.take(0);
  const q = P.take(0); assert(q.d, 'must be deferred'); assert(/loading="lazy"/.test(q.a));
});
test('first screen size follows the screen: 2 columns on a phone, more on wide screens', () => {
  mk.w = 390; assert.strictEqual(mk().reset() || 0, 0); const P1 = mk(); P1.reset(); assert.strictEqual(P1.K, 8);
  mk.w = 800; const P2 = mk(); P2.reset(); assert.strictEqual(P2.K, 16);
  mk.w = 1280; const P3 = mk(); P3.reset(); assert.strictEqual(P3.K, 20); mk.w = 390;
});
test('the viewer is never deferred and keeps loading="lazy" for its own eager swap', () => {
  const P = mk(); P.reset(); for (let i = 0; i < 40; i++) { const q = P.take(1); assert(!q.d); assert.strictEqual(q.a, ' loading="lazy"'); }
  assert(app.includes("face(x,0,1).split('loading=\"lazy\"').join('loading=\"eager\"')"), 'viewer swap to eager');
});
test('flat images (strips, thumbnails) are lazy + async; only the very first image of a page is eager', () => {
  const P = mk(); P.reset(); assert(/eager/.test(P.flat())); assert(/loading="lazy" decoding="async"/.test(P.flat()));
  P.reset(); P.flat(); assert(!P.take(0).d, 'a grid card after the main image is not deferred');
});
test('reset starts a new page (render() calls it)', () => {
  const P = mk(); P.reset(); P.take(0); P.take(0); P.reset(); assert(/eager/.test(P.take(0).a));
  assert(app.includes('function render(nv){wzScreen();IMGP.reset();'));
});
test('next-scroll preload is limited and nearest first', () => {
  assert(/MAX:6/.test(app), 'limit of 6 in flight'); assert(/rootMargin:'100% 0px'/.test(app), 'one screen ahead');
  assert(/IMGP\.Q\.sort\(\(a,b\)=>\(a\._t\|\|0\)-\(b\._t\|\|0\)\)/.test(app), 'nearest first');
});
test('deferred images and posters are invisible to the "loaded" helpers until they get a src', () => {
  assert(app.includes("im.hasAttribute('data-src'))return;"), 'imgMark skips deferred images');
  assert(app.includes("x.complete&&!x.hasAttribute('data-src')"), 'placeholder sweep waits for a src');
  assert(app.includes("(im.complete&&!im.hasAttribute('data-src'))"), 'splash counts only images that have a src');
});
test('new nodes are handed to the watcher and videos defer their poster', () => {
  assert(app.includes('IMGP.watch(n);'), 'mutation observer calls IMGP.watch');
  assert(app.includes("${Q.d?'data-poster':'poster'}"), 'video poster is deferred too');
});

let fails = 0;
for (const [n, f] of T) { try { f(); console.log('ok   ' + n); } catch (e) { fails++; console.log('FAIL ' + n + '\n     ' + e.message); } }
console.log(fails ? fails + ' failed' : 'all ' + T.length + ' passed');
process.exit(fails ? 1 : 0);
