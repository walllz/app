// Analytics dashboard, step 3: exit events. Admin page reads analytics_summary; analytics.js sends one exit per hide.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join, dirname } from 'node:path';
import vm from 'node:vm';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(root, p), 'utf8');
const admin = read('admin.html');
const m22 = read('supabase/migrations/022_exit_events.sql');

test('migration 022 allows the exit event in the table and in track_event', () => {
  assert.match(m22, /check \(ev in \('open','view','download','like','share','search','set_wall','install','plan_view','exit'\)\)/);
  assert.match(m22, /p_ev not in \('open','view','download','like','share','search','set_wall','install','plan_view','exit'\)/);
});

test('admin exits page reads analytics_summary and filters the exit rows', () => {
  assert.match(admin, /VIEW\.exits=async function\(\)/);
  assert.match(admin, /r\.ev==='exit'/);
  assert.match(admin, /\['exits','Where people leave'\]/);
});

function harness({ hidden = false, onLine = true, key = 'anon' } = {}) {
  const sent = [];
  const listeners = {};
  const doc = {
    visibilityState: hidden ? 'hidden' : 'visible',
    addEventListener(t, f) { listeners['doc:' + t] = f; },
  };
  const win = {
    WALLS_CLOUD: { url: 'https://example.supabase.co', anonKey: key },
    location: { hostname: 'wallzz.ir', search: '', hash: '' },
    navigator: { onLine },
    innerWidth: 400, document: doc,
    addEventListener(t, f) { listeners['win:' + t] = f; },
    fetch(url, o) { sent.push(JSON.parse(o.body)); return Promise.resolve(); },
  };
  const ctx = { window: win, navigator: win.navigator, fetch: win.fetch, setTimeout: () => 0, console };
  vm.createContext(ctx);
  vm.runInContext(read('analytics.js'), ctx);
  return { sent, listeners, WZAN: win.WZAN, doc };
}

test('analytics.js: hiding the page sends one exit with the screen the app reported', () => {
  const h = harness();
  h.WZAN.screen('favs');
  h.listeners['doc:visibilitychange'] = h.listeners['doc:visibilitychange'];
  h.listeners['win:pagehide']();
  const exits = h.sent.filter((b) => b.p_ev === 'exit');
  assert.equal(exits.length, 1);
  assert.equal(exits[0].p_route, 'favs');
});

test('analytics.js: one exit per hide, a new one after the page is shown again', () => {
  const h = harness();
  h.WZAN.screen('w');
  h.listeners['win:pagehide']();
  h.listeners['win:pagehide']();
  assert.equal(h.sent.filter((b) => b.p_ev === 'exit').length, 1);
  h.doc.visibilityState = 'visible';
  h.listeners['doc:visibilitychange']();
  h.doc.visibilityState = 'hidden';
  h.listeners['doc:visibilitychange']();
  assert.equal(h.sent.filter((b) => b.p_ev === 'exit').length, 2);
});

test('analytics.js: an unknown screen is sent as other; offline sends nothing', () => {
  const h = harness();
  h.WZAN.screen('something-else');
  h.listeners['win:pagehide']();
  assert.equal(h.sent.find((b) => b.p_ev === 'exit').p_route, 'other');
  const off = harness({ onLine: false });
  off.listeners['win:pagehide']();
  assert.equal(off.sent.length, 0);
});

test('analytics.js: without the cloud settings nothing is installed at all', () => {
  const h = harness({ key: '' });
  assert.equal(h.WZAN, undefined);
});
