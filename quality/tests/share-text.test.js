/* Wallzz app v1.9.181 - wallpaper share text. Run:  node quality/tests/share-text.test.js
   Format:  "<noun> <category> مناسب موبایل در والز ✨"  then a second line  "<emoji> <link>".
   noun = type (image / video / 24-hour / dual / battery), category = the wallpaper's category, emoji = category, else type. Code is taken from app.js / chunks/share.js. */
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const read = f => fs.readFileSync(path.join(__dirname, '..', '..', f), 'utf8');
const app = read('app.js'), shr = read('chunks/share.js');
const a = app.indexOf('const WSHE={'); assert(a > 0, 'share block not found');
const code = app.slice(a, app.indexOf('const colShareText', a));
const NAMES = { nature: 'طبیعت', space: 'فضا', live: 'زنده', couple: 'دوتایی', car: 'ماشین', _other: 'سایر' };
function text(w, lang) { const sb = { LANG: lang || 'fa', cname: s => NAMES[s], tl: s => (lang === 'en' ? ({ 'طبیعت': 'Nature', 'فضا': 'Space' }[s] || s) : s) };
  vm.createContext(sb); vm.runInContext(code + ';this.t=wallShareText;this.e=wallShareEmoji', sb); return [sb.t(w), sb.e(w)] }
const T = []; const test = (n, f) => T.push([n, f]);
test('the sample: a nature image', () => {
  assert.deepStrictEqual(text({ type: 'img', cat: 'nature' }), ['پس‌زمینه طبیعت مناسب موبایل در والز ✨', '🌄']);
});
test('the type changes the noun, the category the subject and the emoji', () => {
  assert.deepStrictEqual(text({ type: 'video', cat: 'space' }), ['والپیپر زنده فضا مناسب موبایل در والز ✨', '🌌']);
  assert.strictEqual(text({ type: '24h', cat: 'nature' })[0], 'پس‌زمینه ۲۴ ساعته طبیعت مناسب موبایل در والز ✨');
  assert.strictEqual(text({ type: 'battery', cat: 'car' })[0], 'پس‌زمینه باتری‌نما ماشین مناسب موبایل در والز ✨');
});
test('a category that repeats the noun is left out (no "زنده زنده", no "دوتایی دوتایی")', () => {
  assert.strictEqual(text({ type: 'video', cat: 'live' })[0], 'والپیپر زنده مناسب موبایل در والز ✨');
  assert.strictEqual(text({ type: 'dual', cat: 'couple' })[0], 'پس‌زمینه دوتایی مناسب موبایل در والز ✨');
});
test('unknown / "other" category: no subject, emoji from the type; unknown type behaves as image', () => {
  assert.deepStrictEqual(text({ type: 'video', cat: '_other' }), ['والپیپر زنده مناسب موبایل در والز ✨', '🎬']);
  assert.deepStrictEqual(text({ type: 'img', cat: 'my-new-cat' }), ['پس‌زمینه مناسب موبایل در والز ✨', '🖼️']);
  assert.strictEqual(text({ type: 'zzz', cat: 'nature' })[0], 'پس‌زمینه طبیعت مناسب موبایل در والز ✨');
});
test('English app: category name comes through tl()', () => {
  assert.strictEqual(text({ type: 'img', cat: 'nature' }, 'en')[0], 'Nature background for mobile on Wallzz ✨');
  assert.strictEqual(text({ type: 'video', cat: 'space' }, 'en')[0], 'Space live wallpaper for mobile on Wallzz ✨');
});
test('the shared message is: text, new line, emoji + link', async () => {
  let got = null; const sb = { PLAT: { ios: false, android: true }, window: { isSecureContext: true }, $: () => null,
    navigator: { share: async d => { got = d }, canShare: () => true }, document: { createElement: () => ({}) }, ic: () => '', copyText: async () => true, toast() {} };
  vm.createContext(sb); vm.runInContext(shr.replace(/export\s*\{[^}]*\};?/, '') + ';this.shareAny=shareAny', sb);
  await sb.shareAny({ title: 'x · Wallzz', text: 'پس‌زمینه طبیعت مناسب موبایل در والز ✨', url: 'https://wallzz.ir/w/wmxmh7asum85/', pre: '🌄' });
  assert.strictEqual(got.text, 'پس‌زمینه طبیعت مناسب موبایل در والز ✨\n🌄 https://wallzz.ir/w/wmxmh7asum85/');
  got = null; await sb.shareAny({ title: 't', text: 'hi', url: 'https://wallzz.ir/w/a/' });
  assert.strictEqual(got.text, 'hi\nhttps://wallzz.ir/w/a/', 'without pre the old layout is unchanged (collections)');
});
(async () => { let bad = 0; for (const [n, f] of T) { try { await f(); console.log('ok   ' + n); } catch (e) { bad++; console.log('FAIL ' + n + '\n     ' + e.message); } }
  console.log(bad ? bad + ' failed' : 'all ' + T.length + ' passed'); process.exit(bad ? 1 : 0) })();
