import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createStore } from '../src/core/store.js';
import { createWallCard } from '../src/components/wall-card.js';
import { createGrid } from '../src/features/home/grid.js';

const deps = () => ({
  face: (w) => `<img alt="${w.title}">`,
  icon: (n) => `<svg data-i="${n}"></svg>`,
  typeBadges: (t) => (t === 'video' ? '<span class="bd">V</span>' : ''),
  formatNumber: (n) => String(n),
  isRtl: () => true,
  adSlotAfter: (i) => `<div class="ad" data-after="${i}"></div>`,
});

test('store: dispatch returns new state and notifies once per tick', async () => {
  const s = createStore({ n: 0 }, { inc: (st) => ({ ...st, n: st.n + 1 }) });
  let calls = 0;
  s.subscribe(() => calls++);
  s.dispatch('inc');
  s.dispatch('inc');
  assert.equal(s.state.n, 2);
  await Promise.resolve();
  assert.equal(calls, 1, 'two dispatches in one tick give one notification');
});

test('store: unchanged state does not notify', async () => {
  const s = createStore({ n: 0 }, { noop: (st) => st });
  let calls = 0;
  s.subscribe(() => calls++);
  s.dispatch('noop');
  await Promise.resolve();
  assert.equal(calls, 0);
});

test('store: state is frozen, actions must exist', () => {
  const s = createStore({ a: 1 }, {});
  assert.throws(() => s.dispatch('missing'), /Unknown action/);
  assert.ok(Object.isFrozen(s.state));
});

test('wall card: video tile shows play badge, no rank badge', () => {
  const card = createWallCard(deps());
  const html = card.html({ wall: { id: 'a', title: 'Sea', type: 'video', seed: 3 }, index: 2 });
  assert.match(html, /^<button class="card t-video "/);
  assert.match(html, /data-open="2"/);
  assert.match(html, /<span class="vb">/);
  assert.doesNotMatch(html, /class="rk /);
});

test('wall card: ranked top-3 gets rank badge and no play badge', () => {
  const card = createWallCard(deps());
  const html = card.html({ wall: { id: 'b', title: 'x', type: 'video', seed: 1 }, index: 0, rank: true });
  assert.match(html, /rkd/);
  assert.match(html, /<span class="rk r1">1#<\/span>/);
  assert.doesNotMatch(html, /<span class="vb">/);
});

test('wall card: only dual tiles get badges and split label; index wraps for --i', () => {
  const card = createWallCard(deps());
  const img = card.html({ wall: { id: 'c', title: 'x', type: 'img', seed: 9 }, index: 14 });
  assert.match(img, /style="--i:2"/);
  assert.doesNotMatch(img, /<span class="ls"/);
  assert.doesNotMatch(img, /<span class="bd"/);
  const dual = card.html({ wall: { id: 'e', title: 'x', type: 'dual', seed: 9 }, index: 1 });
  assert.match(dual, /<span class="ls"[^>]*><i>صفحه‌ی قفل<\/i><i>صفحه‌ی اصلی<\/i>/);
});

test('wall card: ad slot appended only when asked', () => {
  const card = createWallCard(deps());
  const w = { id: 'd', title: 'x', type: 'img', seed: 1 };
  assert.doesNotMatch(card.html({ wall: w, index: 4 }), /class="ad"/);
  assert.match(card.html({ wall: w, index: 4, showAd: true }), /data-after="4"/);
});

test('grid: end ad only for 6+ items below the ad threshold', () => {
  const card = createWallCard(deps());
  const grid = createGrid({
    card,
    adAfterCount: () => 9,
    adAtIndex: (i) => i + 1 === 9,
    adSlot: (k, pl) => `<div class="ad" data-end="${pl}"></div>`,
  });
  const wall = (i) => ({ id: 'w' + i, title: 't', type: 'img', seed: i });
  const five = grid.html({ list: [wall(1), wall(2), wall(3), wall(4), wall(5)] });
  assert.doesNotMatch(five, /data-end/);
  const six = grid.html({ list: Array.from({ length: 6 }, (_, i) => wall(i)), placement: 'home' });
  assert.match(six, /data-end="home"/);
});
