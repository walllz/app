// services/color.js - smart colour groups (v1.9.175): tones, families, moods, grouping rules.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const C = createRequire(import.meta.url)('../services/color.js');

test('family: chromatic colours get a tone, neutral colours do not', () => {
  assert.equal(C.family('#1c2a9a'), 'blue-dark');
  assert.equal(C.family('#a8d8ff'), 'blue-light');
  assert.equal(C.family('#e5484d'), 'red-vivid');
  assert.equal(C.family('#7f8c8d'), 'gray');
  assert.equal(C.family('#101010'), 'black');
  assert.equal(C.family('bad'), '');
});

test('tone and family keys are recognised; bucket keys are not families', () => {
  assert.equal(C.isFamily('teal-soft'), true);
  assert.equal(C.isFamily('red'), false);
  assert.equal(C.isFamily('mood:warm'), false);
});

test('mood: warm, cool and neutral buckets', () => {
  assert.equal(C.mood('red'), 'warm');
  assert.equal(C.mood('blue'), 'cool');
  assert.equal(C.mood('gray'), 'neutral');
  assert.equal(C.mood('mono'), 'neutral');
});

test('matches: bucket, family and mood keys', () => {
  assert.equal(C.matches('#1c2a9a', 'blue'), true);
  assert.equal(C.matches('#1c2a9a', 'blue-dark'), true);
  assert.equal(C.matches('#1c2a9a', 'blue-light'), false);
  assert.equal(C.matches('#1c2a9a', 'mood:cool'), true);
  assert.equal(C.matches('#1c2a9a', 'mood:warm'), false);
  assert.equal(C.matches('', 'blue'), false);
});

test('label: Persian and English names for families and moods', () => {
  assert.equal(C.label('blue-dark').fa, 'آبی تیره');
  assert.equal(C.label('blue-dark').en, 'Blue Dark');
  assert.equal(C.label('mood:warm').fa, 'گرم');
  assert.equal(C.label('red').en, 'Red');
  assert.equal(C.label('nope'), null);
});

test('smartGroups: a bucket with only one big tone is one group, not split', () => {
  const items = [];
  for (let i = 0; i < 6; i++) items.push({ id: 'b' + i, dom: '#1c2a9a' });
  const keys = C.smartGroups(items).filter((g) => g.kind === 'colour').map((g) => g.key);
  assert.deepEqual(keys, ['blue']);
});

test('smartGroups: tones are never split any more (v1.9.189): dark and light blue are one blue group', () => {
  const items = [];
  for (let i = 0; i < 6; i++) items.push({ id: 'd' + i, dom: '#1c2a9a' });
  for (let i = 0; i < 6; i++) items.push({ id: 'l' + i, dom: '#a8d8ff' });
  const g = C.smartGroups(items).filter((x) => x.kind === 'colour');
  assert.deepEqual(g.map((x) => x.key), ['blue']);
  assert.equal(g[0].ids.length, 12);
});

test('smartGroups: teal stays its own colour next to blue', () => {
  const items = [];
  for (let i = 0; i < 6; i++) items.push({ id: 'b' + i, dom: '#3e63dd' });
  for (let i = 0; i < 6; i++) items.push({ id: 't' + i, dom: '#12a594' });
  assert.deepEqual(C.smartGroups(items).filter((x) => x.kind === 'colour').map((x) => x.key).sort(), ['blue', 'teal']);
});

test('smartGroups: groups under SMART_MIN are dropped; neutral colours are one group each', () => {
  const few = [{ id: 'a', dom: '#e5484d' }];
  assert.deepEqual(C.smartGroups(few), []);
  const grays = [];
  for (let i = 0; i < 6; i++) grays.push({ id: 'g' + i, dom: '#7a7f88' });
  assert.deepEqual(C.smartGroups(grays).map((g) => g.key), ['gray', 'mood:neutral']);
});

test('smartGroups: black-and-white pictures (r=g=b mid grey) make a "mono" group', () => {
  const bw = [];
  for (let i = 0; i < 6; i++) bw.push({ id: 'm' + i, dom: '#808080' });
  assert.deepEqual(C.smartGroups(bw).map((g) => g.key), ['mono', 'mood:neutral']);
  assert.equal(C.bucket('#808080'), 'mono');
  assert.equal(C.bucket('#050505'), 'black');
  assert.equal(C.bucket('#fafafa'), 'white');
  assert.equal(C.names('mono').fa, 'سیاه و سفید');
});

test('smartGroups: mood groups overlap colour groups and are marked as mood', () => {
  const items = [];
  for (let i = 0; i < 6; i++) items.push({ id: 'r' + i, dom: '#e5484d' });
  for (let i = 0; i < 6; i++) items.push({ id: 'o' + i, dom: '#ff8800' });
  const gs = C.smartGroups(items);
  const warm = gs.find((g) => g.key === 'mood:warm');
  assert.equal(warm.kind, 'mood');
  assert.equal(warm.ids.length, 12);
  assert.ok(gs.some((g) => g.key === 'red'), 'one tone only: the bucket is the colour group');
});
