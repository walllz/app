/* Wallzz app v1.9.183 - smart local notifications (new wallpapers + come-back reminder). Run:  node quality/tests/smart-notifs.test.js
   NW is taken from app.js and the background half (checkWalls / checkLife) from sw.js; both run with stubs and a fake clock. */
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const read = f => fs.readFileSync(path.join(__dirname, '..', '..', f), 'utf8');
const app = read('app.js'), sw = read('sw.js');
const T = []; const test = (n, f) => T.push([n, f]);

/* ---------- page half ---------- */
const a = app.indexOf('const NW={'), b = app.indexOf("document.addEventListener('visibilitychange',()=>{document.hidden?NW.leave()");
assert(a > 0 && b > a, 'NW not found in app.js');
function pageRig(o = {}) {
  const store = {}, posted = [], toasts = [], opened = [], shown = [];
  const walls = [];
  const sb = {
    NCFG: { on: true }, sysOn: () => sb.S.nr.sys !== false,
    LANG: o.lang || 'fa', PREVIEW: false, walls, ui: { d: null, sh: null, sub: '', tab: 'home', pv: '' },
    localStorage: { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = v } },
    byId: id => walls.find(w => w.id === id), fa: n => String(n).replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[d]),
    render() { sb.rendered = (sb.rendered || 0) + 1 }, toast: (m, act, k) => toasts.push([m, act, k]),
    BOOT: { done: true }, S: { nr: { sys: true } }, todayWall() { sb.today = 1 }, ic: n => '[' + n + ']',
    openWall: (l, i, src) => opened.push([l.map(w => w.id), i, src]),
    NT: { canSys: () => true, sysRow: () => '<sys/>', again() {} }, ic: () => '', Notification: { permission: 'granted' }, AUTON: { sysOk: () => true },
    document: { hidden: !!o.hidden }, addEventListener() {}, setTimeout: f => { f(); return 0 }, clearTimeout() {},
    navigator: { serviceWorker: { ready: Promise.resolve({ active: { postMessage: m => posted.push(m) }, showNotification: (t, x) => { shown.push([t, x]); return Promise.resolve() }, getNotifications: () => Promise.resolve([]) }) } },
    URL, JSON, Date, Math, Set, Object, Array, String, Number, Promise,
  };
  vm.createContext(sb);
  vm.runInContext(app.slice(a, b) + ';this.NW=NW', sb);
  const load = ids => { walls.splice(0, walls.length, ...ids.map(id => ({ id, date: '2026-12-01', src: 'media/' + id + '.jpg' }))); sb.NW.soon({ wallpapers: ids.map(id => ({ id })), _cloud: o.cloud ? 1 : 0, _total: ids.length }); };
  return { sb, NW: sb.NW, store, posted, toasts, opened, shown, load, walls };
}
const flush = () => new Promise(r => setImmediate(r));

