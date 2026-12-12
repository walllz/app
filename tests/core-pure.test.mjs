/**
 * Step 3 (module split), first slice: the pure helpers in src/core/ must behave
 * exactly like the originals still declared in app.js. The originals are read
 * from app.js source and evaluated here, so any drift fails this test.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join, dirname } from 'node:path';

import { esc, san } from '../src/core/escape.js';
import { norm } from '../src/core/text.js';
import { rng, wuid } from '../src/core/random.js';
import { vcmp } from '../src/core/version.js';
import { m3 } from '../src/core/merge.js';
import { UU, uq, inl } from '../src/core/query-guard.js';
import { fsz, sumv } from '../src/core/format.js';
import { planAds } from '../src/core/grid-ads.js';

const here = dirname(fileURLToPath(import.meta.url));
const appSrc = readFileSync(join(here, '..', 'app.js'), 'utf8').split('\n');

/** Source of one top-level declaration line (a line that starts with `prefix`). */
function line(prefix) {
  const hit = appSrc.find((l) => l.startsWith(prefix));
  assert.ok(hit, `app.js has no line starting with: ${prefix}`);
  return hit;
}

/** Source of a multi-line function, from its header to the first `return out}` line. */
function fnBlock(header, endMarker) {
  const i = appSrc.findIndex((l) => l.startsWith(header));
  assert.ok(i >= 0, `app.js has no function: ${header}`);
  const j = appSrc.findIndex((l, k) => k >= i && l.trim() === endMarker);
  assert.ok(j >= 0, `end marker not found for ${header}`);
  return appSrc.slice(i, j + 1).join('\n');
}

// Evaluate the original declarations in isolation. `fa` is the locale digit
// formatter that app.js injects as a global; it is passed in here.
const fa = (n) => String(n).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[d]);
const body = [
  line('const esc='),
  line('const san='),
  line('const norm='),
  line('const rng='),
  line('const wuid='),
  line('const vcmp='),
  line('const m3='),
  line('const UU='),
  line('const fsz='),
  line('const sumv='),
  fnBlock('function planAds(', 'return out}'),
].join('\n');
const orig = new Function(
  'fa',
  body + '\nreturn { esc, san, norm, rng, wuid, vcmp, m3, UU, uq, inl, fsz, sumv, planAds };',
)(fa);

test('escape: esc and san match app.js', () => {
  const samples = ['plain', '<b>x</b>', 'a & "b" \'c\'', '', 42, 'ایران <script>'];
  for (const s of samples) {
    assert.equal(esc(s), orig.esc(s), `esc(${JSON.stringify(s)})`);
    assert.equal(san(s), orig.san(s), `san(${JSON.stringify(s)})`);
  }
  assert.equal(san(null), null);
  assert.equal(san(undefined), undefined);
});

test('text: norm maps Arabic yeh and kaf to Persian and lower-cases', () => {
  const samples = ['كتاب ي', 'Hello WORLD', 'ایران', ' '];
  for (const s of samples) assert.equal(norm(s), orig.norm(s));
  assert.equal(norm('كيف'), 'کیف');
});

test('random: rng and wuid give the same sequence and ids as app.js', () => {
  for (const seed of [0, 1, 42, 1234567, 2 ** 31 - 1]) {
    const a = rng(seed);
    const b = orig.rng(seed);
    for (let i = 0; i < 20; i++) assert.equal(a(), b(), `seed ${seed}, draw ${i}`);
  }
  for (const seed of [0, 7, 99, 100000]) {
    assert.equal(wuid({ seed }), orig.wuid({ seed }));
  }
  assert.match(wuid({ seed: 5 }), /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}$/);
});

test('version: vcmp orders dotted versions like app.js', () => {
  const pairs = [
    ['1.9.148', '1.9.147'],
    ['1.9.10', '1.9.9'],
    ['1.10.0', '1.9.999'],
    ['1.9', '1.9.0'],
    ['2.0.0', '1.99.99'],
    ['1.9.148', '1.9.148'],
  ];
  for (const [a, b] of pairs) {
    assert.equal(Math.sign(vcmp(a, b)), Math.sign(orig.vcmp(a, b)), `${a} vs ${b}`);
    assert.equal(vcmp(a, b), orig.vcmp(a, b), `${a} vs ${b}`);
  }
});

test('merge: m3 keeps an item unless one side deleted it', () => {
  const cases = [
    [['a', 'b'], ['a', 'b', 'c'], ['a', 'b']],
    [['a', 'b'], ['a'], ['a', 'b', 'd']],
    [['a', 'b'], ['b'], ['a']],
    [[], ['x'], ['y', 'x']],
    [undefined, ['p'], null],
  ];
  for (const [b, l, r] of cases) {
    assert.deepEqual(m3(b, l, r), orig.m3(b, l, r), JSON.stringify({ b, l, r }));
  }
});

test('query guard: uq and inl accept only UUIDs', () => {
  const good = '1b9d6bcd-bbfd-4b2d-9b5d-ab8dfbbd4bed';
  assert.equal(uq(good), orig.uq(good));
  assert.equal(uq('x) or (1=1'), orig.uq('x) or (1=1'));
  assert.equal(inl([good, 'bad', 'a,b']), orig.inl([good, 'bad', 'a,b']));
  assert.equal(inl([]), 'in.()');
  assert.equal(UU.test(good), true);
});

test('format: fsz and sumv match app.js with the same locale digits', () => {
  for (const b of [0, 512, 1023, 1024, 150000, 1048575, 1048576, 5 * 1048576 + 1234]) {
    assert.equal(fsz(b, fa), orig.fsz(b, fa), `bytes ${b}`);
  }
  assert.equal(sumv({ a: 1, b: 2, c: 3 }), orig.sumv({ a: 1, b: 2, c: 3 }));
  assert.equal(sumv({}), 0);
});

test('grid ads: planAds snaps ad slots to full rows like app.js', () => {
  const cases = [
    [[9, 15], 60, 3],
    [[4, 5, 6], 30, 2],
    [[7], 8, 4],
    [[10, 10, 2], 40, 3],
    [[3], 3, 1],
    // up would pass the total, so the ad rounds down to the last full row
    [[5], 5, 2],
    [[13], 14, 4],
  ];
  for (const [counts, total, cols] of cases) {
    assert.deepEqual(
      planAds(counts, total, cols),
      orig.planAds(counts, total, cols),
      JSON.stringify({ counts, total, cols }),
    );
  }
});
