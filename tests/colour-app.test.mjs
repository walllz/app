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
    esc: (s) => String(s), console, S: { favs: [] }, art: (w) => 'img:' + w.id,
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

test('colourBar: one chip per colour present, plus "all"; marks the active colour', () => {
  const c = load(walls, { color: 'red' });
  const html = vm.runInContext("colourBar('all')", c);
  assert.match(html, /data-color=""/);
  assert.match(html, /data-color="red"[^>]*class="chip on"|class="chip on"[^>]*data-color="red"/);
  assert.match(html, /data-color="black"/);
  assert.doesNotMatch(html, /data-color="blue"/);
  assert.match(html, /<small>2<\/small>/);
});

test('colourBar: respects the wallpaper type tab (no colours in that type = no bar)', () => {
  const typed = walls.map((w) => ({ ...w, type: 'img' }));
  const c = load(typed);
  assert.equal(vm.runInContext("colourBar('video')", c), '');
  assert.notEqual(vm.runInContext("colourBar('img')", c), '');
});

test('colourSection: smart groups only, each with at least SMART_MIN wallpapers', () => {
  const many = [];
  for (let i = 0; i < 7; i++) many.push({ id: 'r' + i, dom: '#e5484d', likes: { all: i } });
  many.push({ id: 'few', dom: '#00ff00' });
  const c = load(many);
  const html = vm.runInContext('colourSection()', c);
  assert.match(html, /data-ccol="red"/);
  assert.doesNotMatch(html, /data-ccol="green"/);
  assert.match(html, /<small>7 والپیپر<\/small>/);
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
  const c = load(many);
  const dark = JSON.parse(JSON.stringify(vm.runInContext("colIds({ colour: 'blue-dark', ids: [] })", c)));
  assert.equal(dark.length, 6);
  const cool = JSON.parse(JSON.stringify(vm.runInContext("colIds({ colour: 'mood:cool', ids: [] })", c)));
  assert.equal(cool.length, 6);
  assert.deepEqual(JSON.parse(JSON.stringify(vm.runInContext("colIds({ colour: 'red', ids: [] })", c))), ['x']);
});

test('without the colour script (WZColor missing) nothing breaks and the bars are empty', () => {
  const c = load(walls);
  vm.runInContext('window.WZColor = null', c);
  assert.equal(vm.runInContext('colourBar("all")', c), '');
  assert.equal(vm.runInContext('colourSection()', c), '');
  assert.equal(vm.runInContext('colourOf(walls[0])', c), '');
});

test('colIds: a colour collection follows its colour; a normal collection keeps its ids', () => {
  const c = load(walls);
  assert.deepEqual(JSON.parse(JSON.stringify(vm.runInContext("colIds({ colour: 'red', ids: [] })", c))), ['a', 'b']);
  assert.deepEqual(JSON.parse(JSON.stringify(vm.runInContext("colIds({ name: 'x', ids: ['zz', 'a'] })", c))), ['zz', 'a']);
  assert.deepEqual(JSON.parse(JSON.stringify(vm.runInContext("colIds({ colour: 'blue', ids: [] })", c))), []);
});

test('the admin switch off hides every colour, bar and dynamic list at once', () => {
  const c = load(walls);
  vm.runInContext('COLOUR_ON = false', c);
  assert.equal(vm.runInContext("colourOf(walls[0])", c), '');
  assert.equal(vm.runInContext("colourBar('all')", c), '');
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
