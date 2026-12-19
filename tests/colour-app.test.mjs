// app.js colour filter: the helper block is read from app.js itself and run with stub globals,
// so the test follows the real code (not a copy of it).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join, dirname } from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const app = readFileSync(join(root, 'app.js'), 'utf8');
const start = app.indexOf('const CLR=()');
const secStart = app.indexOf('function colourSection');
const end = app.indexOf('\nconst fmt=x=>', secStart);  // the block ends right before fmt (colourSection spans several lines)
assert.ok(start > 0 && secStart > start && end > secStart, 'colour block found in app.js');
const block = app.slice(start, end + 1);

const WZColor = createRequire(import.meta.url)('../services/color.js');

function load(walls, ui = { color: '' }) {
  const ctx = {
    window: { WZColor }, walls, ui, tl: (s) => s, fa: (n) => String(n),
    esc: (s) => String(s), ic: (n) => '[' + n + ']', console, S: { favs: [] }, art: (w) => 'img:' + w.id,
    byId: (id) => walls.find((w) => w.id === id),
  };
  vm.createContext(ctx);
  vm.runInContext(block, ctx);
  return ctx;
}

const walls = [
  { id: 'a', dom: '#e5484d' }, { id: 'b', dom: '#ff0000' }, { id: 'c', dom: '#101010' },
  { id: 'd', dom: '' }, { id: 'e' },
];

test('colourOf: bucket from the stored hex; empty when there is no colour', () => {
  const c = load(walls);
  assert.equal(vm.runInContext('colourOf(walls[0])', c), 'red');
  assert.equal(vm.runInContext('colourOf(walls[2])', c), 'black');
  assert.equal(vm.runInContext('colourOf(walls[3])', c), '');
  assert.equal(vm.runInContext('colourOf(walls[4])', c), '');
});

test('colourCounts: counts only walls that have a colour', () => {
  const c = load(walls);
  const n = vm.runInContext('colourCounts(walls)', c);
  assert.equal(n.red, 2);
  assert.equal(n.black, 1);
  assert.equal(Object.keys(n).length, 2);
});

test('colourSection: smart groups only, each with at least SMART_MIN wallpapers', () => {
  const many = [];
  for (let i = 0; i < 7; i++) many.push({ id: 'r' + i, dom: '#e5484d', likes: { all: i } });
  many.push({ id: 'few', dom: '#00ff00' });
  const c = load(many);
  const html = vm.runInContext('colourSection()', c);
  assert.match(html, /data-ccol="red"/);
  assert.doesNotMatch(html, /data-ccol="green"/);
  // v1.9.189: the count is an icon + number, the words stay only in aria-label
  assert.match(html, /<span>\[image\]7<\/span>/);
  assert.match(html, /aria-label="7 والپیپر"/);
  assert.doesNotMatch(html, /<small[^>]*>7 والپیپر/);
  assert.match(html, /img:r6/);
});

test('colourSection: empty when no group is big enough', () => {
  const c = load(walls);
  assert.equal(vm.runInContext('colourSection()', c), '');
});

test('colIds: a colour collection with a family or mood key follows that group', () => {
  const many = [];
  for (let i = 0; i < 6; i++) many.push({ id: 'd' + i, dom: '#1c2a9a' });
  many.push({ id: 'x', dom: '#e5484d' });
  for (let i = 0; i < 6; i++) many.push({ id: 'g' + i, dom: '#8a8f98' });
  const c = load(many);
  const dark = JSON.parse(JSON.stringify(vm.runInContext("colIds({ colour: 'blue-dark', ids: [] })", c)));
  assert.equal(dark.length, 6);
  const neutral = JSON.parse(JSON.stringify(vm.runInContext("colIds({ colour: 'mood:neutral', ids: [] })", c)));
  assert.equal(neutral.length, 6);
  assert.equal(JSON.parse(JSON.stringify(vm.runInContext("colIds({ colour: 'mood:cool', ids: [] })", c))).length, 0, 'the cool group no longer exists');
  assert.deepEqual(JSON.parse(JSON.stringify(vm.runInContext("colIds({ colour: 'red', ids: [] })", c))), ['x']);
});

test('without the colour script (WZColor missing) nothing breaks and the lists are empty', () => {
  const c = load(walls);
  vm.runInContext('window.WZColor = null', c);
  assert.equal(vm.runInContext('colourSection()', c), '');
  assert.equal(vm.runInContext('colourOf(walls[0])', c), '');
});

test('colIds: a colour collection follows its colour; a normal collection keeps its ids', () => {
  const c = load(walls);
  assert.deepEqual(JSON.parse(JSON.stringify(vm.runInContext("colIds({ colour: 'red', ids: [] })", c))), ['a', 'b']);
  assert.deepEqual(JSON.parse(JSON.stringify(vm.runInContext("colIds({ name: 'x', ids: ['zz', 'a'] })", c))), ['zz', 'a']);
  assert.deepEqual(JSON.parse(JSON.stringify(vm.runInContext("colIds({ colour: 'blue', ids: [] })", c))), []);
});

