/* Wallzz - the service worker must install when optional files are missing. Run:  node quality/tests/sw-install-soft.test.js
   Runs sw.js in a stub worker: data/catalog.json, cloud-config.js and supabase-lite.js answer 404. The install has to succeed (shell cached);
   a missing shell file (app.js) has to make it fail (the old version keeps running). */
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const src = fs.readFileSync(path.join(__dirname, '..', '..', 'sw.js'), 'utf8');
async function runInstall(missing) {
  const handlers = {}, store = {};
  const cache = n => store[n] || (store[n] = { m: new Map(),
    async addAll(rs) { for (const r of rs) { const u = r.url || r; const f = u.split('?')[0]; if (missing.some(x => f.endsWith(x))) throw new Error('404 ' + u); this.m.set(u, 1); } },
    async add(r) { const u = r.url || r; const f = u.split('?')[0]; if (missing.some(x => f.endsWith(x))) throw new Error('404 ' + u); this.m.set(u, 1); },
    async match(r) { const u = r.url || r; return this.m.has(u) ? { clone() { return this }, headers: { get() { return '' } } } : undefined; },
    async put(k) { this.m.set(k.url || k, 1); }, async keys() { return [...this.m.keys()].map(url => ({ url })); }, async delete(k) { return this.m.delete(k) } });
  const ctx = { console, URL, Request: class { constructor(u) { this.url = String(u) } }, Response: class { constructor(b) { this.b = b } },
    setTimeout: (f) => { f(); return 0 }, clearTimeout() {}, Promise, JSON, Date, Math, Set, Map, Array, Object, String, Number, RegExp, Error,
    importScripts() { throw new Error('none') }, fetch: async () => { throw new Error('offline') },
    caches: { open: async n => cache(n), match: async () => undefined, keys: async () => Object.keys(store), delete: async () => true },
    self: null, location: { href: 'https://x.test/sw.js' } };
  ctx.self = Object.assign(ctx, { registration: { scope: 'https://x.test/', navigationPreload: { enable: async () => {} } }, skipWaiting: async () => {}, clients: { claim: async () => {}, matchAll: async () => [] },
    addEventListener: (n, f) => { handlers[n] = f }, indexedDB: undefined, navigator: {} });
  vm.createContext(ctx); vm.runInContext(src, ctx);
  let p; handlers.install({ waitUntil: x => { p = x } }); await p; return store;
}
(async () => {
  let fails = 0; const t = async (n, f) => { try { await f(); console.log('ok   ' + n) } catch (e) { fails++; console.log('FAIL ' + n + '\n     ' + e.message) } };
  await t('installs when data/catalog.json, cloud-config.js and supabase-lite.js are missing', async () => {
    const s = await runInstall(['data/catalog.json', 'cloud-config.js', 'supabase-lite.js']);
    const k = Object.keys(s).find(n => /^walls-1\./.test(n)); assert(k, 'no shell cache'); assert([...s[k].m.keys()].some(u => /app\.js/.test(u)), 'app.js not cached');
  });
  await t('still fails when a shell file (app.js) is missing', async () => {
    let failed = false; try { await runInstall(['app.js']) } catch (e) { failed = true } assert(failed, 'install should reject');
  });
  console.log(fails ? fails + ' failed' : 'all 2 passed'); process.exit(fails ? 1 : 0);
})();
