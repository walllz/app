/* Wallzz admin v2.45.1 - cropping must not lower the quality score by itself. Run:  node quality/tests/crop-score.test.js
   The score belongs to the ORIGINAL upload (w.qo); the crop works on the smaller stored copy, so cropMeta() scales the recorded
   measurement by the part that is kept. Code is taken from admin.html and run in a small sandbox. */
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const admin = fs.readFileSync(path.join(__dirname, '..', '..', 'admin.html'), 'utf8');
const grab = (from, to) => { const a = admin.indexOf(from); assert(a >= 0, from); const b = admin.indexOf(to, a); assert(b > a, to); return admin.slice(a, b); };
const code = grab('const QTIER=', 'const QFA=') + grab('function qScore(', 'const qCol=') + grab('function cropMeta(', '\n');
const sb = {}; vm.createContext(sb); vm.runInContext(code + ';this.qScore=qScore;this.cropMeta=cropMeta;', sb);
const T = []; const test = (n, f) => T.push([n, f]);
const src4k = { w: 2160, h: 3840, bytes: 3.5 * 1048576, video: 0 };

test('keeping the whole picture keeps the score', () => {
  const m = sb.cropMeta(src4k, 1, 1, false);
  assert.deepStrictEqual({ w: m.w, h: m.h, bytes: m.bytes }, { w: 2160, h: 3840, bytes: src4k.bytes });
  assert.strictEqual(sb.qScore(m).score, sb.qScore(src4k).score);
});
test('a 9:16 crop of a 9:16 picture keeps the score (before: the 1080 px copy was measured, 4K became FHD)', () => {
  assert.strictEqual(sb.qScore(sb.cropMeta(src4k, 1, 1, false)).tier, '4K');
});
test('a 1:1 crop of the stored copy (1080x1080 of 1080x1920) is judged on the original pixels', () => {
  const m = sb.cropMeta(src4k, 1, 1080 / 1920, false);
  assert.strictEqual(m.w, 2160); assert.strictEqual(m.h, 2160);
  assert.strictEqual(sb.qScore(m).tier, '4K');
});
test('bytes follow the kept area, so the compression note does not change by itself', () => {
  const m = sb.cropMeta(src4k, 0.5, 0.5, false);
  assert.strictEqual(m.bytes, Math.round(src4k.bytes / 4));
  const d = x => x.bytes / (x.w * x.h);
  assert(Math.abs(d(m) - d(src4k)) / d(src4k) < 0.001);
});
test('a quarter turn swaps width and height of the recorded source', () => {
  const m = sb.cropMeta(src4k, 1, 1, true);
  assert.strictEqual(m.w, 3840); assert.strictEqual(m.h, 2160);
});
test('the old measurement fields (video flag) are kept', () => {
  assert.strictEqual(sb.cropMeta(src4k, 0.5, 1, false).video, 0);
});
test('admin source: crop is encoded once and never re-measured from the copy', () => {
  const apply = grab("if(d.crpC==='1')", "toast('Cropped");
  assert(!apply.includes('mediaMeta('), 'apply must not measure the cropped copy');
  assert(apply.includes('cropMeta('));
  assert(grab('async function cropTransform', 'function cropMeta').includes("'image/png'"), 'rotate/flip steps are lossless');
});
let bad = 0; for (const [n, f] of T) { try { f(); console.log('ok   ' + n); } catch (e) { bad++; console.log('FAIL ' + n + '\n     ' + e.message); } }
process.exit(bad ? 1 : 0);
