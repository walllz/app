/* Wallzz app v1.9.182 - swiping a toast / the offline banner away. Run:  node quality/tests/toast-swipe.test.js
   swipeAway() is taken from app.js and driven with fake pointer events. */
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const read = f => fs.readFileSync(path.join(__dirname, '..', '..', f), 'utf8');
const app = read('app.js'), css = read('styles.css');
const a = app.indexOf('function swipeAway('), b = app.indexOf('return{abort(){stop();clear()}}}', a) + 'return{abort(){stop();clear()}}}'.length;
assert(a > 0 && b > a, 'swipeAway not found');
const T = []; const test = (n, f) => T.push([n, f]);
function rig(up) {
  const L = {}, st = {}, cls = new Set(), log = { dismiss: 0, hold: 0, release: 0 };
  const el = { offsetWidth: 300, style: { setProperty: (k, v) => { st[k] = v }, removeProperty: k => { delete st[k] }, set opacity(v) { st.opacity = v }, get opacity() { return st.opacity } },
    classList: { add: c => cls.add(c), remove: c => cls.delete(c), contains: c => cls.has(c) }, addEventListener: (t, f, cap) => { (L[t] = L[t] || []).push(f) }, setPointerCapture() {} };
  const sb = { setTimeout: f => 0, Math, Object }; vm.createContext(sb);
  vm.runInContext(app.slice(a, b) + ';this.swipeAway=swipeAway', sb);
  let hidden = false;
  const h = sb.swipeAway(el, { up, active: () => true, hold: () => log.hold++, release: () => log.release++, dismiss: () => { log.dismiss++; hidden = true }, hidden: () => hidden });
  let t = 0; const fire = (type, o = {}) => { const e = { button: 0, pointerId: 1, timeStamp: (t += 16), target: { closest: () => null }, stopped: false, stopPropagation() { this.stopped = true }, preventDefault() {}, ...o }; (L[type] || []).forEach(f => f(e)); return e };
  const drag = (pts) => { fire('pointerdown', { clientX: pts[0][0], clientY: pts[0][1] }); pts.slice(1).forEach(p => fire('pointermove', { clientX: p[0], clientY: p[1] })); fire('pointerup', {}) };
  return { el, st, cls, log, fire, drag, h };
}
test('a long sideways swipe dismisses and flies out the way it was going', () => {
  const r = rig(); r.drag([[200, 500], [150, 502], [90, 504], [50, 503]]);
  assert.strictEqual(r.log.dismiss, 1); assert(parseFloat(r.st['--dx']) < -150); assert.strictEqual(r.st['--dy'], '0px');
});
test('the vertical part of a sideways swipe is ignored (axis lock: no diagonal wandering)', () => {
  const r = rig(); r.fire('pointerdown', { clientX: 200, clientY: 500 }); r.fire('pointermove', { clientX: 170, clientY: 505 }); r.fire('pointermove', { clientX: 120, clientY: 540 });
  assert.strictEqual(r.st['--dy'], '0px'); assert.strictEqual(r.st['--dx'], '-80px');
});
test('toast: a swipe down dismisses; a swipe up does nothing and does not move it', () => {
  let r = rig(); r.drag([[200, 500], [200, 515], [200, 540]]); assert.strictEqual(r.log.dismiss, 1); assert(parseFloat(r.st['--dy']) > 40);
  r = rig(); r.drag([[200, 500], [200, 480], [200, 440]]); assert.strictEqual(r.log.dismiss, 0); assert.strictEqual(r.st['--dy'], undefined); assert.strictEqual(r.log.release, 1);
});
test('banner (up): a swipe up dismisses; a swipe down does nothing', () => {
  let r = rig(true); r.drag([[200, 40], [200, 28], [200, 4]]); assert.strictEqual(r.log.dismiss, 1); assert(parseFloat(r.st['--dy']) < -40);
  r = rig(true); r.drag([[200, 40], [200, 60], [200, 120]]); assert.strictEqual(r.log.dismiss, 0);
});
test('a short slow drag springs back: variables removed, auto-hide timer resumed', () => {
  const r = rig(); r.fire('pointerdown', { clientX: 200, clientY: 500, timeStamp: 0 }); r.fire('pointermove', { clientX: 180, clientY: 500, timeStamp: 300 }); r.fire('pointermove', { clientX: 160, clientY: 500, timeStamp: 600 }); r.fire('pointerup', { timeStamp: 900 }); // 40 px over 600 ms
  assert.strictEqual(r.log.dismiss, 0); assert.deepStrictEqual(Object.keys(r.st), []); assert(!r.cls.has('sw')); assert.strictEqual(r.log.release, 1);
});
test('a quick flick dismisses even when short', () => {
  const r = rig(); r.fire('pointerdown', { clientX: 200, clientY: 500, timeStamp: 1000 }); r.fire('pointermove', { clientX: 185, clientY: 500, timeStamp: 1010 });
  r.fire('pointermove', { clientX: 150, clientY: 500, timeStamp: 1030 }); r.fire('pointerup', { timeStamp: 1031 });
  assert.strictEqual(r.log.dismiss, 1);
});
test('a tap is not a drag: timer resumes, the click goes through; after a real drag the click is swallowed once', () => {
  let r = rig(); r.fire('pointerdown', { clientX: 200, clientY: 500 }); r.fire('pointermove', { clientX: 203, clientY: 501 }); r.fire('pointerup', {});
  assert.strictEqual(r.log.release, 1); assert(!r.fire('click', {}).stopped);
  r = rig(); r.drag([[200, 500], [150, 500], [60, 500]]); assert(r.fire('click', {}).stopped); assert(!r.fire('click', {}).stopped);
});
test('pressing on the action button needs a longer move (20 px) before it counts as a swipe', () => {
  const r = rig(); const tg = { closest: s => (s === '.tact' ? {} : null) };
  r.fire('pointerdown', { clientX: 200, clientY: 500, target: tg }); r.fire('pointermove', { clientX: 188, clientY: 500, target: tg });
  assert(!r.cls.has('sw')); r.fire('pointermove', { clientX: 175, clientY: 500, target: tg }); assert(r.cls.has('sw'));
});
test('abort() (a new toast arrives mid-drag) clears the drag and its variables', () => {
  const r = rig(); r.fire('pointerdown', { clientX: 200, clientY: 500 }); r.fire('pointermove', { clientX: 150, clientY: 500 });
  r.h.abort(); assert.deepStrictEqual(Object.keys(r.st), []); assert(!r.cls.has('sw')); r.fire('pointermove', { clientX: 100, clientY: 500 }); assert.deepStrictEqual(Object.keys(r.st), []);
});
test('CSS: transforms come from --dx/--dy; a faded-out action toast is not clickable; app wires toast() to abort()', () => {
  assert(/#toast\.on\{transform:translate\(calc\(-50% \+ var\(--dx,0px\)\),var\(--dy,0px\)\)\}/.test(css));
  assert(/#toast\.act:not\(\.on\)\{pointer-events:none\}/.test(css));
  assert(/function toast\(m,a,k,er\)\{const t=\$\('#toast'\);if\(toast\.abort\)toast\.abort\(\);/.test(app));
  assert(!app.includes('swipe the offline banner away'), 'old banner swipe removed');
});
let bad = 0; for (const [n, f] of T) { try { f(); console.log('ok   ' + n); } catch (e) { bad++; console.log('FAIL ' + n + '\n     ' + e.message); } }
console.log(bad ? bad + ' failed' : 'all ' + T.length + ' passed'); process.exit(bad ? 1 : 0);
