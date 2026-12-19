// services/color.js: the colour rules shared by the admin (measure) and the app (filter and collections).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const C = require('../services/color.js');

test('bucket: clear examples land in the expected bucket', () => {
  const cases = { '#000000': 'black', '#101010': 'black', '#ffffff': 'white', '#f0f0f0': 'white',
    '#808080': 'mono', '#7a7f88': 'gray', '#ff0000': 'red', '#e5484d': 'red', '#ff8000': 'orange',
    '#ff9900': 'orange', '#c08000': 'brown', '#8b5e3c': 'brown', '#ffff00': 'yellow', '#00ff00': 'green', '#12a594': 'teal',
    '#0000ff': 'blue', '#8000ff': 'purple', '#ff69b4': 'pink', '#d6409f': 'pink' };
  for (const [hex, want] of Object.entries(cases)) assert.equal(C.bucket(hex), want, hex);
});

test('bucket: accepts with or without #, upper or lower case; invalid input gives empty string', () => {
  assert.equal(C.bucket('FF0000'), 'red');
  assert.equal(C.bucket('#FF0000'), 'red');
  assert.equal(C.bucket('#fff'), '');
  assert.equal(C.bucket(''), '');
  assert.equal(C.bucket(null), '');
  assert.equal(C.bucket('url(x)'), '');
});

test('labels and swatches exist for every bucket', () => {
  for (const b of C.BUCKETS) {
    assert.match(b.hex, /^#[0-9a-f]{6}$/);
    assert.ok(b.fa && b.en);
    assert.equal(C.label(b.k), b);
  }
  assert.equal(C.label('nope'), null);
});

test('dominant: the most frequent colour wins, averaged over its bin', () => {
  const w = 20, h = 20, d = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    const big = i < w * h * 0.7;
    d[i * 4] = big ? 200 : 20; d[i * 4 + 1] = big ? 40 : 200; d[i * 4 + 2] = big ? 40 : 20; d[i * 4 + 3] = 255;
  }
  assert.equal(C.dominant(d, w, h), '#c82828');
});

test('dominant: transparent pixels are ignored; all-transparent or bad sizes give empty string', () => {
  const w = 4, h = 4, d = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < w * h; i++) { d[i * 4] = 255; d[i * 4 + 3] = i < 8 ? 0 : 255; }
  assert.equal(C.dominant(d, w, h), '#ff0000');
  assert.equal(C.dominant(new Uint8ClampedArray(w * h * 4), w, h), '');
  assert.equal(C.dominant(d.subarray(0, 10), w, h), '');
  assert.equal(C.dominant(null, w, h), '');
});

test('dominant: large images are sampled (about 4096 pixels), result is still right', () => {
  const w = 1080, h = 1920, d = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < w * h; i++) { d[i * 4 + 2] = 255; d[i * 4 + 3] = 255; }
  assert.equal(C.dominant(d, w, h), '#0000ff');
});

// v1.9.178: names + emoji of a group (the admin can change them)
import { createRequire as _cr } from 'node:module';
const _C = _cr(import.meta.url)('../services/color.js');
test('emoji: one per colour bucket, tones share their bucket emoji, moods have their own', () => {
  assert.equal(_C.emoji('red'), '🔴'); assert.equal(_C.emoji('blue-dark'), '🔵');
  assert.equal(_C.emoji('mood:neutral'), '☁️'); assert.equal(_C.emoji('mood:warm'), ''); assert.equal(_C.emoji('mood:cool'), ''); assert.equal(_C.emoji('pink'), '🩷'); assert.equal(_C.emoji('nope'), ''); assert.equal(_C.emoji(''), '');
  for (const b of _C.BUCKETS) assert.ok(_C.emoji(b.k), b.k);
});
test('names: the admin override (n, e, m) goes on top of the defaults; empty overrides are ignored', () => {
  assert.deepEqual(_C.names('blue-dark'), { fa: 'آبی تیره', en: 'Blue Dark', emoji: '🔵' });
  assert.deepEqual(_C.names('red', { n: 'قرمزها', e: 'Reds', m: '🍎' }), { fa: 'قرمزها', en: 'Reds', emoji: '🍎' });
  assert.deepEqual(_C.names('red', { n: '  ', e: 5, m: '' }), { fa: 'قرمز', en: 'Red', emoji: '🔴' });
  assert.equal(_C.names('xx'), null);
});

