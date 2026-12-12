/* Step 8.10 (v1.9.103): the Me pages, FAQ and auto-change sheet are loaded from chunks/me.js with import().
   Checks, from the files themselves (no browser needed):
   1. app.js loads the chunk with import() and the release number, and the chunk exists.
   2. The chunk exports every name that app.js calls, and app.js calls them only through WZME (never as bare names).
   3. The functions that moved out of app.js are no longer defined in it.
   4. render() and sheet() defer their pages until the chunk is loaded.
   5. The service worker precaches the chunk and serves it cache first; the Pages syntax check treats chunks as modules. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..', '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const app = read('app.js'), chunk = read('chunks/me.js'), sw = read('sw.js'), ci = read('.github/workflows/pages.yml');
const EXPORTED = ['FQ', 'settingsBody', 'autoTog', 'autoForm', 'devName'];
const MOVED = ['verTxt', 'EV', 'SRC', 'FQ', 'hapRow', 'settingsBody', 'updRow', 'devName', 'adState', 'autoTog', 'autoForm'];

test('app.js loads chunks/me.js with import() and the release number', () => {
  assert.ok(fs.existsSync(path.join(root, 'chunks', 'me.js')));
  assert.match(app, /import\('\.\/chunks\/me\.js\?v='\+APP_VER\)/);
});

test('the chunk exports the names app.js uses', () => {
  const m = /export\s*\{([^}]*)\}/.exec(chunk);
  assert.ok(m, 'export list not found');
  const names = m[1].split(',').map(s => s.trim());
  for (const n of EXPORTED) assert.ok(names.includes(n), n + ' is not exported');
});

test('app.js calls the chunk only through WZME and never as a bare name', () => {
  for (const n of EXPORTED.filter(n => n !== 'devName')) {
    const bare = new RegExp('(?<![\\w$.])' + n + '\\(');
    assert.ok(!bare.test(app), n + '() is called without WZME. in app.js');
    assert.ok(app.includes('WZME.' + n), 'WZME.' + n + ' is not used in app.js');
  }
  assert.ok(app.includes('WZME.FQ.map('), 'FAQ list must come from WZME.FQ');
  assert.ok(app.includes('WZME.devName()'), 'device name refresh must use WZME.devName');
});

test('the moved definitions are gone from app.js', () => {
  for (const n of MOVED) {
    const def = new RegExp('(^|\\n)\\s*(const|let|var|function)\\s+' + n + '\\b');
    assert.ok(!def.test(app), n + ' is still defined in app.js');
    assert.ok(new RegExp('(^|\\n)\\s*(const|let|var|function)\\s+' + n + '\\b').test(chunk) || n === 'EV' || n === 'SRC' || /const EV=|,SRC=/.test(chunk), n + ' missing from the chunk');
  }
});

test('render() and sheet() wait for the chunk before drawing Me pages or the auto sheet', () => {
  assert.match(app, /if\(meGate\(\)\)return;/);
  assert.match(app, /function meGate\(\)\{[^}]*WZME/);
  assert.match(app, /function sheet\(\)\{[^\n]*s\.type==='auto'&&!WZME\)\{lzMe\(\)/);
});

test('the service worker precaches and caches the chunk', () => {
  assert.match(sw, /CORE=\[[^\]]*'chunks\/me\.js\?v='\+VER/);
  assert.match(sw, /\/chunks\\\/\[\^\/\]\+\\\.js\$\/\.test\(p\)/);
});

test('the Pages syntax check treats chunks as ES modules', () => {
  assert.match(ci, /dist\/chunks\/\*\)[^\n]*chunk-check\.mjs/);
});
