/* Wallzz - tests for analytics.js and rum.js (no browser needed).  Run:  node quality/tests/analytics-rum.test.js */
const fs = require('fs'), vm = require('vm'), path = require('path'), assert = require('assert');
const root = path.join(__dirname, '..', '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');

function sandbox(file, o) {
  o = o || {};
  const posted = [], timers = [], docL = {}, winL = {}, observers = [];
  class PO { constructor(cb) { this.cb = cb; observers.push(this); } observe(opt) { this.type = opt.type; } }
  const doc = { hidden: false, visibilityState: 'visible', documentElement: { lang: 'fa' },
                addEventListener(t, f) { (docL[t] = docL[t] || []).push(f); } };
  const win = { WALLS_CLOUD: o.cloud === undefined ? { url: 'https://abc.supabase.co', anonKey: 'sb_publishable_x' } : o.cloud,
                innerWidth: o.w || 1280, WZ_ROUTE: o.route || undefined, PerformanceObserver: o.noPO ? undefined : PO,
                addEventListener(t, f) { (winL[t] = winL[t] || []).push(f); } };
  const loc = Object.assign({ hostname: 'wallzz.ir', search: '', hash: '', origin: 'https://wallzz.ir' }, o.loc || {});
  win.window = win; win.location = loc; win.document = doc;
  const ctx = vm.createContext({
    window: win, location: loc, document: doc, navigator: Object.assign({ onLine: true }, o.nav || {}),
    performance: { getEntriesByType: () => (o.nav2 ? [o.nav2] : []) },
    fetch: (u, init) => { posted.push({ url: u, headers: init.headers, body: JSON.parse(init.body) }); return Promise.resolve({}); },
    setTimeout: f => timers.push(f), Math: Object.assign(Object.create(Math), { random: () => (o.rand === undefined ? 0 : o.rand) }),
    JSON, Object, Number, Array, String, isFinite, Promise, URL
  });
  vm.runInContext(read(file), ctx);
  return { posted, timers, docL, winL, observers, win, doc };
}

const T = [];
const test = (n, f) => T.push([n, f]);

/* ---------- analytics.js ---------- */
test('analytics: open event after the first paint, route name only (no id), device class', () => {
  const s = sandbox('analytics.js', { loc: { hash: '#w-secret-id-123' }, w: 1280 });
  assert.strictEqual(s.posted.length, 0);                    // nothing before the timer
  s.timers.forEach(f => f());
  assert.strictEqual(s.posted.length, 1);
  assert.strictEqual(s.posted[0].url, 'https://abc.supabase.co/rest/v1/rpc/track_event');
  assert.deepStrictEqual(s.posted[0].body, { p_ev: 'open', p_route: 'w', p_device: 'desktop' });
  assert(!JSON.stringify(s.posted[0]).includes('secret'), 'id leaked');
  assert.strictEqual(s.posted[0].headers.apikey, 'sb_publishable_x');
});

test('analytics: manual events map hash prefixes to route names; tablet / phone widths', () => {
  const s = sandbox('analytics.js', { loc: { hash: '#c-animals' }, w: 800 });
  s.win.WZAN.track('download');
  s.win.WZAN.track('like');
  assert.deepStrictEqual(s.posted[0].body, { p_ev: 'download', p_route: 'cat', p_device: 'tablet' });
  const p = sandbox('analytics.js', { loc: { hash: '#col-3-Sea' }, w: 400 });
  p.win.WZAN.track('share');
  assert.deepStrictEqual(p.posted[0].body, { p_ev: 'share', p_route: 'col', p_device: 'phone' });
  const h = sandbox('analytics.js', { loc: { hash: '' } }); h.win.WZAN.track('search');
  assert.strictEqual(h.posted[0].body.p_route, 'home');
});

test('analytics: SPA route labels are preferred and recommendation events are always assigned to For You', () => {
  const s = sandbox('analytics.js', { loc: { hash: '' }, route: 'search' });
  s.win.WZAN.track('search');
  s.win.WZAN.track('recommend_view');
  s.win.WZAN.track('recommend_open');
  assert.deepStrictEqual(s.posted.map(x => x.body.p_route), ['search', 'for_you', 'for_you']);
  assert(s.posted.every(x => !JSON.stringify(x.body).match(/wallpaper|user|session|secret/i)));
});

