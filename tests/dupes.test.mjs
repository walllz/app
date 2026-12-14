// services/dupes.js: duplicate-file rules (admin 2.44.0): size, name, pixel size, hash and look-alike picture.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const D = createRequire(import.meta.url)('../services/dupes.js');

const base = { sha: 'aaa', size: 200000, osize: 900000, name: 'Sunset.JPG', w: 1080, h: 1920, ph: 'a5c3e1f0a5c3e1f0' };

test('hamming: bit distance of two 16-digit hashes; null for a bad hash', () => {
  assert.equal(D.hamming('a5c3e1f0a5c3e1f0', 'a5c3e1f0a5c3e1f0'), 0);
  assert.equal(D.hamming('0000000000000000', 'ffffffffffffffff'), 64);
  assert.equal(D.hamming('a5c3e1f0a5c3e1f0', 'a5c3e1f0a5c3e1f1'), 1);
  assert.equal(D.hamming('', 'a5c3e1f0a5c3e1f0'), null);
  assert.equal(D.hamming('xyz', 'a5c3e1f0a5c3e1f0'), null);
});

test('same hash is "same", whatever the name and size', () => {
  const c = D.compare(base, { ...base, name: 'other.png', osize: 5, size: 5 });
  assert.equal(c.kind, 'same'); assert.equal(c.rank, 4); assert.ok(c.sig.sha);
});

test('same original size + same name is "same" even without a hash (older records)', () => {
  const c = D.compare({ ...base, sha: '' }, { ...base, sha: '', name: 'sunset.jpg' });
  assert.equal(c.kind, 'same');
});

test('file names are compared case-insensitively, extension included', () => {
  const a = { name: 'IMG_1.jpg' }, b = { name: 'img_1.JPG' }, c = { name: 'img_1.png' };
  assert.equal(D.compare(a, b).kind, 'name');
  assert.equal(D.compare(a, c).kind, '');
});

test('a resized / re-saved copy is "similar" (hash distance within PH_MAX, same shape)', () => {
  const c = D.compare(base, { ...base, sha: 'bbb', osize: 70000, size: 70000, name: 'x.jpg', w: 540, h: 960, ph: 'a5c3e1f0a5c3e1f7' });
  assert.equal(c.kind, 'similar'); assert.equal(c.rank, 3); assert.equal(c.sig.ph, 3);
  assert.deepEqual(D.reasons(c.sig), ['شباهت تصویر 95٪']);
});

test('a look-alike hash is ignored when the shape is very different (crop to another aspect)', () => {
  const c = D.compare(base, { ...base, sha: 'bbb', osize: 1, size: 1, name: 'x.jpg', w: 1920, h: 1080 });
  assert.equal(c.sig.ph, null); assert.notEqual(c.kind, 'similar');
});

test('hash distance above PH_MAX is not similar', () => {
  const c = D.compare(base, { ...base, sha: 'bbb', osize: 1, size: 1, name: 'x.jpg', ph: '5a3c1e0f5a3c1e0f' });
  assert.equal(c.sig.ph, null);
});

test('flat or smooth pictures (hash of all 0 or all 1 bits) never count as look-alikes of each other', () => {
  assert.equal(D.informative('0000000000000000'), false);
  assert.equal(D.informative('ffffffffffffffff'), false);
  assert.equal(D.informative('a5c3e1f0a5c3e1f0'), true);
  const flat = { sha: '1', size: 50000, osize: 50000, name: 'a.jpg', w: 1080, h: 1920, ph: '0000000000000000' };
  const c = D.compare(flat, { ...flat, sha: '2', osize: 60000, size: 60000, name: 'b.jpg' });
  assert.equal(c.kind, '');
});

test('same size + same pixel size is "size"; the same size with other pixels is not', () => {
  const x = { osize: 800000, size: 100, w: 1080, h: 1920, name: 'a.jpg' }, y = { osize: 800000, size: 200, w: 1080, h: 1920, name: 'b.jpg' };
  assert.equal(D.compare(x, y).kind, 'size');
  assert.equal(D.compare(x, { ...y, w: 720, h: 1280 }).kind, '');
});

test('tiny files are never matched by size alone', () => {
  const x = { osize: 2000, size: 2000, w: 10, h: 10, name: 'a.jpg' };
  assert.equal(D.compare(x, { ...x, name: 'b.jpg' }).kind, '');
});

test('reasons lists everything that matches', () => {
  const s = D.signals({ ...base }, { ...base, sha: 'zzz', name: 'sunset.jpg', ph: '0' });
  assert.deepEqual(D.reasons(s), ['نام فایل یکی است', 'حجم فایل یکی است', 'ابعاد یکی است']);
  assert.deepEqual(D.reasons(null), []);
});

test('groups: matches link through a third item; unrelated items stay out; name-only needs minRank 1', () => {
  const A = { ...base }, B = { ...base, sha: 'b', osize: 1, size: 1, name: 'b.jpg', w: 540, h: 960, ph: 'a5c3e1f0a5c3e1f1' };
  const C = { sha: 'c', size: 1, osize: 1, name: 'b.jpg', w: 10, h: 10, ph: '' };       // only the name of B
  const E = { sha: 'e', size: 300000, osize: 300000, name: 'e.jpg', w: 700, h: 700, ph: '33cc33cc33cc33cc' };
  const items = [{ id: 1, recs: [A] }, { id: 2, recs: [B] }, { id: 3, recs: [C] }, { id: 4, recs: [E] }];
  let g = D.groups(items);
  assert.equal(g.length, 1); assert.deepEqual(g[0].ids, [1, 2]);
  g = D.groups(items, { minRank: 1 });
  assert.equal(g.length, 1); assert.deepEqual(g[0].ids, [1, 2, 3]);
  assert.equal(D.groups([{ id: 1, recs: [E] }]).length, 0);
});
