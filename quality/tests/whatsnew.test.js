/* Wallzz - "what's new" sheet. Run:  node quality/tests/whatsnew.test.js
   Rule: every release that changes the app gets a WHATS entry; the current VER must have one, otherwise the sheet
   never shows after an update. Also checks the version order used to show every skipped release. */
const fs = require('fs'), path = require('path'), assert = require('assert');
const root = path.join(__dirname, '..', '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const app = read('app.js'), sw = read('sw.js');
const VER = (sw.match(/const VER='([0-9.]+)'/) || [])[1];
const block = app.slice(app.indexOf('const WHATS={'), app.indexOf('};', app.indexOf('const WHATS={')) + 1);
const WHATS = new Function(block.replace('const WHATS=', 'return '))();
const vcmp = eval('(' + app.match(/const vcmp=(\(a,b\)=>\{[^\n]*\})/)[1] + ')');
const T = [];
T.push(['current release has a what\'s-new entry', () => assert(WHATS[VER] && WHATS[VER].length, 'no WHATS entry for ' + VER)]);
T.push(['entries are in version order and non-empty', () => {
  const k = Object.keys(WHATS); const s = [...k].sort(vcmp);
  assert.deepStrictEqual(k, s); k.forEach(x => assert(WHATS[x].length, x + ' is empty'));
}]);
T.push(['skipped releases are all listed', () => {
  const items = Object.keys(WHATS).filter(k => vcmp(k, '1.9.113') > 0 && vcmp(k, VER) <= 0);
  assert(items.length >= 2, 'expected several releases after 1.9.113');
}]);
let fails = 0;
for (const [n, f] of T) { try { f(); console.log('ok   ' + n); } catch (e) { fails++; console.log('FAIL ' + n + '\n     ' + e.message); } }
console.log(fails ? fails + ' failed' : 'all ' + T.length + ' passed (VER ' + VER + ')');
process.exit(fails ? 1 : 0);