test('analytics: wallpaper view events always belong to the viewer route', () => {
  const s = sandbox('analytics.js', { loc: { hash: '' }, route: 'for_you' });
  s.win.WZAN.track('view');
  assert.strictEqual(s.posted[0].body.p_route, 'w');
});

test('analytics: the direct For You hash is recognized by the fallback route parser', () => {
  const s = sandbox('analytics.js', { loc: { hash: '#for-you' } });
  s.win.WZAN.track('open');
  assert.strictEqual(s.posted[0].body.p_route, 'for_you');
});

test('analytics: unknown event names are never sent', () => {
  const s = sandbox('analytics.js'); s.win.WZAN.track('bogus'); s.win.WZAN.track('<script>');
  assert.strictEqual(s.posted.length, 0);
});

test('analytics: off on localhost, preview, opt-out flag, Do Not Track, offline, missing config', () => {
  assert.strictEqual(sandbox('analytics.js', { loc: { hostname: 'localhost' } }).timers.length, 0);
  assert.strictEqual(sandbox('analytics.js', { loc: { search: '?preview=1' } }).timers.length, 0);
  assert.strictEqual(sandbox('analytics.js', { loc: { search: '?noanalytics=1' } }).timers.length, 0);
  assert.strictEqual(sandbox('analytics.js', { nav: { doNotTrack: '1' } }).timers.length, 0);
  assert.strictEqual(sandbox('analytics.js', { nav: { globalPrivacyControl: true } }).timers.length, 0);
  assert.strictEqual(sandbox('analytics.js', { cloud: { url: 'insecure.example', anonKey: 'x' } }).timers.length, 0);
  assert.strictEqual(sandbox('analytics.js', { cloud: null }).timers.length, 0);
  const off = sandbox('analytics.js', { nav: { onLine: false } }); off.win.WZAN.track('view');
  assert.strictEqual(off.posted.length, 0);
});

test('analytics: at most 30 events per page load', () => {
  const s = sandbox('analytics.js');
  for (let i = 0; i < 50; i++) s.win.WZAN.track('view');
  assert.strictEqual(s.posted.length, 30);
});

/* ---------- rum.js ---------- */
const feed = (s, type, entries) => s.observers.filter(o => o.type === type).forEach(o => o.cb({ getEntries: () => entries }));
const hide = s => { s.doc.visibilityState = 'hidden'; s.docL.visibilitychange.forEach(f => f()); };

test('rum: sampling - no observers when the visit is not sampled', () => {
  const s = sandbox('rum.js', { rand: 0.9 });
  assert.strictEqual(s.observers.length, 0);
});

test('rum: sends one batch per visit with rating, route name, device and connection class', () => {
  const s = sandbox('rum.js', { rand: 0.01, loc: { hash: '#popular' }, w: 390, nav: { onLine: true, connection: { effectiveType: '4g' } } });
  assert(s.observers.length >= 4, 'observers created');
  feed(s, 'largest-contentful-paint', [{ startTime: 1200 }, { startTime: 3100 }]);      // last entry wins -> 3100 ms
  feed(s, 'layout-shift', [{ value: 0.05, hadRecentInput: false }, { value: 0.5, hadRecentInput: true }]);   // input-caused shift ignored
  feed(s, 'paint', [{ name: 'first-contentful-paint', startTime: 1500 }]);
  hide(s);
  assert.strictEqual(s.posted.length, 1);
  assert.strictEqual(s.posted[0].url, 'https://abc.supabase.co/rest/v1/rpc/rum_track');
  const rows = s.posted[0].body.p_rows;
  const by = {}; rows.forEach(r => (by[r.metric] = r));
  assert.deepStrictEqual(by.LCP, { metric: 'LCP', value: 3100, rating: 'needs-improvement', route: 'popular', device: 'phone', conn: '4g', ads: 'off', os: 'other', tier: 'unknown' });
  assert.strictEqual(by.CLS.value, 0.05); assert.strictEqual(by.CLS.rating, 'good');
  assert.strictEqual(by.FCP.rating, 'good');
  rows.forEach(r => assert(!('id' in r) && !('url' in r)));
});

test('rum: the direct For You hash is recognized by the fallback route parser', () => {
  const s = sandbox('rum.js', { rand: 0, loc: { hash: '#for-you' } });
  feed(s, 'largest-contentful-paint', [{ startTime: 1700 }]);
  hide(s);
  assert.strictEqual(s.posted[0].body.p_rows.find(r => r.metric === 'LCP').route, 'for_you');
});