test('the admin switch off hides every colour and dynamic list at once', () => {
  const c = load(walls);
  vm.runInContext('COLOUR_ON = false', c);
  assert.equal(vm.runInContext("colourOf(walls[0])", c), '');
  assert.equal(vm.runInContext("colourSection()", c), '');
  assert.deepEqual(JSON.parse(JSON.stringify(vm.runInContext("colIds({ colour: 'red', ids: [] })", c))), []);
  vm.runInContext('COLOUR_ON = true', c);
  assert.equal(vm.runInContext("colourOf(walls[0])", c), 'red');
});

test('colourSection: uses the name and emoji the admin set; defaults get the colour emoji (v1.9.178)', () => {
  const ws = Array.from({ length: 6 }, (_, i) => ({ id: 'r' + i, dom: '#e5484d' }));
  const c = load(ws);
  let html = vm.runInContext('colourSection()', c);
  assert.match(html, /<b>🔴 قرمز<\/b>/);
  vm.runInContext("COLOV=colov({names:{red:{n:'قرمزهای من',e:'My reds',m:'🍎'}}})", c);
  html = vm.runInContext('colourSection()', c);
  assert.match(html, /<b>🍎 قرمزهای من<\/b>/);
  assert.equal(vm.runInContext("colov({names:{red:{n:'  ',m:5}}}).names.red", c), undefined);
});

// v1.9.189: the global click selector must include colour-collection cards, or a tap on them does nothing
test('click selector SEL includes [data-ccol]', () => {
  const m = app.match(/const SEL='([^']+)'/);
  assert.ok(m && m[1].split(',').includes('[data-ccol]'));
});

// v1.9.193: order, cover and wallpaper order set in the admin
function manyOf(dom, n, pre) { return Array.from({ length: n }, (_, i) => ({ id: pre + i, dom, likes: { all: i } })); }
test('colov keeps order / covers / sort and drops junk (v1.9.193)', () => {
  const c = load([]);
  const o = JSON.parse(JSON.stringify(vm.runInContext("colov({order:['c:1','red',5],covers:{red:'r2',bad:7,'c:1':''},sort:{red:['r3','r1',9]}})", c)));
  assert.deepEqual(o.order, ['c:1', 'red']);
  assert.deepEqual(o.covers, { red: 'r2' });
  assert.deepEqual(o.sort, { red: ['r3', 'r1'] });
  const e = JSON.parse(JSON.stringify(vm.runInContext('colov(null)', c)));
  assert.deepEqual([e.order, e.covers, e.sort], [[], {}, {}]);
});
test('smartGroupsNow: the admin order and cover win over the defaults (v1.9.193)', () => {
  const ws = manyOf('#e5484d', 7, 'r').concat(manyOf('#00c000', 8, 'g'));
  const c = load(ws);
  let l = vm.runInContext('smartGroupsNow()', c);
  assert.equal(l[0].key, 'green');                          // default: more wallpapers first
  assert.equal(l.find((x) => x.key === 'red').cover.id, 'r6'); // default cover: the most liked
  vm.runInContext("COLOV=colov({order:['red'],covers:{red:'r2'}})", c);
  l = vm.runInContext('smartGroupsNow()', c);
  assert.equal(l[0].key, 'red');
  assert.equal(l.find((x) => x.key === 'red').cover.id, 'r2');
  vm.runInContext("COLOV=colov({covers:{red:'g1'}})", c);   // a cover that is not in the group is ignored
  assert.equal(vm.runInContext('smartGroupsNow()', c).find((x) => x.key === 'red').cover.id, 'r6');
});
test('colSorted / colCoverBy: manual order first, new wallpapers after; cover must be in the list (v1.9.193)', () => {
  const ws = manyOf('#e5484d', 5, 'r');
  const c = load(ws);
  vm.runInContext("COLOV=colov({sort:{red:['r3','r0']},covers:{red:'r4','c:9':'nope'}})", c);
  const ids = (x) => JSON.parse(JSON.stringify(x)).map((w) => w.id);
  assert.deepEqual(ids(vm.runInContext("colSorted('red', walls.slice())", c)), ['r3', 'r0', 'r1', 'r2', 'r4']);
  assert.deepEqual(ids(vm.runInContext("colSorted('blue', walls.slice())", c)), ['r0', 'r1', 'r2', 'r3', 'r4']);
  assert.equal(vm.runInContext("colCoverBy('red', walls).id", c), 'r4');
  assert.equal(vm.runInContext("colCoverBy('c:9', walls).id", c), 'r0');
});
