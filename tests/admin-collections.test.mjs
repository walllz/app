// admin.html: order, cover and wallpaper order of collections (v2.48.0). The functions are read from admin.html itself and run with stubs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join, dirname } from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const html = readFileSync(join(root, 'admin.html'), 'utf8');
const a = html.indexOf('const CKEY=c=>');
const b = html.indexOf('async function openColCover');
assert.ok(a > 0 && b > a, 'collection order block found in admin.html');
const block = html.slice(a, b);
const WZColor = createRequire(import.meta.url)('../services/color.js');

function load(walls, collections, colour = {}) {
  const ctx = {
    window: { WZColor }, esc: (s) => String(s), console,
    C: { walls, collections, colour: Object.assign({ on: true, off: [], add: {}, rm: {}, names: {}, order: [], covers: {}, sort: {} }, colour) },
    saved: 0, drawn: 0, save: async () => { ctx.saved++; }, draw: () => { ctx.drawn++; },
  };
  vm.createContext(ctx);
  vm.runInContext('function cgBase(){return window.WZColor.smartGroups(C.walls.map(w=>({id:w.id,dom:w.dom||""})),window.WZColor.SMART_MIN)}' +
    'function cgIds(g){const o=C.colour,rm=new Set(o.rm[g.key]||[]),have=new Set(C.walls.map(w=>w.id)),s=new Set(g.ids.filter(id=>!rm.has(id)));(o.add[g.key]||[]).forEach(id=>{if(have.has(id))s.add(id)});return s}' +
    'function cgNm(k){return window.WZColor.names(k,(C.colour.names||{})[k])}', ctx);
  vm.runInContext("let CGPK='',CGPKD=false;", ctx);
  vm.runInContext(block, ctx);
  return ctx;
}
const many = (dom, n, pre) => Array.from({ length: n }, (_, i) => ({ id: pre + i, dom, pop: i }));
const walls = many('#e5484d', 7, 'r').concat(many('#00c000', 7, 'g'));
const cols = () => [{ id: 'c1', name: 'One', walls: ['r0', 'g0', 'r1'] }, { id: 'c2', name: 'Two', walls: ['g1'] }];
const keys = (c) => JSON.parse(JSON.stringify(vm.runInContext('cgItems().map(x=>x.key)', c)));

test('cgItems: curated first, then the automatic ones, until an order is set', () => {
  const c = load(walls, cols());
  assert.deepEqual(keys(c).slice(0, 4), ['c:c1', 'c:c2', 'red', 'green']);
});
test('cgMoveKey: drag one collection onto another, curated and automatic mixed; the curated list follows', async () => {
  const c = load(walls, cols());
  await vm.runInContext("cgMoveKey('green','c:c1')", c);
  assert.deepEqual(JSON.parse(JSON.stringify(c.C.colour.order)).slice(0, 4), ['green', 'c:c1', 'c:c2', 'red']);
  assert.deepEqual(keys(c).slice(0, 4), ['green', 'c:c1', 'c:c2', 'red']);
  await vm.runInContext("cgMoveKey('c:c2','green')", c);
  assert.deepEqual(c.C.collections.map((x) => x.id), ['c2', 'c1']);
  assert.ok(c.saved >= 2 && c.drawn >= 2);
});
test('cgMemMove: reorder the wallpapers of a curated collection and of an automatic one', async () => {
  const c = load(walls, cols());
  await vm.runInContext("cgMemMove('#c0','r1','r0')", c);
  assert.deepEqual(c.C.collections[0].walls, ['r1', 'r0', 'g0']);
  await vm.runInContext("cgMemMove('red','r6','r0')", c);
  const o = JSON.parse(JSON.stringify(vm.runInContext("cgKeyIds('red')", c)));
  assert.equal(o[0], 'r6');
  assert.equal(o.length, 7);
  assert.deepEqual(JSON.parse(JSON.stringify(c.C.colour.sort.red)).slice(0, 2), ['r6', 'r0']);
});
test('cgCoverShow: the chosen cover if it is still inside, else the app default', () => {
  const c = load(walls, cols(), { covers: { 'c:c1': 'g0', red: 'g3' } });
  const show = (k) => JSON.parse(JSON.stringify(vm.runInContext(`cgCoverShow('${k}')`, c)));
  assert.deepEqual(show('c:c1'), { id: 'g0', explicit: true });
  assert.deepEqual(show('c:c2'), { id: 'g1', explicit: false });      // curated default: the first wallpaper
  assert.deepEqual(show('red'), { id: 'r6', explicit: false });       // g3 is not red; default: the most liked
});