test('rum: SPA route labels are captured without relying on the URL hash', () => {
  const s = sandbox('rum.js', { rand: 0, loc: { hash: '' }, route: 'for_you' });
  feed(s, 'largest-contentful-paint', [{ startTime: 1800 }]);
  hide(s);
  const lcp = s.posted[0].body.p_rows.find(r => r.metric === 'LCP');
  assert.strictEqual(lcp.route, 'for_you');
});

test('rum: INP uses the worst interaction (fewer than 50 interactions) and the route stays a name', () => {
  const s = sandbox('rum.js', { rand: 0, loc: { hash: '#w-abc' }, w: 1280 });
  feed(s, 'event', [{ interactionId: 1, duration: 120 }, { interactionId: 2, duration: 300 }, { interactionId: 1, duration: 150 }, { duration: 999 }]);
  hide(s);
  const inp = s.posted[0].body.p_rows.find(r => r.metric === 'INP');
  assert.strictEqual(inp.value, 300); assert.strictEqual(inp.rating, 'needs-improvement'); assert.strictEqual(inp.route, 'w'); assert.strictEqual(inp.device, 'desktop');
});

test('rum: TTFB from the navigation entry; only sent once per visit', () => {
  const s = sandbox('rum.js', { rand: 0, nav2: { responseStart: 950 } });
  hide(s); hide(s); s.winL.pagehide && s.winL.pagehide.forEach(f => f());
  assert.strictEqual(s.posted.length, 1);
  const ttfb = s.posted[0].body.p_rows.find(r => r.metric === 'TTFB');
  assert.strictEqual(ttfb.value, 950); assert.strictEqual(ttfb.rating, 'needs-improvement');
});

test('rum: off without PerformanceObserver, on localhost, with Do Not Track or the preview flag', () => {
  assert.strictEqual(sandbox('rum.js', { rand: 0, noPO: true }).observers.length, 0);
  assert.strictEqual(sandbox('rum.js', { rand: 0, loc: { hostname: 'localhost' } }).observers.length, 0);
  assert.strictEqual(sandbox('rum.js', { rand: 0, nav: { doNotTrack: '1' } }).observers.length, 0);
  assert.strictEqual(sandbox('rum.js', { rand: 0, loc: { search: '?preview=1' } }).observers.length, 0);
});

test('rum: no rows when no metric was measured', () => {
  const s = sandbox('rum.js', { rand: 0 });
  hide(s);
  assert.strictEqual(s.posted.length, 0);
});

test('rum: v1.9.100 reports ads on/off, the app version and the ADS metric', () => {
  const s = sandbox('rum.js', { rand: 0, loc: { hash: '' }, w: 390 });
  s.win.APP_VER = '1.9.100'; s.win.WZ_ADS_ON = 1; s.win.WZ_ADS_T = 4200;
  feed(s, 'paint', [{ name: 'first-contentful-paint', startTime: 1500 }]);
  hide(s);
  const rows = s.posted[0].body.p_rows, by = {}; rows.forEach(r => (by[r.metric] = r));
  assert.deepStrictEqual(by.ADS, { metric: 'ADS', value: 4200, rating: 'needs-improvement', route: 'home', device: 'phone', conn: 'unknown', ads: 'on', ver: '1.9.100', os: 'other', tier: 'unknown' });
  assert.strictEqual(by.FCP.ads, 'on'); assert.strictEqual(by.FCP.ver, '1.9.100');
});

test('rum: a bad app version is never sent, and ads defaults to off', () => {
  const s = sandbox('rum.js', { rand: 0 });
  s.win.APP_VER = '1.9.x<script>';
  feed(s, 'paint', [{ name: 'first-contentful-paint', startTime: 900 }]);
  hide(s);
  const r = s.posted[0].body.p_rows[0];
  assert(!('ver' in r)); assert.strictEqual(r.ads, 'off');
});

let fails = 0;
for (const [n, f] of T) {
  try { f(); console.log('ok   ' + n); }
  catch (e) { fails++; console.log('FAIL ' + n + '\n     ' + (e && e.message)); }
}
console.log(fails ? fails + ' failed' : 'all ' + T.length + ' passed');
process.exit(fails ? 1 : 0);
