// services/color.js: the colour rules shared by the admin (measure) and the app (filter and collections).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const C = require('../services/color.js');

test('bucket: clear examples land in the expected bucket', () => {
  const cases = { '#000000': 'black', '#101010': 'black', '#ffffff': 'white', '#f0f0f0': 'white',
    '#808080': 'gray', '#7a7f88': 'gray', '#ff0000': 'red', '#e5484d': 'red', '#ff8000': 'orange',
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