test('first load learns silently; a later load announces the count and builds the bell item', async () => {
  const r = pageRig(); r.load(['a', 'b', 'c']);
  assert.equal(r.toasts.length, 0); assert.equal(r.NW.items().length, 0);
  r.load(['a', 'b', 'c', 'd', 'e']);
  assert.equal(r.toasts.length, 1); assert.equal(r.toasts[0][0], '۲ والپیپر جدید'); assert.equal(r.toasts[0][2], 'newws');
  const it = r.NW.items(); assert.equal(it.length, 1); assert.equal(it[0].title, '۲ والپیپر جدید'); assert.equal(it[0].link.k, 'new'); assert(it[0].loc);
});
test('English app says "2 new wallpapers"', () => {
  const r = pageRig({ lang: 'en' }); r.load(['a']); r.load(['a', 'b', 'c']);
  assert.equal(r.toasts[0][0], '2 new wallpapers'); assert.equal(r.toasts[0][1], 'See');
  r.load(['a', 'b', 'c', 'd']); assert.equal(r.NW.items()[0].title, '3 new wallpapers');
});
test('a tap opens the viewer on exactly the new wallpapers, then the count is cleared', () => {
  const r = pageRig(); r.load(['a', 'b']); r.load(['a', 'b', 'c', 'd']);
  r.NW.open(); assert.deepEqual(r.opened[0][0].sort(), ['c', 'd']); assert.equal(r.opened[0][1], 0);
  assert.equal(r.NW.items().length, 0); r.NW.open(); assert.equal(r.opened.length, 1, 'nothing left to open');
});
test('system notification instead of a toast when the app is in the background', async () => {
  const r = pageRig({ hidden: true }); r.load(['a']); r.load(['a', 'b']); await flush();
  assert.equal(r.toasts.length, 0); assert.equal(r.shown.length, 1);
  assert.equal(r.shown[0][0], 'یک والپیپر جدید'); assert.equal(r.shown[0][1].tag, 'walls-new'); assert.equal(r.shown[0][1].data.go, 'new');
});
test('switch off: no toast, no bell item; the service worker is told', async () => {
  const r = pageRig(); r.load(['a']); r.NW.tog('nw'); r.load(['a', 'b']); await flush();
  assert.equal(r.toasts.filter(t => t[2] === 'newws').length, 0); assert.equal(r.NW.items().length, 0);
  const life = r.posted.filter(m => m.t === 'life').pop(); assert.equal(life.nw, false); assert.equal(life.lo, true);
});
test('a half-loaded cloud catalog is ignored; cloud totals go to the worker as the baseline', async () => {
  const r = pageRig({ cloud: true }); r.walls.push({ id: 'a' });
  r.sb.NW.soon({ wallpapers: [{ id: 'a' }], _cloud: 1, _total: 3, _partial: true }); assert.equal(r.NW.src.length, 0);
  r.load(['a', 'b', 'c']); await flush();
  const w = r.posted.find(m => m.t === 'wids'); assert(w && w.cloud === 1 && w.tot === 3 && w.ids.length === 3);
});
test('welcome back after 3+ days away says so, even without a fresh catalog difference', () => {
  const r = pageRig(); r.load(['a', 'b']); r.NW.s().last = Date.now() - 4 * 864e5; r.NW.visit();
  r.NW.s().fresh = ['b']; r.load(['a', 'b']);
  assert(r.toasts.some(t => /خوش برگشتید/.test(t[0]) && /یک والپیپر جدید/.test(t[0])), JSON.stringify(r.toasts));
});
test('a tap that arrives before the catalog is loaded waits and then opens the new wallpapers', () => {
  const r = pageRig(); r.sb.NW.s().init = 1; r.sb.NW.s().kind = 'local'; r.sb.NW.s().ids = ['a'];
  r.NW.go('new'); assert.equal(r.opened.length, 0); r.load(['a', 'b', 'c']);
  assert.deepEqual(r.opened[0][0].sort(), ['b', 'c']); assert.equal(r.toasts.length, 0, 'no second toast');
});
test('#back with nothing new shows today\'s wallpaper once the catalog is in', () => {
  const r = pageRig(); r.sb.NW.s().init = 1; r.sb.NW.s().kind = 'local'; r.sb.NW.s().ids = ['a', 'b'];
  r.NW.go('back'); assert(!r.sb.today); r.load(['a', 'b']); assert.equal(r.sb.today, 1); assert.equal(r.opened.length, 0);
});
test('four come-back texts in each language, with {n} variants', () => {
  for (const l of ['fa', 'en']) { const x = pageRig({ lang: l }).NW.tx(); assert.equal(x.length, 4); x.forEach(y => assert(y.t && y.b && y.bn.includes('{n}'))); }
});
test('notification settings sheet: two switches (the reminder switch was removed in 1.9.204)', () => {
  const h = pageRig().NW.sheetHtml();
  assert(h.includes('data-act="nsys"') && h.includes('data-act="nwtog"') && !h.includes('data-act="lotog"'));
});

