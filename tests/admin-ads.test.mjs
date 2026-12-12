// Analytics dashboard, step 4: ads and Wallzz+ events. analytics.js sends plan_view on entry, routes come from the screen.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join, dirname } from 'node:path';
import vm from 'node:vm';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(root, p), 'utf8');
const admin = read('admin.html');
const app = read('app.js');
const m23 = read('supabase/migrations/023_ads_plans_events.sql');

test('migration 023 allows ad_view and plan_tap in the table and in track_event', () => {
  assert.match(m23, /'plan_view','exit','ad_view','plan_tap'\)\)/);
  assert.match(m23, /p_ev not in \('open','view','download','like','share','search','set_wall','install','plan_view','exit','ad_view','plan_tap'\)/);
});

test('admin page calls the functions and is registered', () => {
  assert.match(admin, /CL\.rest\.rpc\('rum_ads_impact',\{p_days:Math\.min\(days,30\)\}\)/);
  assert.match(admin, /VIEW\.adperf=async function\(\)/);
  assert.match(admin, /\['adperf','Ads & Wallzz\+'\]|\['adperf','Ads &amp; Wallzz\+'\]/);
});

test('buy tap is reported before anything else happens', () => {
  assert.match(app, /function buy\(b\)\{\/\* Real payment is not connected yet[^\n]*\nwzEv\('plan_tap'\);/);
});

function harness(key = 'anon') {
  const sent = [];
  const listeners = {};
  const doc = { visibilityState: 'visible', readyState: 'complete', body: null,
    addEventListener(t, f) { listeners['doc:' + t] = f; } };
  const win = {
    WALLS_CLOUD: { url: 'https://example.supabase.co', anonKey: key },
    location: { hostname: 'wallzz.ir', search: '', hash: '' },
    navigator: { onLine: true }, innerWidth: 400, document: doc,
    addEventListener(t, f) { listeners['win:' + t] = f; },
    fetch(url, o) { sent.push(JSON.parse(o.body)); return Promise.resolve(); },
  };
  const ctx = { window: win, navigator: win.navigator, fetch: win.fetch, setTimeout: () => 0, console };
  vm.createContext(ctx);
  vm.runInContext(read('analytics.js'), ctx);
  return { sent, WZAN: win.WZAN };
}

test('analytics.js: entering the plan screen sends one plan_view; staying on it does not', () => {
  const h = harness();
  h.WZAN.screen('favs');
  h.WZAN.screen('plan');
  h.WZAN.screen('plan');
  h.WZAN.screen('favs');
  h.WZAN.screen('plan');
  assert.equal(h.sent.filter((b) => b.p_ev === 'plan_view').length, 2);
  assert.equal(h.sent.find((b) => b.p_ev === 'plan_view').p_route, 'plan');
});

test('analytics.js: events use the screen the app reports, not the hash', () => {
  const h = harness();
  h.WZAN.screen('popular');
  h.WZAN.track('download');
  assert.equal(h.sent.find((b) => b.p_ev === 'download').p_route, 'popular');
});

test('analytics.js: plan_tap is allowed and sent with the current screen', () => {
  const h = harness();
  h.WZAN.screen('plan');
  h.WZAN.track('plan_tap');
  assert.equal(h.sent.find((b) => b.p_ev === 'plan_tap').p_route, 'plan');
});