// the Collections page really renders handles, cover buttons, move buttons and draggable wallpaper tiles
test('Collections page: every card has a drag handle, a cover button, ▲▼ and (in the Edit wallpapers window) draggable tiles', async () => {
  const s0 = html.indexOf("let CG_OPEN='',CGPK='';");
  const s1 = html.indexOf('/* ---------- navigation ----------');
  const m0 = html.indexOf('async collections(){');
  const m1 = html.indexOf('async notifications()', m0);
  assert.ok(s0 > 0 && s1 > s0 && m0 > 0 && m1 > m0);
  const ctx = {
    window: { WZColor }, console, esc: (s) => String(s), url: async () => '', toast() {}, missing: () => [], colourOf: async () => '',
    authName: () => 'Author', coverOk: () => true, scoreBadge: () => '', PRIM: { img: 'cover' }, save: async () => {}, draw() {}, TR: undefined,
    C: { walls, collections: cols(), authors: [{ id: 'x', name: 'X' }], colour: { on: true, off: [], add: {}, rm: {}, names: {}, order: ['green'], covers: { 'c:c1': 'r1' }, sort: {} } },
  };
  vm.createContext(ctx);
  vm.runInContext(html.slice(s0, s1), ctx);
  vm.runInContext('const VIEWX={' + html.slice(m0, m1).replace(/,\s*$/, '') + '}', ctx);
  const out = await vm.runInContext('VIEWX.collections()', ctx);
  const n = 4; // two curated + red + green (the warm / cool mood groups were removed)
  assert.equal((out.match(/data-colrow=/g) || []).length, n);
  assert.equal((out.match(/data-colh=/g) || []).length, n);
  assert.equal((out.match(/data-ccvpick=/g) || []).length, n);
  assert.equal((out.match(/data-colmv=/g) || []).length, n * 2);
  assert.ok(out.indexOf('data-colrow="green"') < out.indexOf('data-colrow="c:c1"'), 'the saved order is used');
  // the cards no longer have an inline edit mode: Edit wallpapers opens ONE window (selected only by default)
  assert.equal((out.match(/data-cgopen=/g) || []).length, n);
  assert.equal((out.match(/data-cgrefresh=/g) || []).length, 0, 'Measure again is inside the window');
  assert.equal((out.match(/data-cgreset=/g) || []).length, 0, 'Reset is inside the window');
  assert.ok(!/data-act="cgremeasure"/.test(out), 'the Measure all colours again button is gone');
  vm.runInContext("CGPK='#c0'", ctx);
  const ed = await vm.runInContext('VIEWX.collections()', ctx);
  assert.match(ed, /id="cgpv"/);
  assert.match(ed, /class="pick big pk only"/, 'selected only is the default filter');
  assert.equal((ed.match(/data-memw="#c0\|/g) || []).length, 3);
  assert.match(ed, /class="cvm">★/);
  assert.match(ed, /data-pkdone="1"/);
  assert.doesNotMatch(ed, /data-cgrefresh=|data-cgreset=/, 'a curated collection has no Measure again / Reset');
  vm.runInContext("CGPKF='all'", ctx);
  const all = await vm.runInContext('VIEWX.collections()', ctx);
  assert.doesNotMatch(all, /class="pick big pk only"/);
  assert.ok((all.match(/data-mw="#c0\|/g) || []).length > 3, 'All lists the unchosen wallpapers too');
  vm.runInContext("CGPK='red'", ctx);
  const sm = await vm.runInContext('VIEWX.collections()', ctx);
  assert.match(sm, /data-cgrefresh="red"/, 'a colour collection has Measure again in the window');
});
