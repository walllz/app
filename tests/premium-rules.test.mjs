/**
 * Step 3, slice 4: src/features/premium/rules.js must behave exactly like the
 * Wallzz+ / gift code still in app.js. The originals are read from app.js,
 * run with a frozen clock and compared on many states and dates.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join, dirname } from 'node:path';
import { esc } from '../src/core/escape.js';
import {
  DAY, PLAN_NAMES, isPremium, daysLeft, isActive, hasGift, isAdFree, birthdayIn,
  purchaseSub, isPlanChange, subCardHtml, giftCardHtml, birthdayBannerHtml,
} from '../src/features/premium/rules.js';

const here = dirname(fileURLToPath(import.meta.url));
const lines = readFileSync(join(here, '..', 'app.js'), 'utf8').split('\n');
const at = (p, from = 0) => {
  const i = lines.findIndex((l, k) => k >= from && l.startsWith(p));
  assert.ok(i >= 0, 'not found in app.js: ' + p);
  return i;
};
const iCard = at('function subCard');
const iCardEnd = lines.findIndex((l, k) => k >= iCard && l.endsWith('`}'));
assert.ok(iCardEnd > iCard, 'end of subCard not found');
const src = [
  lines[at('const DAY=')], lines[at('const prem=')], lines[at('const left=')],
  lines[at('const active=')], lines[at('const dstr=')],
  ...lines.slice(iCard, iCardEnd + 1),
  lines[at('const gift=')], lines[at('const bdNext=')], lines[at('const giftCard=')], lines[at('const bdBan=')],
].join('\n');

const fa = (n) => String(n).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[d]);
const ic = (n) => `<svg data-i="${n}"/>`;
const NOW = new Date(2026, 11, 12, 15, 30).getTime(); // local time on purpose: bdNext uses local dates
const mkDate = (now) => class FixedDate extends Date {
  constructor(...a) { if (a.length === 0) super(now); else super(...a); }
  static now() { return now; }
};

function orig(S, now = NOW, lang = 'fa') {
  const env = { S, LANG: lang, ic, fa, esc, Date: mkDate(now) };
  const names = Object.keys(env);
  return new Function(...names, src + '\nreturn {prem,left,active,gift,adfree,dstr,subCard,bdNext,giftCard,bdBan,PN};')(...names.map((k) => env[k]));
}
const deps = (now, lang = 'fa') => ({
  now, ic, fa, esc,
  dstr: (t) => new Date(t).toLocaleDateString(lang === 'en' ? 'en-US' : 'fa-IR', { year: 'numeric', month: 'long', day: 'numeric' }),
});

const subs = [
  null,
  { plan: 2, start: NOW - 9 * DAY, end: null, auto: false },
  { plan: 0, start: NOW - 5 * DAY, end: NOW + 25 * DAY, auto: true },
  { plan: 0, start: NOW - 20 * DAY, end: NOW + 7 * DAY, auto: true },          // exactly 7 days
  { plan: 0, start: NOW - 20 * DAY, end: NOW + 7 * DAY + 1000, auto: true },   // just over 7 days
  { plan: 1, start: NOW - 300 * DAY, end: NOW + 65 * DAY, auto: true },
  { plan: 1, start: NOW - 360 * DAY, end: NOW + 2.2 * DAY, auto: true },
  { plan: 1, start: NOW - 400 * DAY, end: NOW - 1, auto: true },               // expired
  { plan: 0, start: NOW - 40 * DAY, end: NOW, auto: false },                   // ends right now
];
const states = [];
for (const premium of [false, true]) for (const sub of subs) for (const gift of [null, { until: NOW + 3 * 36e5, y: 2026 }, { until: NOW - 1, y: 2026 }, { until: NOW, y: 2026 }, { until: NOW + 1, y: 2025 }]) {
  states.push({ premium, sub, gift, user: { name: 'علی <b>', birth: '1990-12-12' } });
}

test('premium rules match app.js for every state', () => {
  for (const S of states) {
    const o = orig(S);
    const tag = JSON.stringify({ p: S.premium, s: S.sub, g: S.gift });
    assert.equal(isPremium(S, NOW), o.prem(), 'prem ' + tag);
    assert.equal(isActive(S, NOW), o.active(), 'active ' + tag);
    assert.equal(hasGift(S, NOW), o.gift(), 'gift ' + tag);
    assert.equal(isAdFree(S, NOW), o.adfree(), 'adfree ' + tag);
    if (S.sub && S.sub.end) assert.equal(daysLeft(S.sub, NOW), o.left(S.sub), 'left ' + tag);
  }
});

test('days left: past end is 0, never negative', () => {
  assert.equal(daysLeft({ end: NOW - 5 * DAY }, NOW), 0);
  assert.equal(daysLeft({ end: NOW + 0.1 * DAY }, NOW), 1);
});

test('status card markup matches subCard (both languages for the date)', () => {
  for (const lang of ['fa', 'en']) for (const premium of [true]) for (const sub of subs) {
    const S = { premium, sub, gift: null, user: null };
    const o = orig(S, NOW, lang);
    assert.equal(subCardHtml(S, deps(NOW, lang)), o.subCard(), `${lang} ${JSON.stringify(sub)}`);
  }
  assert.deepEqual(PLAN_NAMES, orig({ sub: null }).PN);
});

test('active and ending-soon cards show only the round manage button (the plan row moved to the sheet)', () => {
  for (const plan of [0, 1, 2]) for (const days of [25, 4]) {
    const sub = { plan, start: NOW - 5 * DAY, end: plan === 2 ? null : NOW + days * DAY, auto: plan !== 2 };
    const html = subCardHtml({ premium: true, sub }, deps(NOW));
    assert.match(html, new RegExp(`<button class=\"ib2 sub-plan-btn\"[^>]*>${icForTest('settings')}</button>`));
    assert.doesNotMatch(html, /<span>طرح /);
    assert.doesNotMatch(html, /class=\"rows\"/);
    assert.match(html, /data-act=\"subm\"/);
  }
});

function icForTest(name) { return `<svg data-i=\"${name}\"\/>`; }

test('birthdayIn matches bdNext, including year wrap, leap day and today', () => {
  const todays = [NOW, new Date(2026, 11, 31, 23, 59).getTime(), new Date(2027, 0, 1, 0, 1).getTime(), new Date(2027, 1, 28, 12).getTime(), new Date(2028, 1, 29, 12).getTime()];
  const births = ['1990-12-12', '1990-12-11', '1990-12-13', '2000-01-01', '1999-12-31', '2000-02-29', '1985-03-01', '1970-06-15'];
  for (const now of todays) for (const b of births) {
    assert.equal(birthdayIn(b, now), orig({}, now).bdNext(b), `${b} at ${new Date(now).toISOString()}`);
  }
});

test('gift card and birthday banner markup match app.js', () => {
  for (const b of ['', undefined, '1990-12-12', '1990-12-13', '2000-02-29']) {
    assert.equal(giftCardHtml(b, deps(NOW)), orig({}).giftCard(b), `card ${b}`);
  }
  const users = [null, { name: 'x' }, { name: 'علی <b>', birth: '1990-12-12' }, { name: 'z', birth: '1990-12-13' }];
  const gifts = [null, { until: NOW + 5 * 36e5 + 1, y: 2026 }, { until: NOW - 1, y: 2026 }, { until: NOW - 1, y: 2025 }];
  for (const user of users) for (const gift of gifts) {
    const S = { user, gift };
    assert.equal(birthdayBannerHtml(S, deps(NOW)), orig(S).bdBan(), JSON.stringify(S));
  }
});

test('purchase helper builds subscription records for all plan types', () => {
  for (const plan of [0, 1, 2]) {
    const expected = { plan, start: NOW, end: plan === 0 ? NOW + 30 * DAY : plan === 1 ? NOW + 365 * DAY : null, auto: plan !== 2 };
    assert.deepEqual(purchaseSub(plan, NOW), expected, 'plan ' + plan);
  }
});

test('plan-change helper is true only for an active subscriber selecting another plan', () => {
  for (const S of states) for (const plan of [0, 1, 2]) {
    const want = !!(isPremium(S, NOW) && S.sub && S.sub.plan !== plan);
    assert.equal(isPlanChange(S, plan, NOW), want);
  }
});
