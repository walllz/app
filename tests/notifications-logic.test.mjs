/**
 * Step 3, slice 2: src/features/notifications/logic.js must behave exactly like
 * the `NT` object still in app.js. NT is read from app.js, evaluated with
 * stubs for its globals and a frozen clock, and compared on sample data.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join, dirname } from 'node:path';

import { esc } from '../src/core/escape.js';
import {
  NOTIF_TYPES, notifType, normalizeNotifications, visibleNotifications,
  unreadCount, planSync, agoLabel, notificationCard,
} from '../src/features/notifications/logic.js';

const here = dirname(fileURLToPath(import.meta.url));
const lines = readFileSync(join(here, '..', 'app.js'), 'utf8').split('\n');
const i0 = lines.findIndex((l) => l.startsWith('const NT={'));
assert.ok(i0 >= 0, 'NT not found in app.js');
const i1 = lines.findIndex((l, k) => k > i0 && l.startsWith('async poll()'));
assert.ok(i1 > i0, 'end of NT not found');
const ntSrc = lines.slice(i0, i1 + 1).join('\n');

const NOW = Date.parse('2026-12-12T12:00:00Z');
class FixedDate extends Date { static now() { return NOW; } }
const fa = (n) => String(n).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[d]);
const ic = (n) => `<svg data-i="${n}"/>`;

/** Build a fresh original NT with its own state and recorders. */
function makeOrig({ nr, premium = false, lang = 'fa' }) {
  const rec = { saves: 0, toasts: [], toSW: 0 };
  const S = { nr: JSON.parse(JSON.stringify(nr)) };
  const env = {
    S, Date: FixedDate, LANG: lang, fa, esc, ic,
    prem: () => premium,
    save: () => { rec.saves++; },
    toast: (m) => rec.toasts.push(m),
    BOOT: { done: true },
    addEventListener() {},
    document: { hidden: false },
    navigator: {},
    window: {},
  };
  const names = Object.keys(env);
  const NT = new Function(...names, ntSrc + '\nreturn NT;')(...names.map((k) => env[k]));
  NT.toSW = () => { rec.toSW++; };
  return { NT, S, rec };
}

const day = 864e5;
const iso = (offDays) => new Date(NOW + offDays * day).toISOString();
const RAW = [
  { id: 1, title: 'جدید', date: iso(-0.01), type: 'update' },
  { id: 'b', body: 'قدیمی', date: iso(-30), type: 'promo' },
  { id: 'c', title: 'آینده', date: iso(+2) },
  { id: 'd', title: 'منقضی', date: iso(-5), exp: iso(-1) },
  { id: 'e', title: 'ویژه', date: iso(-3), aud: 'premium', type: 'premium' },
  { id: 'f', title: 'رایگان', date: iso(-2), aud: 'free', type: 'weird' },
  { id: 'g', title: 'حذف‌شده', date: iso(-1) },
  { id: 'h', title: 'بدون تاریخ' },
  { id: 'i', title: 'ده روز پیش', date: iso(-10) }, // inside the 14-day window
  { id: 'j', title: 'سیزده روز', date: iso(-13.9) },
  null, { id: 'z' }, { title: 'no id' },
];
const STATES = [
  { read: [], del: [], known: [], init: false },
  { read: ['b', 'old'], del: ['g', 'gone'], known: ['1'], init: true },
  { read: ['1'], del: [], known: ['1', 'b', 'e', 'f', 'g', 'h'], init: true },
  { read: [], del: ['g'], known: [], init: true, sys: false },
];

test('types: notifType and the type list match app.js', () => {
  const { NT } = makeOrig({ nr: STATES[0] });
  assert.deepEqual(NOTIF_TYPES, NT.NTY);
  for (const n of [{ type: 'promo' }, { type: 'x' }, {}, { type: 'premium' }]) {
    assert.equal(notifType(n), NT.tyOf(n));
  }
});

test('normalize: matches the list NT.set stores', () => {
  for (const input of [RAW, [], null, undefined, 'x', [{ id: 5, title: 't' }]]) {
    const { NT } = makeOrig({ nr: STATES[0] });
    NT.sync = () => false;
    NT.set(input);
    assert.deepEqual(normalizeNotifications(input), NT.raw);
  }
});

test('visible and unread: match NT.vis / NT.unread for free and premium users', () => {
  const raw = normalizeNotifications(RAW);
  for (const nr of STATES) for (const premium of [false, true]) {
    const { NT } = makeOrig({ nr, premium });
    NT.raw = raw;
    const v = visibleNotifications(raw, { now: NOW, nr, premium });
    assert.deepEqual(v, NT.vis(), JSON.stringify({ nr, premium }));
    assert.equal(unreadCount(v, nr), NT.unread());
  }
});

test('planSync: next state, mode and side effects match NT.sync', () => {
  const raw = normalizeNotifications(RAW);
  for (const nr of STATES) for (const premium of [false, true]) {
    const { NT, S, rec } = makeOrig({ nr, premium });
    NT.raw = raw;
    const before = JSON.parse(JSON.stringify(nr));
    const vis = visibleNotifications(raw, { now: NOW, nr, premium });
    const plan = planSync(raw, vis, nr, NOW);
    assert.deepEqual(nr, before, 'planSync must not change its input');
    NT.sync();
    assert.deepEqual(plan.nr, S.nr, JSON.stringify({ nr, premium }));
    assert.equal(plan.mode === 'fresh', rec.toasts.length === 1, 'toast only for fresh');
    assert.equal(plan.mode !== 'none', rec.saves === 1, 'save only when something changed');
    assert.equal(plan.mode === 'fresh', NT.ring === 1);
  }
});

test('planSync: first run marks old unseen items read, new ones stay unread', () => {
  const raw = normalizeNotifications(RAW);
  const nr = STATES[0];
  const vis = visibleNotifications(raw, { now: NOW, nr, premium: false });
  const { nr: next, mode } = planSync(raw, vis, nr, NOW);
  assert.equal(mode, 'init');
  assert.ok(next.read.includes('b'), '30 days old: read');
  assert.ok(!next.read.includes('1'), 'recent: unread');
  assert.equal(next.init, true);
});

test('ago: matches NT.ago in both languages across every range', () => {
  const stamps = ['', 'bad', iso(0), iso(-30 / 1440), iso(-59 / 1440), iso(-60 / 1440), iso(-90 / 1440), iso(-23 / 24), iso(-24 / 24), iso(-6.9), iso(-7), iso(-5 / 24), iso(-3), iso(-9), iso(-400)];
  for (const lang of ['fa', 'en']) {
    const { NT } = makeOrig({ nr: STATES[0], lang });
    for (const d of stamps) {
      assert.equal(agoLabel(d, { now: NOW, en: lang === 'en', fa }), NT.ago(d), `${lang} ${d}`);
    }
  }
});

test('card: markup matches NT.card for read, unread and typed items', () => {
  const { NT } = makeOrig({ nr: { read: ['r'], del: [], known: [], init: true } });
  const items = [
    { id: 'r', title: 'خوانده', body: 'متن <b>', date: iso(-1), type: 'promo' },
    { id: 'u', title: 'نخوانده "x"', date: iso(-2), type: 'update' },
    { id: 'w', body: 'b', type: 'wallpaper' },
    { id: 'p', title: 'p', type: 'premium' },
    { id: 'q', title: 'q', type: 'unknown' },
  ];
  for (const n of items) {
    const read = ['r'].includes(n.id);
    const mine = notificationCard(n, { read, ic, esc, ago: (d) => agoLabel(d, { now: NOW, en: false, fa }) });
    assert.equal(mine, NT.card(n), n.id);
  }
});
