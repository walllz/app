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
function makeOrig({ nr, premium = false, lang = 'fa', off = false }) {
  const rec = { saves: 0, toasts: [], toSW: 0 };
  const S = { nr: JSON.parse(JSON.stringify(nr)) };
  const env = {
    S, Date: FixedDate, LANG: lang, fa, esc, ic,
    prem: () => premium,
    NCFG: { on: !off },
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

/* ---- v1.9.183: smart local notifications ---- */
import { AWAY_STEPS, isQuietHour, awayStep, planNewWalls } from '../src/features/notifications/logic.js';
const DAY = 864e5;
const base = () => ({ init: 0, kind: '', ids: [], fresh: [] });

test('awayStep: 3 / 7 / 14 / 30 days, one reminder per step, highest step wins', () => {
  assert.deepEqual(AWAY_STEPS, [3, 7, 14, 30]);
  const last = 1e12;
  assert.equal(awayStep(last, last + 2.9 * DAY), -1);
  assert.equal(awayStep(last, last + 3 * DAY), 0);
  assert.equal(awayStep(last, last + 3 * DAY, [0]), -1, 'already shown');
  assert.equal(awayStep(last, last + 8 * DAY, [0]), 1);
  assert.equal(awayStep(last, last + 8 * DAY, []), 1, 'skipped step 0 while offline: only the latest is shown');
  assert.equal(awayStep(last, last + 40 * DAY, [0, 1, 2, 3]), -1, 'nothing after the last step');
  assert.equal(awayStep(0, last), -1, 'no last-use time yet');
});

test('isQuietHour: silent from 22:00 to 09:00', () => {
  for (const h of [22, 23, 0, 3, 8]) assert.equal(isQuietHour(h), true, String(h));
  for (const h of [9, 12, 21]) assert.equal(isQuietHour(h), false, String(h));
});

test('planNewWalls: first run learns silently, later loads report only unseen ids', () => {
  const a = planNewWalls(base(), ['a', 'b', 'c'], 'local');
  assert.equal(a.mode, 'init');
  assert.deepEqual(a.st.fresh, []);
  const b = planNewWalls(a.st, ['a', 'b', 'c'], 'local');
  assert.equal(b.mode, 'none');
  const c = planNewWalls(b.st, ['a', 'b', 'c', 'd', 'e'], 'local');
  assert.equal(c.mode, 'fresh');
  assert.deepEqual(c.nu, ['d', 'e']);
  assert.deepEqual(c.st.fresh, ['d', 'e']);
  const d = planNewWalls(c.st, ['a', 'b', 'c', 'd', 'e', 'f'], 'local');
  assert.deepEqual(d.st.fresh, ['d', 'e', 'f'], 'unseen ones accumulate until the user opens them');
});

test('planNewWalls: a briefly smaller catalog does not make old wallpapers new again', () => {
  const a = planNewWalls(base(), ['a', 'b', 'c'], 'cloud');
  const small = planNewWalls(a.st, ['a'], 'cloud');
  assert.equal(small.mode, 'none');
  const back = planNewWalls(small.st, ['a', 'b', 'c'], 'cloud');
  assert.equal(back.mode, 'none');
  assert.deepEqual(back.st.fresh, []);
});

test('planNewWalls: a change of source kind (cloud <-> content.js) re-learns silently', () => {
  const a = planNewWalls(base(), ['a', 'b'], 'local');
  const b = planNewWalls(a.st, ['x1', 'x2', 'x3'], 'cloud');
  assert.equal(b.mode, 'init');
  assert.deepEqual(b.st.fresh, []);
  assert.equal(b.st.kind, 'cloud');
});

test('planNewWalls: fresh ids that no longer exist are dropped; input is not changed', () => {
  const a = planNewWalls(base(), ['a'], 'local');
  const frozen = JSON.stringify(a.st);
  const b = planNewWalls(a.st, ['a', 'b', 'c'], 'local', (id) => id !== 'b');
  assert.deepEqual(b.st.fresh, ['c']);
  assert.equal(JSON.stringify(a.st), frozen);
});

test('app.js and sw.js carry the same rules (steps, quiet hours, 12 h gap, tags)', () => {
  const app = readFileSync(join(here, '..', 'app.js'), 'utf8');
  const sw = readFileSync(join(here, '..', 'sw.js'), 'utf8');
  assert.ok(sw.includes('AWAY=[3,7,14,30]'));
  assert.ok(sw.includes('h<9||h>=22'));
  assert.ok(sw.includes('432e5'), '12 h between two of these notifications');
  for (const tag of ["'walls-new'", "'walls-back'"]) {
    assert.ok(sw.includes(tag) && app.includes(tag), tag);
  }
  assert.ok(app.includes("s.ids.slice(-6000)") || app.includes('ids.slice(-6000)'));
});

// v1.9.204: the admin's master switch hides everything and nothing counts as new or unread
test('master switch off (admin): nothing visible, no bell, no unread', () => {
  const { NT } = makeOrig({ nr: { read: [], del: [], known: [], init: true } , off: true });
  NT.raw = [{ id: 'a', title: 'x', date: new Date(NOW - 1000).toISOString() }];
  assert.deepEqual(NT.vis(), []);
  assert.equal(NT.unread(), 0);
  assert.equal(NT.show(), false);
});
