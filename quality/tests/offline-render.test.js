/* Wallzz - offline rendering guard. Run: node quality/tests/offline-render.test.js
   The 'no internet' empty state may only replace the home/popular/categories pages when there is no catalog at all. */
const fs = require('fs'), path = require('path'), assert = require('assert');
const root = path.join(__dirname, '..', '..');
const app = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
const T = [];
T.push(['offline empty state only when there is no catalog', () => {
  assert(/const HTML=\(!navigator\.onLine&&!walls\.length&&\/\^\(home\|popular\|categories\)\$\/\.test\(pg\)\)/.test(app), 'offline check does not look at the catalog');
}]);
T.push(['me page is not replaced by the offline state', () => {
  assert(!/!navigator\.onLine[^;]*'me'/.test(app), 'me page is blocked when offline');
}]);
T.push(['me chunk and share/celebrate chunks are precached for offline use', () => {
  const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
  assert(sw.includes("'chunks/me.js?v='+VER"), 'me.js not in CORE');
  assert(sw.includes("'chunks/share.js?v='+VER") && sw.includes("'chunks/celebrate.js?v='+VER"), 'share/celebrate not in CORE');
}]);
let fails = 0;
for (const [n, f] of T) { try { f(); console.log('ok   ' + n); } catch (e) { fails++; console.log('FAIL ' + n + '\n     ' + e.message); } }
console.log(fails ? fails + ' failed' : 'all ' + T.length + ' passed');
process.exit(fails ? 1 : 0);