/* ---------- background half ---------- */
const c0 = sw.indexOf("const LIFE='/__life'"), c1 = sw.indexOf("self.addEventListener('periodicsync'");
assert(c0 > 0 && c1 > c0, 'sw smart-notification block not found');
function swRig(o = {}) {
  const files = {}, shown = [], handlers = {}; let now = o.now || Date.UTC(2026, 11, 14, 12, 0, 0), visible = !!o.visible, content = o.content, cat = o.catalog, cloudCount = o.cloudCount;
  const sb = {
    KNOWN: 'walls-known', Date: class extends Date { constructor(...x) { super(...(x.length ? x : [now])) } static now() { return now } },
    caches: { open: async () => ({ put: async (k, r) => { files[k] = await r.text() }, match: async k => (k in files ? { json: async () => JSON.parse(files[k]) } : undefined) }) },
    Response: class { constructor(b) { this.b = b } text() { return Promise.resolve(this.b) } },
    Notification: { permission: o.perm || 'granted' }, clients: { matchAll: async () => [{ visibilityState: visible ? 'visible' : 'hidden' }] },
    self: { registration: { showNotification: async (t, x) => { shown.push([t, x]) } }, WALLS_CLOUD: o.cloud ? { url: 'https://x', anonKey: 'k' } : null, addEventListener: (t, f) => { handlers[t] = f } },
    fetch: async u => /content\.js/.test(u) ? (content ? { ok: true, text: async () => 'window.WALLS_CONTENT=' + JSON.stringify(content) + ';' } : { ok: false }) : { ok: !!cat, json: async () => cat },
    rpcAnon: async () => ({ ok: true, json: async () => ({ wallCount: cloudCount }) }), String, Number, Array, Set, JSON, Math, Object, Promise,
  };
  sb.self.registration = sb.self.registration; vm.createContext(sb);
  vm.runInContext(sw.slice(c0, c1).replace(/self\.registration/g, 'self.registration') + ';this.api={checkWalls,checkLife,getJ,putJ}', sb);
  const msg = d => { let p; handlers.message({ data: d, waitUntil: x => { p = x } }); return p; };
  return { sb, api: sb.api, files, shown, msg, setNow: n => { now = n }, setVisible: v => { visible = v }, setContent: c => { content = c }, setCloudCount: n => { cloudCount = n }, get now() { return now } };
}
const NOON = Date.UTC(2026, 11, 14, 12, 0, 0);
const hourLocal = ms => new Date(ms).getHours();
const tx = [{ t: 't0', b: 'b0', bn: 'bn0 {n}' }, { t: 't1', b: 'b1', bn: 'bn1 {n}' }, { t: 't2', b: 'b2', bn: 'bn2 {n}' }, { t: 't3', b: 'b3', bn: 'bn3 {n}' }];
const life = (r, last, extra = {}) => r.msg(Object.assign({ t: 'life', last, nw: true, lo: true, sys: true, lang: 'fa', tx }, extra));
/* pick a time of day that is outside the quiet hours of the machine running the test */
const day = n => { let t = NOON + n * 864e5; for (let i = 0; i < 24 && (hourLocal(t) < 9 || hourLocal(t) >= 22); i++) t += 36e5; return t; };

