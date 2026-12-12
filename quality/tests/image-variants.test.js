/* Wallzz - image sizes (v1.9.101). Run:  node quality/tests/image-variants.test.js
   Runs the real helper code taken from app.js (imgAttrs, bigUrl, vUrl) in a small sandbox, then checks the places that must use it:
   grid and viewer cards, warm(), and that sharing / saving read the full image and not the 360 px thumbnail. */
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const root = path.join(__dirname, '..', '..');
const app = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
const admin = fs.readFileSync(path.join(root, 'admin.html'), 'utf8');
const wallpaperTools = fs.readFileSync(path.join(root, 'chunks', 'wallpaper-tools.js'), 'utf8');
const sharingTools = fs.readFileSync(path.join(root, 'chunks', 'share.js'), 'utf8');
const T = []; const test = (n, f) => T.push([n, f]);

const a = app.indexOf('const VAR_RE='), b = app.indexOf('const fullUrl=');
assert(a > 0 && b > a, 'helper block not found in app.js');
const code = app.slice(a, app.indexOf('\n', b)) + '\n;({imgAttrs,bigUrl,vUrl,hasVar,fullUrl})';
function box(src, o) {
  o = o || {};
  const sb = { window: { innerWidth: o.w || 390, devicePixelRatio: o.dpr || 3 }, esc: s => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;'), art: () => src };
  sb.window.window = sb.window;
  vm.createContext(sb);
  return vm.runInContext(code, sb);
}
const S = 'https://x.supabase.co/storage/v1/object/public/wallpapers/w1abc/thumb-lq3k9-w360.webp';

test('grid card: 360 and 720 wide, src is the 360 one', () => {
  const r = box(S).imgAttrs({}, 0);
  assert(r.includes('src="' + S + '"'));
  assert(r.includes('srcset="' + S + ' 360w, ' + S.replace('-w360', '-w720') + ' 720w"'));
  assert(/sizes="\(min-width:720px\) 25vw, 46vw"/.test(r));
});
test('viewer card: 720 and 1080 wide, sizes 92vw', () => {
  const r = box(S).imgAttrs({}, 1);
  assert(r.includes('src="' + S.replace('-w360', '-w720') + '"'));
  assert(r.includes(S.replace('-w360', '-w1080') + ' 1080w'));
  assert(r.includes('sizes="92vw"'));
});
test('a query string after the name is kept on every size', () => {
  const r = box(S + '?t=5').imgAttrs({}, 0);
  assert(r.includes('-w720.webp?t=5 720w'));
});
test('an old .jpg thumbnail, the full image and the built-in art get a plain src (no srcset, nothing invented)', () => {
  for (const u of ['https://x/thumb-1.jpg', 'media/w1/cover.jpg', 'data:image/svg+xml,%3Csvg%3E', 'thumbs/a-w720.webp'])
    assert.strictEqual(box(u).imgAttrs({}, 0), ' src="' + u + '"', u);
});
test('only the exact -w360.webp ending is a marker', () => {
  const h = box(S).hasVar;
  assert(h(S) && h(S + '?v=1'));
  assert(!h('https://x/a-w360.jpg') && !h('https://x/a-w3600.webp') && !h('') && !h(null));
});
test('warm() preloads the file the browser will pick: 1080 on a 3x phone, 720 on a 1x screen', () => {
  assert(box(S, { w: 390, dpr: 3 }).bigUrl({}).endsWith('-w1080.webp'));
  assert(box(S, { w: 390, dpr: 1 }).bigUrl({}).endsWith('-w720.webp'));
  assert.strictEqual(box('https://x/t.jpg').bigUrl({}), 'https://x/t.jpg');
});
test('fullUrl is the full image when there is one', () => {
  const f = box(S).fullUrl;
  assert.strictEqual(f({ full: 'https://x/main.jpg' }), 'https://x/main.jpg');
  assert.strictEqual(f({}), S);
});
test('app.js uses the helpers where the pictures are drawn', () => {
  assert(app.includes('function face(w,live,big)'));
  assert(app.includes('${Q.a}${imgAttrs(w,big,Q.d)}>'), 'card images take their loading attributes from the policy (IMGP.take)');
  assert(app.includes('face(x,0,1)'), 'viewer cards ask for the big size');
  assert(app.includes('[bigUrl(w),M.day'), 'warm() preloads the viewer size');
});
test('sharing and saving read the full image with CORS from their lazy modules, never art(w)', () => {
  assert(/async function wallFile\(wallpaper\)\s*\{[\s\S]*?image\.crossOrigin = 'anonymous';[\s\S]*?image\.src = fullUrl\(wallpaper\)/.test(wallpaperTools));
  assert(/async function prepareShare\(w\)[\s\S]*?im\.crossOrigin = 'anonymous';[\s\S]*?im\.src = fullUrl\(w\)/.test(sharingTools));
  assert(/im\.crossOrigin = 'anonymous';[\s\S]*?im\.src = fullUrl\(w\);[\s\S]*?canvas\.width = 720/.test(sharingTools));
  assert(/import\('\.\/chunks\/wallpaper-tools\.js\?v='\+APP_VER\)/.test(app));
  assert(/import\('\.\/chunks\/share\.js\?v='\+APP_VER\)/.test(app));
});
test('static export: the app reads thumb from content.js', () => {
  assert(app.includes('if(w.thumb)m.thumb=w.thumb;'));
  assert(admin.includes('thumb-w${n}.webp') && admin.includes('...(th?{thumb:th}:{})'));
});
test('admin: three WebP sizes, siblings uploaded before the 360 one, old sizes removed, old thumbnails converted once', () => {
  assert(admin.includes('const WIDTHS=[360,720,1080]'));
  const i = admin.indexOf("base+'-w720.webp'"), j = admin.indexOf("base+'-w1080.webp'"), k = admin.indexOf("base+'-w360.webp'");
  assert(i > 0 && j > i && k > j, 'w360 (the marker) is uploaded last, so a failed upload never leaves a marker without siblings');
  assert(admin.includes("ot.replace('-w360.webp','-w720.webp'),ot.replace('-w360.webp','-w1080.webp')"));
  assert(admin.includes('legacyThumb(w)&&CAN_WEBP?{img:1}:{}'));
  assert(admin.includes("isVarThumb(w.thumb)?'image/webp':'image/jpeg'"));
  assert(admin.includes("else w.thumb=await CL.upload('wallpapers',`${w.id}/thumb-${stamp}.jpg`"), 'a browser that cannot write WebP still gets the old thumbnail');
});
test('storage bucket already allows image/webp and the media role is unchanged (no SQL to run)', () => {
  const sql = fs.readFileSync(path.join(root, 'supabase', 'schema.sql'), 'utf8');
  assert(sql.includes("array['image/jpeg','image/png','image/webp'"));
  assert(sql.includes("role in ('main','thumb','video','poster','day','night','lock','home')"));
});
test('service worker keeps the bigger set of image files', () => {
  assert(/IMG_MAX=400/.test(fs.readFileSync(path.join(root, 'sw.js'), 'utf8')));
});

(async () => {
  let fails = 0;
  for (const [n, f] of T) { try { await f(); console.log('ok   ' + n); } catch (e) { fails++; console.log('FAIL ' + n + '\n     ' + e.message); } }
  console.log(fails ? fails + ' failed' : 'all ' + T.length + ' passed');
  process.exit(fails ? 1 : 0);
})();
