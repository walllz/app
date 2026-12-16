/* Wallzz - image sizes (v1.9.101). Run:  node quality/tests/image-variants.test.js
   Runs the real helper code taken from app.js (imgAttrs, bigUrl, vUrl) in a small sandbox, then checks the places that must use it:
   grid and viewer cards, warm(), and that sharing / saving read the full image and not the 360 px thumbnail. */
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const root = path.join(__dirname, '..', '..');
const app = (['services/catalog-source.js','services/image-loader.js','app.js','chunks/share.js'].map(f=>fs.readFileSync(path.join(root,f),'utf8')).join('\n'));
const admin = fs.readFileSync(path.join(root, 'admin.html'), 'utf8');
const T = []; const test = (n, f) => T.push([n, f]);

const a = app.indexOf('const VAR_RE='), b = app.indexOf('const fullUrl=');
assert(a > 0 && b > a, 'helper block not found in app.js');
/* the helpers are split: VAR_RE/hasVar/vUrl and IMGP live in services/image-loader.js (IMGP is followed by DOM code, so it is skipped),
   imgAttrs..fullUrl stay in app.js */
const imgpAt = app.indexOf('const IMGP={'), attrsAt = app.indexOf('function imgAttrs('), fullAt = app.indexOf('\n', b);
const code = app.slice(a, imgpAt) + app.slice(attrsAt, fullAt) + '\n;({imgAttrs,bigUrl,vUrl,hasVar,fullUrl})';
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
test('saving the wallpaper reads the ORIGINAL file (fetch, CORS), never art(w) and never a canvas re-draw', () => {
  assert(/async function origFile\(w\)\{const u=fullUrl\(w\),r=await fetch\(u,\{mode:'cors'/.test(app));
  const dl = app.slice(app.indexOf('async function dl(w,msg)'), app.indexOf('async function dl(w,msg)') + 900);
  assert(dl.includes('await origFile(w)') && dl.includes("a.download='wallzz-'+w.id+'.'+o.ext"), 'dl() saves the original with its own extension');
  assert(!/dl\(w,msg\)[\s\S]{0,700}createElement\('canvas'\)/.test(dl), 'dl() must not re-draw the image');
  assert(/async function wallFile\(w\)\{const o=await origFile\(w\)/.test(app));
});
test('sharing sends the link only: no image file is attached (v1.9.228)', () => {
  const sh = fs.readFileSync(path.join(root, 'chunks/share.js'), 'utf8'), a0 = app.indexOf('async function shareWith(');
  assert(!/prepShare|files:\[|o\.file/.test(sh), 'chunks/share.js must not attach the picture');
  assert(a0 > 0 && !/file:|prepShare/.test(app.slice(a0, app.indexOf('\n', a0))), 'shareWith must send the link only');
});
test('static export: the app reads thumb from content.js', () => {
  assert(app.includes('if(w.thumb)m.thumb=w.thumb;'));
  assert(admin.includes('thumb${av}-w${n}.webp') && admin.includes('...(th?{thumb:th}:(w.thumb?{thumb:w.thumb}:{}))'));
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