test('come-back: nothing before 3 days; one reminder per step; resets when the app is used', async () => {
  const r = swRig({ now: day(0) }); const last = day(0); await life(r, last);
  await r.api.checkLife(); assert.equal(r.shown.length, 0);
  r.setNow(day(3.2)); await r.api.checkLife(); assert.equal(r.shown.length, 1); assert.equal(r.shown[0][0], 't0'); assert.equal(r.shown[0][1].tag, 'walls-back'); assert.equal(r.shown[0][1].data.go, 'back');
  await r.api.checkLife(); assert.equal(r.shown.length, 1, 'same step is not repeated');
  r.setNow(day(7.5)); await r.api.checkLife(); assert.equal(r.shown[1][0], 't1');
  r.setNow(day(31)); await r.api.checkLife(); assert.equal(r.shown[2][0], 't3', 'skipped steps are not replayed');
  r.setNow(day(60)); await r.api.checkLife(); assert.equal(r.shown.length, 3, 'nothing after the last step');
  await life(r, day(60)); r.setNow(day(63.5)); await r.api.checkLife(); assert.equal(r.shown.length, 4, 'a visit starts the steps over'); assert.equal(r.shown[3][0], 't0');
});
test('come-back: quiet hours, visible app, switches, permission and the 12 h gap all hold it back', async () => {
  const r = swRig(); await life(r, day(0));
  const quiet = (() => { let t = day(3.2); while (!(hourLocal(t) < 9 || hourLocal(t) >= 22)) t += 36e5; return t })();
  r.setNow(quiet); await r.api.checkLife(); assert.equal(r.shown.length, 0, 'night');
  r.setNow(day(3.2)); r.setVisible(true); await r.api.checkLife(); assert.equal(r.shown.length, 0, 'app visible'); r.setVisible(false);
  await life(r, day(0), { lo: false }); await r.api.checkLife(); assert.equal(r.shown.length, 0, 'switch off');
  await life(r, day(0), { lo: true, sys: false }); await r.api.checkLife(); assert.equal(r.shown.length, 0, 'system notifications off');
  const d = swRig({ perm: 'denied' }); await life(d, day(0)); d.setNow(day(4)); await d.api.checkLife(); assert.equal(d.shown.length, 0, 'no permission');
  const g = swRig(); await life(g, day(0)); g.setNow(day(3.2)); const L = await g.api.getJ('/__life'); L.shown = day(3.2) - 3 * 36e5; await g.api.putJ('/__life', L);
  await g.api.checkLife(); assert.equal(g.shown.length, 0, 'another notification was shown less than 12 h ago');
});
test('new wallpapers (local catalog): counts ids the page does not know, once, and the reminder then names the count', async () => {
  const r = swRig({ now: day(0), content: { walls: [{ id: 'a' }, { id: 'b' }, { id: 'c' }, { id: 'd' }] } });
  await life(r, day(0)); await r.msg({ t: 'wids', ids: ['a', 'b'], tot: 0, cloud: false });
  await r.api.checkWalls(); assert.equal(r.shown.length, 1); assert.equal(r.shown[0][0], '۲ والپیپر جدید'); assert.equal(r.shown[0][1].tag, 'walls-new'); assert.equal(r.shown[0][1].data.go, 'new');
  await r.api.checkWalls(); assert.equal(r.shown.length, 1, 'same count is not announced twice');
  const t0 = r.now; r.setContent({ walls: ['a', 'b', 'c', 'd', 'e'].map(id => ({ id })) });
  r.setNow(t0 + 3 * 36e5); await r.api.checkWalls(); assert.equal(r.shown.length, 1, 'less than 12 h after the last one');
  r.setNow(day(1.1)); await r.api.checkWalls(); assert.equal(r.shown.length, 2); assert.equal(r.shown[1][0], '۳ والپیپر جدید', 'the count grew, so it is announced again');
  r.setNow(day(3.5)); await r.api.checkLife(); const last = r.shown[r.shown.length - 1]; assert.equal(last[1].tag, 'walls-back'); assert(/bn0 ۳/.test(last[1].body), last[1].body);
});
test('new wallpapers: falls back to data/catalog.json; does nothing without a baseline or with the switch off', async () => {
  const r = swRig({ now: day(0), catalog: { wallpapers: [{ id: 'a' }, { id: 'b' }, { slug: 's' }] } }); await life(r, day(0));
  await r.api.checkWalls(); assert.equal(r.shown.length, 0, 'page never sent its ids');
  await r.msg({ t: 'wids', ids: ['a'], cloud: false }); await life(r, day(0), { nw: false }); await r.api.checkWalls(); assert.equal(r.shown.length, 0, 'switch off');
  await life(r, day(0)); await r.api.checkWalls(); assert.equal(r.shown[0][0], '۲ والپیپر جدید');
});
test('new wallpapers (Supabase): compares the server count with the count the page stored', async () => {
  const r = swRig({ now: day(0), cloud: true, cloudCount: 10 }); await life(r, day(0)); await r.msg({ t: 'wids', ids: ['a', 'b'], tot: 10, cloud: true });
  await r.api.checkWalls(); assert.equal(r.shown.length, 0);
  r.setCloudCount(13); await r.api.checkWalls(); assert.equal(r.shown.length, 1); assert.equal(r.shown[0][0], '۳ والپیپر جدید');
});

(async () => {
  let bad = 0;
  for (const [n, f] of T) { try { await f(); console.log('ok   ' + n) } catch (e) { bad++; console.log('FAIL ' + n + '\n     ' + String(e && e.message || e).split('\n').slice(0, 4).join('\n     ')) } }
  if (bad) { console.log(bad + ' failed'); process.exit(1) } else console.log('all ' + T.length + ' passed');
})();
