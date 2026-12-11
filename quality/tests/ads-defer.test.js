/* Wallzz - the ad network script waits (v1.9.100). Run:  node quality/tests/ads-defer.test.js
   Runs the real gate code taken from app.js in a small sandbox, plus static checks that no other path starts the script early. */
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const app = fs.readFileSync(path.join(__dirname, '..', '..', 'app.js'), 'utf8');
const T = []; const test = (n, f) => T.push([n, f]);

const a = app.indexOf('const AD_WAIT='), b = app.indexOf('const runAll=');
assert(a > 0 && b > a, 'gate code not found in app.js');
const code = app.slice(a, b) + '\n;({adGate,open:()=>gOpen,AD_WAIT})';

function box(o) {
  o = o || {};
  const timers = [], listeners = {};
  const sb = {
    document: { readyState: o.ready || 'loading' },
    addEventListener: (n, f) => { (listeners[n] = listeners[n] || []).push(f); },
    removeEventListener: (n, f) => { listeners[n] = (listeners[n] || []).filter(x => x !== f); },
    setTimeout: (f, ms) => { timers.push({ f, ms }); return timers.length; }
  };
  if (o.ric) sb.requestIdleCallback = f => { timers.push({ f, ms: 'idle' }); };
  sb.window = sb; sb.addEventListener.bind(sb);
  vm.createContext(sb);
  const g = vm.runInContext(code, sb);
  return { g, timers, fire: (n) => (listeners[n] || []).slice().forEach(f => f()), listeners };
}
const flush = async () => { for (let i = 0; i < 5; i++) await Promise.resolve(); };

test('the gate is closed until something happens', async () => {
  const s = box(); s.g.adGate(); await flush();
  assert.strictEqual(s.g.open(), 0);
});
test('a visitor who only looks: opens AD_WAIT ms after the load event, never before', async () => {
  const s = box(); const p = s.g.adGate(); s.fire('load');
  const t = s.timers.find(x => x.ms === s.g.AD_WAIT); assert(t, 'timer of AD_WAIT ms after load');
  assert.strictEqual(s.g.open(), 0);
  t.f(); await flush();                       // no requestIdleCallback here: a 300 ms fallback timer
  s.timers.find(x => x.ms === 300).f(); await p;
  assert.strictEqual(s.g.open(), 1);
});
test('the first interaction opens it, through an idle callback and not inside the tap', async () => {
  const s = box({ ric: true }); const p = s.g.adGate();
  s.fire('pointerdown');
  assert.strictEqual(s.g.open(), 0, 'not opened inside the event');
  s.timers.find(x => x.ms === 'idle').f(); await p;
  assert.strictEqual(s.g.open(), 1);
  assert.strictEqual((s.listeners.pointerdown || []).length, 0, 'listeners removed');
  assert.strictEqual((s.listeners.scroll || []).length, 0);
});
test('already-loaded page: the wait starts at once', () => {
  const s = box({ ready: 'complete' }); s.g.adGate();
  assert(s.timers.some(x => x.ms === s.g.AD_WAIT));
});
test('static: load() goes through the gate, again() waits for it, runAll reports ADS', () => {
  assert(app.includes('const load=()=>pr||(pr=adGate().then(runAll));'));
  assert(/const again=\(\)=>\{if\(!gOpen\)return;/.test(app));
  assert(app.includes('window.WZ_ADS_T=Math.round(performance.now())'));
  assert(app.includes('window.WZ_ADS_ON=1'));
  const direct = app.match(/pr=runAll\(\)/g) || [];
  assert.strictEqual(direct.length, 1, 'runAll() is started directly only inside again() (after the gate is open)');
});

(async () => {
  let fails = 0;
  for (const [n, f] of T) { try { await f(); console.log('ok   ' + n); } catch (e) { fails++; console.log('FAIL ' + n + '\n     ' + e.message); } }
  console.log(fails ? fails + ' failed' : 'all ' + T.length + ' passed');
  process.exit(fails ? 1 : 0);
})();
