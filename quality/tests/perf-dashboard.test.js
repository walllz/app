/* Wallzz - tests for the v1.9.129 additions to rum.js (OS, device tier, image and page trend metrics). No browser.
   Run:  node quality/tests/perf-dashboard.test.js */
const fs = require('fs'), vm = require('vm'), path = require('path'), assert = require('assert');
const root = path.join(__dirname, '..', '..');
const src = fs.readFileSync(path.join(root, 'rum.js'), 'utf8');

function run(o) {
  o = o || {};
  const posted = [], docL = {}, winL = {}, handlers = {};
  class PO { constructor(cb) { this.cb = cb; this.cbs = handlers; } observe(opt) { (handlers[opt.type] = handlers[opt.type] || []).push(this.cb); } }
  const doc = { hidden: false, visibilityState: 'visible', tagName: 'HTML',
    addEventListener(t, f) { (docL[t] = docL[t] || []).push(f); },
    querySelectorAll: (q) => Array.from({ length: o.cards === undefined ? 0 : o.cards }) };
  const win = { WALLS_CLOUD: { url: 'https://abc.supabase.co', anonKey: 'sb_publishable_x' }, innerWidth: o.w || 390,
    APP_VER: '1.9.129', PerformanceObserver: PO, location: { hostname: 'wallzz.ir', search: '', hash: '#w-x' },
    addEventListener(t, f) { (winL[t] = winL[t] || []).push(f); }, performance: { now: () => 1000 } };
  win.window = win;
  const navigator = Object.assign({ onLine: true, userAgent: '', maxTouchPoints: 0 }, o.nav || {});
  const ctx = vm.createContext({ window: win, location: win.location, document: doc, navigator,
    performance: { getEntriesByType: () => [] },
    fetch: (u, init) => { posted.push(JSON.parse(init.body).p_rows); return Promise.resolve({}); },
    Math: Object.assign(Object.create(Math), { random: () => 0 }), JSON, Object, Number, Array, String, isFinite, Promise });
  vm.runInContext(src, ctx);
  const send = () => { doc.visibilityState = 'hidden'; (docL.visibilitychange || []).forEach(f => f()); };
  const emit = (type, entries) => (handlers[type] || []).forEach(cb => cb({ getEntries: () => entries }));
  return { posted, doc, win, send, emit, docL, winL };
}

const T = [];
const test = (n, f) => T.push([n, f]);

test('os: Android, iPhone, iPad in desktop mode, and other', () => {
  const cases = [
    ['Mozilla/5.0 (Linux; Android 14; Pixel 8) Chrome/120', 0, 'android'],
    ['Mozilla/5.0 (iPhone; CPU iPhone OS 17_2 like Mac OS X)', 5, 'ios'],
    ['Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 5, 'ios'],       // iPadOS desktop mode
    ['Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 0, 'other'],     // real Mac
    ['Mozilla/5.0 (Windows NT 10.0)', 0, 'other'],
  ];
  for (const [ua, tp, want] of cases) {
    const s = run({ nav: { userAgent: ua, maxTouchPoints: tp } });
    s.emit('largest-contentful-paint', [{ startTime: 1200 }]); s.send();
    assert.strictEqual(s.posted[0][0].os, want, ua);
  }
});

test('tier: weak on low memory, few cores or a slow connection; strong when well equipped; unknown with no data', () => {
  const tierOf = (nav) => { const s = run({ nav }); s.emit('largest-contentful-paint', [{ startTime: 1 }]); s.send(); return s.posted[0][0].tier; };
  assert.strictEqual(tierOf({ deviceMemory: 2, hardwareConcurrency: 8 }), 'weak');
  assert.strictEqual(tierOf({ deviceMemory: 8, hardwareConcurrency: 2 }), 'weak');
  assert.strictEqual(tierOf({ deviceMemory: 8, hardwareConcurrency: 8, connection: { effectiveType: '3g' } }), 'weak');
  assert.strictEqual(tierOf({ deviceMemory: 8, hardwareConcurrency: 8 }), 'strong');
  assert.strictEqual(tierOf({ deviceMemory: 4, hardwareConcurrency: 8 }), 'medium');
  assert.strictEqual(tierOf({ hardwareConcurrency: 6, connection: { effectiveType: '4g' } }), 'strong'); // iOS: no deviceMemory
  assert.strictEqual(tierOf({ connection: { effectiveType: '4g' } }), 'unknown');                       // no memory or cores: no guess
});

test('trend metrics: rating is null, values are sent, and the image rate counts only measurable images', () => {
  const s = run({ cards: 14 });
  s.emit('resource', [
    { initiatorType: 'img', duration: 120, transferSize: 0, decodedBodySize: 5000 },   // cache hit
    { initiatorType: 'img', duration: 300, transferSize: 4000, decodedBodySize: 4000 }, // network
    { initiatorType: 'img', duration: 90, transferSize: 0, decodedBodySize: 0 },        // cross-origin, unmeasurable: left out
    { initiatorType: 'script', duration: 50, transferSize: 0, decodedBodySize: 900 },   // not an image
  ]);
  s.send();
  const rows = s.posted[0];
  const by = Object.fromEntries(rows.map(r => [r.metric, r]));
  assert.strictEqual(by.IMG_LOAD.value, 120);            // median of 90, 120, 300: duration is known even for cross-origin images
  assert.strictEqual(by.IMG_LOAD.rating, null);
  assert.strictEqual(by.IMG_CACHE.value, 50);            // 1 hit of 2 measurable
  assert.strictEqual(by.DOM_CARDS.value, 14);
  assert.strictEqual(by.DOM_CARDS.rating, null);
});

test('pre-scroll: images that loaded before the first scroll are counted, later ones are not', () => {
  const s = run({});
  s.docL.load.forEach(f => f({ target: { tagName: 'IMG', decode: undefined } }));
  s.docL.load.forEach(f => f({ target: { tagName: 'IMG', decode: undefined } }));
  s.winL.scroll.forEach(f => f());
  s.docL.load.forEach(f => f({ target: { tagName: 'IMG', decode: undefined } }));
  s.docL.load.forEach(f => f({ target: { tagName: 'DIV' } }));
  s.emit('largest-contentful-paint', [{ startTime: 1 }]);
  s.send();
  const pre = s.posted[0].find(r => r.metric === 'IMG_PRESCROLL');
  assert.strictEqual(pre.value, 2);
});

test('no image or card data: no trend rows are invented', () => {
  const s = run({ cards: 0 });
  s.emit('largest-contentful-paint', [{ startTime: 500 }]);
  s.send();
  const metrics = s.posted[0].map(r => r.metric);
  assert.deepStrictEqual(metrics, ['LCP', 'DOM_CARDS']);   // cards counted (0 is data); no image metric without image data
  assert.ok(!metrics.some(m => m.startsWith('IMG_')));
});

let failed = 0;
for (const [n, f] of T) {
  try { f(); console.log('ok   ' + n); }
  catch (e) { failed++; console.log('FAIL ' + n + '\n     ' + e.message.split('\n')[0]); }
}
console.log(failed ? failed + ' failed' : 'all ' + T.length + ' passed');
process.exitCode = failed ? 1 : 0;