// v1.9.189: a colour that is present but not the most frequent one, and black-and-white pictures
const _mk = (n, f) => { const d = new Uint8ClampedArray(n * n * 4); for (let i = 0; i < n * n; i++) { const c = f(i); d[i * 4] = c[0]; d[i * 4 + 1] = c[1]; d[i * 4 + 2] = c[2]; d[i * 4 + 3] = 255 } return d };
test('dominant: a colour that covers 30 % of a dark picture still wins over the black', () => {
  const h = C.dominant(_mk(40, (i) => (i % 100 < 30 ? [240, 120, 20] : [8, 8, 10])), 40, 40);
  assert.equal(C.bucket(h), 'orange');
});
test('dominant: 15 % of colour is no longer enough (v1.9.192), the picture stays black', () => {
  const h = C.dominant(_mk(40, (i) => (i % 100 < 15 ? [240, 120, 20] : [8, 8, 10])), 40, 40);
  assert.equal(C.bucket(h), 'black');
});
test('dominant: 5 % of colour is not enough, the picture stays black', () => {
  const h = C.dominant(_mk(40, (i) => (i % 100 < 5 ? [240, 20, 20] : [8, 8, 10])), 40, 40);
  assert.equal(C.bucket(h), 'black');
});
test('dominant: a picture without colour returns its mean grey (r=g=b) and is black & white', () => {
  const h = C.dominant(_mk(40, (i) => { const v = 40 + ((i * 37) % 180); return [v, v, v] }), 40, 40);
  assert.match(h, /^#([0-9a-f]{2})\1\1$/);
  assert.equal(C.bucket(h), 'mono');
});
test('dominant: light and dark orange are both orange or brown, never split by tone', () => {
  const h = C.dominant(_mk(40, (i) => (i % 2 ? [255, 180, 100] : [170, 70, 10])), 40, 40);
  assert.equal(C.bucket(h), 'orange');
});

// v1.9.191: black & white = a real grayscale picture, nothing else
const _gray = (i) => { const v = 30 + ((i * 37) % 200); return [v, v, v] };
test('mono: a real grayscale picture is black & white, also a dark one', () => {
  assert.equal(C.bucket(C.dominant(_mk(40, _gray), 40, 40)), 'mono');
  const dark = C.dominant(_mk(40, (i) => { const v = 10 + ((i * 37) % 70); return [v, v, v] }), 40, 40);
  assert.equal(C.bucket(dark), 'mono');
});
test('mono: a grayscale picture with a visible coloured part is not black & white', () => {
  const h = C.dominant(_mk(40, (i) => (i % 100 < 4 ? [220, 40, 40] : _gray(i))), 40, 40);
  assert.notEqual(C.bucket(h), 'mono');
});
test('mono: a toned (sepia-like) picture is not black & white', () => {
  const h = C.dominant(_mk(40, (i) => { const v = 40 + ((i * 37) % 180); return [v + 22, v + 10, v] }), 40, 40);
  assert.notEqual(C.bucket(h), 'mono');
});
test('mono: a flat grey / black / white wallpaper is not a black & white picture', () => {
  for (const v of [0, 128, 255]) {
    const h = C.dominant(_mk(40, () => [v, v, v]), 40, 40);
    assert.notEqual(C.bucket(h), 'mono');
  }
});
test('mono: only dominant() can mark a grayscale picture (a plain mid-grey bin never comes out as exact grey)', () => {
  const h = C.dominant(_mk(40, (i) => (i % 2 ? [128, 128, 128] : [200, 60, 60])), 40, 40);
  const n = parseInt(h.slice(1), 16);
  assert.ok(!(((n >> 16) & 255) === ((n >> 8) & 255) && ((n >> 8) & 255) === (n & 255)) || C.bucket(h) !== 'mono');
});

// v1.9.193: manual order of collections and of the wallpapers inside
test('arrange: placed keys first in the saved order, the rest keep their own order', () => {
  assert.deepEqual(C.arrange(['a', 'b', 'c', 'd'], ['c', 'a']), ['c', 'a', 'b', 'd']);
  assert.deepEqual(C.arrange(['a', 'b'], undefined), ['a', 'b']);
  assert.deepEqual(C.arrange(['a', 'b'], ['x', 'y']), ['a', 'b']);
  assert.deepEqual(C.arrange([{ key: 'r' }, { key: 'c:1' }, { key: 'b' }], ['b', 'c:1'], (x) => x.key).map((x) => x.key), ['b', 'c:1', 'r']);
});
test('moveTo: the dragged key takes the place of the target key, unknown keys change nothing', () => {
  assert.deepEqual(C.moveTo(['a', 'b', 'c'], 'c', 'a'), ['c', 'a', 'b']);
  assert.deepEqual(C.moveTo(['a', 'b', 'c'], 'a', 'c'), ['b', 'c', 'a']);
  assert.deepEqual(C.moveTo(['a', 'b', 'c'], 'a', 'a'), ['a', 'b', 'c']);
  assert.deepEqual(C.moveTo(['a', 'b', 'c'], 'x', 'a'), ['a', 'b', 'c']);
  const src = ['a', 'b']; C.moveTo(src, 'b', 'a'); assert.deepEqual(src, ['a', 'b']);
});
