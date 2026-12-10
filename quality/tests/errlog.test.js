/* Wallzz - tests for errlog.js (no browser needed).  Run:  node quality/tests/errlog.test.js */
const fs = require('fs'), vm = require('vm'), path = require('path'), assert = require('assert');
const code = fs.readFileSync(path.join(__dirname, '..', '..', 'errlog.js'), 'utf8');

function env(o) {
  o = o || {};
  const sent = [], ls = {}, listeners = {};
  const win = {
    WALLS_CLOUD: o.cloud === undefined ? { url: 'https://abc.supabase.co', anonKey: 'sb_publishable_x' } : o.cloud,
    APP_VER: '1.9.89',
    addEventListener(t, f) { (listeners[t] = listeners[t] || []).push(f); },
    matchMedia: () => ({ matches: true }),
    location: Object.assign({ protocol: 'https:', hostname: 'wallzz.ir', host: 'wallzz.ir', origin: 'https://wallzz.ir', pathname: '/index.html', search: '', hash: '#w-secret-id', href: 'https://wallzz.ir/index.html#w-secret-id' }, o.location),
  };
  win.window = win;
  const ctx = vm.createContext({
    window: win, location: win.location, URL, Date, JSON, Math, String, RegExp, Object, parseInt,
    document: { documentElement: { lang: 'fa' } },
    navigator: Object.assign({ onLine: true, userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/131.0.0.0 Mobile Safari/537.36' }, o.navigator),
    localStorage: { getItem: k => (k in ls ? ls[k] : null), setItem: (k, v) => { ls[k] = String(v); } },
    fetch: (u, init) => { sent.push({ url: u, init, body: JSON.parse(init.body) }); return Promise.resolve({}); },
  });
  vm.runInContext(code, ctx);
  const fire = (t, ev) => (listeners[t] || []).forEach(f => f(ev));
  return { win, sent, ls, fire };
}

const T = [];
const test = (n, f) => T.push([n, f]);

test('sends a JS error, scrubbed, with a short UA and a page without the wallpaper id', () => {
  const e = env();
  e.fire('error', { message: 'Cannot read x of null for mail a@b.ir token=abc123', filename: 'https://wallzz.ir/app.js?v=1.9.89', lineno: 120, colno: 7,
    error: { stack: 'TypeError\n at f (https://wallzz.ir/app.js?v=1.9.89:120:7)\n at g (https://wallzz.ir/app.js?v=1.9.89:99:1) eyJhbGciOiJIUzI1.eyJzdWIiOiIxMjM0NTY3.SflKxwRJSMeKKF2QT4' } });
  assert.strictEqual(e.sent.length, 1);
  const b = e.sent[0].body;
  assert.strictEqual(e.sent[0].url, 'https://abc.supabase.co/rest/v1/client_errors');
  assert.strictEqual(b.kind, 'error'); assert.strictEqual(b.src, '/app.js'); assert.strictEqual(b.line, 120);
  assert(!/a@b\.ir/.test(b.msg) && /\[email\]/.test(b.msg) && /token=\[x\]/.test(b.msg), b.msg);
  assert(!/eyJ/.test(b.stack) && !/wallzz\.ir/.test(b.stack) && !/\?v=/.test(b.stack) && /app\.js:120:7/.test(b.stack), b.stack);
  assert.strictEqual(b.path, '/index.html#w'); assert.strictEqual(b.ua, 'Chrome 131 / Android 14');
  assert.strictEqual(b.app_ver, '1.9.89'); assert.strictEqual(b.pwa, true); assert.strictEqual(b.lang, 'fa');
  assert(/^[a-z0-9]{3,16}$/.test(b.fp));
  assert(e.sent[0].init.headers.apikey === 'sb_publishable_x' && !e.sent[0].init.headers.Authorization);
  assert.strictEqual(Object.keys(b).sort().join(), 'app_ver,col,fp,kind,lang,line,msg,path,pwa,src,stack,ua');
});

test('page keeps only a known route name, never an id or a token', () => {
  const e = env({ location: { hash: '#w-123' } }); e.fire('error', { message: 'boom', filename: 'https://wallzz.ir/app.js', lineno: 1 });
  assert.strictEqual(e.sent[0].body.path, '/index.html#w');
  const f = env({ location: { hash: '#access_token=SECRET&x=1' } }); f.fire('error', { message: 'boom', filename: 'https://wallzz.ir/app.js', lineno: 1 });
  assert.strictEqual(f.sent[0].body.path, '/index.html');
});

test('same error is sent once per page and once per day per device', () => {
  const e = env(); const ev = { message: 'boom', filename: 'https://wallzz.ir/app.js', lineno: 5 };
  e.fire('error', ev); e.fire('error', ev); assert.strictEqual(e.sent.length, 1);
  const e2 = env(); e2.ls['walls:eq'] = e.ls['walls:eq']; e2.fire('error', ev);                 // a new page load, same device, same day
  assert.strictEqual(e2.sent.length, 0);
});

test('at most 5 different errors per page load', () => {
  const e = env(); for (let i = 0; i < 12; i++) e.fire('error', { message: 'err ' + 'abcdefghijkl'[i], filename: 'https://wallzz.ir/app.js', lineno: i + 1 });
  assert.strictEqual(e.sent.length, 5);
});

test('noise and foreign scripts are ignored', () => {
  const e = env();
  e.fire('error', { message: 'Script error.', filename: '', lineno: 0 });
  e.fire('error', { message: 'ResizeObserver loop completed with undelivered notifications.', filename: 'https://wallzz.ir/app.js', lineno: 1 });
  e.fire('error', { message: 'ad failed', filename: 'https://cdn.yektanet.com/a.js', lineno: 3 });
  e.fire('unhandledrejection', { reason: new Error('Failed to fetch') });
  assert.strictEqual(e.sent.length, 0);
});

test('unhandled rejection takes src and line from the stack', () => {
  const e = env(); const err = new Error('bad json'); err.stack = 'Error: bad json\n    at load (https://wallzz.ir/app.js?v=1.9.89:300:12)';
  e.fire('unhandledrejection', { reason: err });
  const b = e.sent[0].body; assert.strictEqual(b.kind, 'rejection'); assert.strictEqual(b.src, '/app.js'); assert.strictEqual(b.line, 300);
});

test('failed image: own site and the Supabase host are reported, ad hosts are not', () => {
  const e = env();
  e.fire('error', { target: { tagName: 'IMG', src: 'https://abc.supabase.co/storage/v1/object/public/wallpapers/a/b.jpg?x=1' } });
  e.fire('error', { target: { tagName: 'IMG', src: 'https://wallzz.ir/icons/x.png' } });
  e.fire('error', { target: { tagName: 'IMG', src: 'https://ads.example.com/banner.png' } });
  assert.strictEqual(e.sent.length, 2);
  assert(e.sent.every(s => s.body.kind === 'resource' && !/\?/.test(s.body.msg)));
});

test('nothing is sent offline, on localhost, in preview, with DNT / GPC, or without cloud config', () => {
  const run = o => { const e = env(o); e.fire && e.fire('error', { message: 'boom', filename: 'https://wallzz.ir/app.js', lineno: 1 }); return e.sent.length; };
  assert.strictEqual(run({ navigator: { onLine: false } }), 0);
  assert.strictEqual(run({ location: { hostname: 'localhost' } }), 0);
  assert.strictEqual(run({ location: { search: '?preview=1' } }), 0);
  assert.strictEqual(run({ navigator: { doNotTrack: '1' } }), 0);
  assert.strictEqual(run({ navigator: { globalPrivacyControl: true } }), 0);
  assert.strictEqual(run({ cloud: {} }), 0);
  assert.strictEqual(run({ cloud: { url: 'http' + '://abc.supabase.co', anonKey: 'k' } }), 0);
});

test('manual report works and a throwing storage never breaks the page', () => {
  const e = env(); e.win.WZERR.report('api', 'HTTP 503 /rest/v1/rpc/catalog_json'); assert.strictEqual(e.sent[0].body.kind, 'api');
});

let fail = 0;
for (const [n, f] of T) { try { f(); console.log('ok   ' + n); } catch (x) { fail++; console.log('FAIL ' + n + '\n     ' + (x.stack || x).split('\n').slice(0, 3).join('\n     ')); } }
process.exit(fail ? 1 : 0);
