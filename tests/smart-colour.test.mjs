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

test('mood: only neutral is left (warm and cool were removed in 1.9.256)', () => {
  assert.equal(C.mood('red'), '');
  assert.equal(C.mood('blue'), '');
  assert.equal(C.mood('pink'), '');
  assert.equal(C.MOODS.warm, undefined);
  assert.equal(C.MOODS.cool, undefined);
  assert.equal(C.mood('gray'), 'neutral');
  assert.equal(C.mood('mono'), 'neutral');
});

test('matches: bucket, family and mood keys', () => {
  assert.equal(C.matches('#1c2a9a', 'blue'), true);
  assert.equal(C.matches('#1c2a9a', 'blue-dark'), true);
  assert.equal(C.matches('#1c2a9a', 'blue-light'), false);
  assert.equal(C.matches('#1c2a9a', 'mood:cool'), false);
  assert.equal(C.matches('#1c2a9a', 'mood:warm'), false);
  assert.equal(C.matches('#8a8f98', 'mood:neutral'), true);
  assert.equal(C.matches('', 'blue'), false);
});

test('label: Persian and English names for families and moods', () => {
  assert.equal(C.label('blue-dark').fa, 'آبی تیره');
  assert.equal(C.label('blue-dark').en, 'Blue Dark');
  assert.equal(C.label('mood:warm'), null);
  assert.equal(C.label('mood:cool'), null);
  assert.equal(C.label('pink').fa, 'صورتی');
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
  for (let i = 0; i < 6; i++) items.push({ id: 'g' + i, dom: '#8a8f98' });
  const gs = C.smartGroups(items);
  assert.equal(gs.find((g) => g.key === 'mood:warm'), undefined, 'no warm group');
  assert.equal(gs.find((g) => g.key === 'mood:cool'), undefined, 'no cool group');
  const ne = gs.find((g) => g.key === 'mood:neutral');
  assert.equal(ne.kind, 'mood');
  assert.equal(ne.ids.length, 6);
  assert.ok(gs.some((g) => g.key === 'red'), 'one tone only: the bucket is the colour group');
});

test('pink: its own colour group, found by its colour code', () => {
  for (const hex of ['#d6409f', '#ff69b4', '#ff1493', '#ffb6c1', '#ffc0cb', '#ff8fa3', '#f8bbd0'])
    assert.equal(C.bucket(hex), 'pink', hex);
  assert.equal(C.bucket('#e5484d'), 'red');
  assert.equal(C.bucket('#8e4ec6'), 'purple');
  const items = [];
  for (let i = 0; i < 6; i++) items.push({ id: 'p' + i, dom: '#d6409f' });
  const gs = C.smartGroups(items);
  assert.deepEqual(gs.map((g) => g.key), ['pink']);
  assert.equal(C.label('pink').en, 'Pink');
  assert.equal(C.matches('#ffc0cb', 'pink'), true);
});
