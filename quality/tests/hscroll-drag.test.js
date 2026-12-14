/* Wallzz app v1.9.180 - horizontal lists: edge-to-edge CSS and mouse drag. Run:  node quality/tests/hscroll-drag.test.js
   The drag code is taken from app.js and run against a tiny fake document (pointer events only; no browser needed). */
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const read = f => fs.readFileSync(path.join(__dirname, '..', '..', f), 'utf8');
const app = read('app.js'), css = read('styles.css');
const a = app.indexOf('/* v1.9.180: a mouse can drag'); assert(a > 0, 'drag block not found');
const code = app.slice(a);
const T = []; const test = (n, f) => T.push([n, f]);
function rig() {
  const L = {}; const el = { scrollLeft: 300, scrollWidth: 1000, clientWidth: 400, cls: new Set(), captured: null,
    classList: { add: c => el.cls.add(c), remove: c => el.cls.delete(c) }, setPointerCapture: id => { el.captured = id }, releasePointerCapture: () => { el.captured = null } };
  const child = { closest: s => (s.includes('hrow') ? el : null) }, outside = { closest: () => null };
  const doc = { addEventListener: (t, f) => { (L[t] = L[t] || []).push(f) } };
  vm.runInNewContext(code, { document: doc });
  const fire = (t, o) => { const e = { pointerType: 'mouse', button: 0, pointerId: 1, stopped: false, prevented: false, stopPropagation() { this.stopped = true }, preventDefault() { this.prevented = true }, ...o }; (L[t] || []).forEach(f => f(e)); return e };
  return { el, child, outside, fire };
}
test('dragging with the mouse moves the list the same way as the pointer (works in RTL too: scrollLeft = start - dx)', () => {
  const r = rig(); r.fire('pointerdown', { target: r.child, clientX: 200 });
  r.fire('pointermove', { clientX: 150 }); assert.strictEqual(r.el.scrollLeft, 350);
  r.fire('pointermove', { clientX: 260 }); assert.strictEqual(r.el.scrollLeft, 240);
  assert(r.el.cls.has('dragging') && r.el.captured === 1);
  r.fire('pointerup', {}); assert(!r.el.cls.has('dragging') && r.el.captured === null);
});
test('a small movement (< 5 px) is a click, not a drag', () => {
  const r = rig(); r.fire('pointerdown', { target: r.child, clientX: 200 }); r.fire('pointermove', { clientX: 203 });
  assert.strictEqual(r.el.scrollLeft, 300); assert(!r.el.cls.has('dragging')); r.fire('pointerup', {});
  assert(!r.fire('click', {}).stopped);
});
test('the click that ends a drag is swallowed, the next click is not', () => {
  const r = rig(); r.fire('pointerdown', { target: r.child, clientX: 200 }); r.fire('pointermove', { clientX: 120 }); r.fire('pointerup', {});
  assert(r.fire('click', {}).stopped); assert(!r.fire('click', {}).stopped);
});
test('touch and pen are left to the browser; lists that do not overflow and other elements are ignored', () => {
  let r = rig(); r.fire('pointerdown', { target: r.child, clientX: 200, pointerType: 'touch' }); r.fire('pointermove', { clientX: 100 }); assert.strictEqual(r.el.scrollLeft, 300);
  r = rig(); r.el.scrollWidth = 400; r.fire('pointerdown', { target: r.child, clientX: 200 }); r.fire('pointermove', { clientX: 100 }); assert.strictEqual(r.el.scrollLeft, 300);
  r = rig(); r.fire('pointerdown', { target: r.outside, clientX: 200 }); r.fire('pointermove', { clientX: 100 }); assert.strictEqual(r.el.scrollLeft, 300);
});
test('CSS: lists bleed to the screen edge and keep the page margin as inner padding (logical properties, RTL safe)', () => {
  assert(/main\{--gx:14px\}/.test(css));
  assert(/\.hrow,\.chips,\.rchips,\.crow\{margin-inline:calc\(var\(--gx,0px\)\*-1\);padding-inline:var\(--gx,0px\);scroll-padding-inline:var\(--gx,0px\)/.test(css));
  assert(/\.fbar,\.sheet\{--gx:0px\}/.test(css), 'row next to a button and sheets must not bleed');
});
let bad = 0; for (const [n, f] of T) { try { f(); console.log('ok   ' + n); } catch (e) { bad++; console.log('FAIL ' + n + '\n     ' + e.message); } }
console.log(bad ? bad + ' failed' : 'all ' + T.length + ' passed'); process.exit(bad ? 1 : 0);
