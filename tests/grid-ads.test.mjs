// v1.9.111: planAds() places a full-width ad after a complete row of cards (same function as app.js)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const src = fs.readFileSync(new URL('../app.js', import.meta.url), 'utf8');
const body = src.slice(src.indexOf('function planAds('), src.indexOf('function arrangeGrids('));
const { planAds } = new Function(body + '\nreturn { planAds };')();

test('an ad after 4 cards in 3 columns moves to after 6 (two full rows above it)', () => {
  assert.deepEqual(planAds([4], 20, 3), [6]);
});
test('an ad already after a full row stays put', () => {
  assert.deepEqual(planAds([9], 30, 3), [9]);
});
test('two ads: each one after a complete row of its own section', () => {
  assert.deepEqual(planAds([4, 8], 30, 3), [6, 9]);
});
test('an ad that falls short goes forward to the next row boundary', () => {
  assert.deepEqual(planAds([2], 20, 3), [3]);
});
test('near the end of the list it goes back to the last full row', () => {
  assert.deepEqual(planAds([4], 5, 3), [3]);
});
test('one column: nothing moves', () => {
  assert.deepEqual(planAds([5], 20, 1), [5]);
});
test('every resulting ad sits after a complete row (for all counts, 2-6 columns)', () => {
  for (let cols = 2; cols <= 6; cols++)
    for (let c = 0; c <= 40; c++) {
      const [d] = planAds([c], 60, cols);
      if (d < 60 && d > 0) assert.equal(d % cols, 0, `cols ${cols} count ${c} -> ${d}`);
    }
});
