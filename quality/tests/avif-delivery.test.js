/* Wallzz - AVIF / WebP / original image delivery (app v1.9.173, admin v2.33.0). Run:  node quality/tests/avif-delivery.test.js
   Three rules, each checked against the real code (taken from the source files and run in a small sandbox):
     1. A browser that decodes AVIF gets AVIF files; every other browser gets the WebP files; a wallpaper without the -av- marker never gets an AVIF address.
     2. A broken AVIF is swapped for its WebP twin before any retry button appears.
     3. Downloading / setting a wallpaper saves the ORIGINAL file (same bytes, same format), never a thumbnail and never a re-drawn canvas.
   Also: the admin writes the AVIF files (marker last), the encoder really produces an AVIF, the storage bucket accepts it, CSP allows WebAssembly on admin only. */
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert'), { pathToFileURL } = require('url');
const root = path.join(__dirname, '..', '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const loader = read('services/image-loader.js'), app = read('app.js'), admin = read('admin.html'), sw = read('sw.js');
const T = []; const test = (n, f) => T.push([n, f]);

const WEBP = 'https://x.supabase.co/storage/v1/object/public/wallpapers/w1/thumb-k3-w360.webp';
const MARKED = 'https://x.supabase.co/storage/v1/object/public/wallpapers/w1/thumb-k3-av-w360.webp';

/* the AVIF block of image-loader.js: from VAR_RE up to the IMGP policy object */
const blockEnd = loader.indexOf('const IMGP={');
assert(blockEnd > 0, 'IMGP not found');
const avifCode = loader.slice(loader.indexOf('const VAR_RE='), blockEnd);

function sandbox({ stored, probe } = {}) {
  const store = {}; if (stored !== undefined) store['wz-avif'] = stored;
  const sb = {
    localStorage: { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } },
    Image: function () { const i = this; setTimeout(() => { if (probe === 'ok') { i.naturalWidth = 16; i.onload && i.onload(); } else if (probe === 'fail') i.onerror && i.onerror(); }, 0); },
  };
  vm.createContext(sb);
  vm.runInContext(avifCode + '\n;this.api={AVIF,vUrl,u360,hasVar,hasAv,avFallback}', sb);
  sb.store = store;
  return sb;
}
const fakeImg = (src, srcset) => { const a = { src, srcset }; return { _a: a, getAttribute: k => a[k] || null, setAttribute: (k, v) => { a[k] = v; } }; };
const tick = () => new Promise(r => setTimeout(r, 5));

test('unknown or no AVIF support: every address is WebP, exactly as before', () => {
  const { api } = sandbox();
  assert.strictEqual(api.AVIF.ok, false);
  assert.strictEqual(api.vUrl(MARKED, 720), MARKED.replace('-w360.webp', '-w720.webp'));
  assert.strictEqual(api.vUrl(WEBP, 1080), WEBP.replace('-w360.webp', '-w1080.webp'));
});
test('AVIF supported: a marked wallpaper gets .avif at 360, 720 and 1080', () => {
  const { api } = sandbox({ stored: '1' });
  assert.strictEqual(api.AVIF.ok, true);
  for (const n of [360, 720, 1080]) assert.strictEqual(api.vUrl(MARKED, n), MARKED.replace('-w360.webp', '-w' + n + '.avif'));
});
test('AVIF supported: a wallpaper WITHOUT the -av- marker never gets an AVIF address', () => {
  const { api } = sandbox({ stored: '1' });
  for (const n of [360, 720, 1080]) assert.strictEqual(api.vUrl(WEBP, n), WEBP.replace('-w360.webp', '-w' + n + '.webp'));
  assert(!api.hasAv(WEBP) && api.hasAv(MARKED) && api.hasAv(MARKED + '?v=2'));
});
test('a query string after the name is kept on the AVIF address', () => {
  const { api } = sandbox({ stored: '1' });
  assert(api.vUrl(MARKED + '?t=5', 720).endsWith('-w720.avif?t=5'));
});
test('the marker keeps working as the WebP thumbnail address (hasVar), old and new names', () => {
  const { api } = sandbox();
  assert(api.hasVar(WEBP) && api.hasVar(MARKED) && !api.hasVar('https://x/a-w360.avif') && !api.hasVar('https://x/a.jpg'));
  assert.strictEqual(api.u360('https://x/a.jpg'), 'https://x/a.jpg');
});
test('the browser probe sets and remembers the answer (yes and no)', async () => {
  const y = sandbox({ probe: 'ok' }); await tick();
  assert.strictEqual(y.api.AVIF.ok, true); assert.strictEqual(y.store['wz-avif'], '1');
  const n = sandbox({ stored: '1', probe: 'fail' }); await tick();
  assert.strictEqual(n.api.AVIF.ok, false); assert.strictEqual(n.store['wz-avif'], '0');
});
test('storage that throws (private mode) does not break the loader', () => {
  const sb = { localStorage: { getItem() { throw new Error('x'); }, setItem() { throw new Error('x'); } }, Image: function () { throw new Error('no Image'); } };
  vm.createContext(sb); vm.runInContext(avifCode + '\n;this.api={AVIF,vUrl}', sb);
  assert.strictEqual(sb.api.AVIF.ok, false);
  assert(sb.api.vUrl(MARKED, 720).endsWith('.webp'));
});
test('a broken AVIF is swapped for its WebP twin once; a WebP is never touched', () => {
  const { api } = sandbox({ stored: '1' });
  const im = fakeImg(api.vUrl(MARKED, 360), api.vUrl(MARKED, 360) + ' 360w, ' + api.vUrl(MARKED, 720) + ' 720w');
  assert.strictEqual(api.avFallback(im), true);
  assert(im._a.src.endsWith('-av-w360.webp') && !/avif/.test(im._a.srcset) && im._a.srcset.includes('-av-w720.webp 720w'));
  assert.strictEqual(api.avFallback(im), false, 'second failure goes on to the retry button');
  assert.strictEqual(api.avFallback(fakeImg(WEBP, '')), false);
});
test('three AVIF failures switch AVIF off for the rest of the session', () => {
  const { api } = sandbox({ stored: '1' });
  for (let i = 0; i < 3; i++) api.avFallback(fakeImg(api.vUrl(MARKED, 360), ''));
  assert.strictEqual(api.AVIF.ok, false);
  assert(api.vUrl(MARKED, 720).endsWith('.webp'));
});
test('the error handler tries the fallback before it shows the retry button', () => {
  assert(loader.includes("if(avFallback(im))return;if(imgFail(im))return;imgDone(im,1)"));
  assert(loader.includes('(avFallback(im)||imgFail(im))'), 'an image that had already failed before the listener was added');
});
test('grid and viewer addresses: AVIF src + srcset for a marked wallpaper on a supporting browser', () => {
  const a = app.indexOf('function imgAttrs('), b = app.indexOf('\n', app.indexOf('function imgAttrs(') + 10);
  const sb = { window: { innerWidth: 390, devicePixelRatio: 3 }, esc: s => String(s), art: () => MARKED, localStorage: { getItem: () => '1', setItem() {} }, Image: function () {} };
  vm.createContext(sb);
  vm.runInContext(avifCode + app.slice(a, b) + '\n;this.imgAttrs=imgAttrs', sb);
  const g = sb.imgAttrs({}, 0), v = sb.imgAttrs({}, 1);
  assert(g.includes('src="' + MARKED.replace('-w360.webp', '-w360.avif') + '"') && g.includes('-w720.avif 720w'));
  assert(v.includes('-w1080.avif 1080w') && v.includes('sizes="92vw"'));
  sb.api = null;
});
test('the blurred placeholder in the viewer reuses the file the grid already loaded', () => {
  assert(app.includes('class="lq" alt="" aria-hidden="true" decoding="async" src="${esc(u360(art(w)))}"'));
});

/* ---- original file for download and "set wallpaper" ---- */
const dlA = app.indexOf('const IMG_EXT='), dlB = app.indexOf('/* iOS Photos is only sure');
assert(dlA > 0 && dlB > dlA, 'origFile helpers not found');
function origBox(fetchImpl, w) {
  const sb = { fetch: fetchImpl, fullUrl: x => x.full || 'thumb-w360.webp' };
  vm.createContext(sb);
  vm.runInContext(app.slice(dlA, dlB) + '\n;this.origFile=origFile;this.origExt=origExt', sb);
  return sb;
}
const bytes = Uint8Array.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4, 5, 6, 7, 8]);
test('download = the original file: same bytes, same format, extension from the real type', async () => {
  let asked;
  const sb = origBox(async (u, o) => { asked = [u, o]; return { ok: true, blob: async () => new Blob([bytes], { type: 'image/jpeg' }) }; });
  const r = await sb.origFile({ full: 'https://x/storage/v1/object/public/wallpapers/w1/main-k3.jpg' });
  assert.strictEqual(asked[0], 'https://x/storage/v1/object/public/wallpapers/w1/main-k3.jpg');
  assert.strictEqual(asked[1].mode, 'cors');
  assert.strictEqual(r.ext, 'jpg');
  assert.deepStrictEqual(new Uint8Array(await r.blob.arrayBuffer()), bytes);
});
test('extension: png, webp, avif by type; by address when the host sends a generic type; unknown = refused', async () => {
  const sb = origBox(async () => ({ ok: true, blob: async () => new Blob([bytes], { type: 'application/octet-stream' }) }));
  assert.strictEqual(sb.origExt({ type: 'image/png' }, 'a'), 'png');
  assert.strictEqual(sb.origExt({ type: 'image/webp' }, 'a'), 'webp');
  assert.strictEqual(sb.origExt({ type: 'image/avif' }, 'a'), 'avif');
  assert.strictEqual(sb.origExt({ type: 'application/octet-stream' }, 'https://x/a.JPEG?v=1'), 'jpg');
  assert.strictEqual(sb.origExt({ type: 'application/octet-stream' }, 'https://x/a.bin'), '');
  await assert.rejects(() => sb.origFile({ full: 'https://x/a.bin' }));
});
test('a failed request is an error (the app shows its retry toast), not a silent thumbnail', async () => {
  const sb = origBox(async () => ({ ok: false, status: 404 }));
  await assert.rejects(() => sb.origFile({ full: 'https://x/a.jpg' }), /http 404/);
});
test('dl() and the iOS wallpaper share save the original; WebP/AVIF originals become PNG only for iOS Photos', () => {
  const dl = app.slice(app.indexOf('async function dl(w,msg)'), app.indexOf('async function dl(w,msg)') + 900);
  assert(dl.includes('await origFile(w)') && !dl.includes('1080') && !dl.includes('.png'));
  const wf = app.slice(app.indexOf('async function wallFile(w)'), app.indexOf('async function wallFile(w)') + 400);
  assert(wf.includes("x!=='jpg'&&x!=='png'") && wf.includes('pngOf(b)'));
  assert(app.includes('16e6'), 'PNG conversion stays under the iOS canvas limit');
});

/* ---- service worker ---- */
test('service worker: AVIF files belong to the same size classes as WebP', () => {
  const m = sw.match(/function imgClass\(u\)\{[^\n]*?return -1\}/);
  assert(m, 'imgClass not found');
  const sb = {}; vm.createContext(sb); vm.runInContext(m[0] + ';this.f=imgClass', sb);
  const c = ext => [360, 720, 1080].map(n => sb.f('https://x/t-av-w' + n + '.' + ext + '?v=1'));
  assert.deepStrictEqual(c('avif'), [2, 1, 0]);
  assert.deepStrictEqual(c('webp'), [2, 1, 0]);
  assert.strictEqual(sb.f('https://x/main-k3.jpg'), -1, 'the original is not stored in the image cache');
});

/* ---- admin ---- */
test('admin: AVIF written next to WebP, siblings first, the -w360.webp marker last', () => {
  const base = admin.indexOf("const base=`${w.id}/thumb-${stamp}${V3.avif?'-av':''}`");
  assert(base > 0);
  const a = admin.indexOf("for(const n of[720,1080,360])await CL.upload('wallpapers',`${base}-w${n}.avif`,V3.avif[n])", base);
  const w7 = admin.indexOf("base+'-w720.webp'", base), w10 = admin.indexOf("base+'-w1080.webp'", base), w3 = admin.indexOf("base+'-w360.webp'", base);
  assert(a > base && w7 > a && w10 > w7 && w3 > w10, 'AVIF, then WebP 720, 1080, and the 360 marker last');
});
test('admin: the AVIF set is all-or-nothing (a half set would give the app addresses that 404)', () => {
  assert(admin.includes('out.avif=avOk&&WIDTHS.every(n=>av[n])?av:null'));
  assert(admin.includes("a.type==='image/avif'"));
});
test('admin: old AVIF siblings are removed with the old thumbnail; existing wallpapers get AVIF on request only', () => {
  assert(admin.includes("if(hasAvThumb(ot))gone.push(ot.replace('-w360.webp','-w360.avif'),ot.replace('-w360.webp','-w720.avif'),ot.replace('-w360.webp','-w1080.avif'))"));
  assert(admin.includes('(AVBF&&needsAv(w))') && admin.includes('...(AVBF&&needsAv(w)?{av:1}:{})'));
  assert(admin.includes("data-act=\"cl-avif\"") && admin.includes("a==='cl-avif'"));
});
test('admin: static export writes the AVIF files too and names the thumbnail with the marker', () => {
  assert(admin.includes('thumb${av}-w${n}.avif') && admin.includes('th=`media/${w.id}/thumb${av}-w360.webp`'));
});
test('admin: the encoder is loaded on demand from the same origin, never from a CDN', () => {
  assert(admin.includes("import('./vendor/avif/avif-encoder.mjs')"));
  assert(!/https?:\/\/[^'"\s]*avif/.test(admin));
  assert(!admin.includes("toBlob(r,'image/avif'"), 'browsers cannot write AVIF from a canvas');
});
test('vendored encoder files are present and licensed', () => {
  for (const f of ['avif-encoder.mjs', 'avif_enc.mjs', 'avif_enc.wasm', 'LICENSE-jsquash.txt']) assert(fs.existsSync(path.join(root, 'vendor', 'avif', f)), f);
  assert(fs.statSync(path.join(root, 'vendor', 'avif', 'avif_enc.wasm')).size > 1e6);
  assert(!/\beval\(|new Function\(/.test(read('vendor/avif/avif_enc.mjs')), 'no eval: only wasm-unsafe-eval is needed');
});
test('the real encoder makes a valid AVIF file (ftyp avif) of the requested size', async () => {
  const m = await import(pathToFileURL(path.join(root, 'vendor/avif/avif-encoder.mjs')).href);
  await m.avifReady({ wasmBinary: fs.readFileSync(path.join(root, 'vendor/avif/avif_enc.wasm')) });
  const w = 64, h = 96, d = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4; d[i] = x * 4; d[i + 1] = y * 2; d[i + 2] = 128; d[i + 3] = 255; }
  const b = await m.encodeAvif({ data: d, width: w, height: h }, 56, 8);
  assert.strictEqual(b.type, 'image/avif');
  const u = new Uint8Array(await b.arrayBuffer());
  assert(u.length > 100 && u.length < w * h * 4, 'smaller than raw pixels');
  assert.strictEqual(Buffer.from(u.slice(4, 12)).toString('latin1'), 'ftypavif');
});

/* ---- database / CSP / docs ---- */
test('storage bucket accepts image/avif (schema.sql and migration 017), role list unchanged', () => {
  const sql = read('supabase/schema.sql');
  assert(sql.includes("array['image/jpeg','image/png','image/webp','image/avif','video/mp4','video/webm']"));
  assert(sql.includes("role in ('main','thumb','video','poster','day','night','lock','home')"));
  const m = read('supabase/migrations/017_avif_mime.sql');
  assert(m.includes("array_append(allowed_mime_types, 'image/avif')") && m.includes('allowed_mime_types is not null') && m.includes("'image/avif' = any"));
  assert(read('supabase/MIGRATIONS.md').includes('017_avif_mime.sql'));
});
test('CSP: WebAssembly is allowed on admin.html only, and never eval()', async () => {
  const c = await import(pathToFileURL(path.join(root, 'tools/csp-build.mjs')).href);
  const page = '<html><head><meta http-equiv="Content-Security-Policy" content="upgrade-insecure-requests"><script>var a=1;</script></head></html>';
  const pol = n => /script-src ([^;]*)/.exec(c.applyCsp(page, n).html)[1];
  assert(pol('admin.html').includes("'wasm-unsafe-eval'") && pol('sub/admin.html').includes("'wasm-unsafe-eval'"));
  for (const n of ['index.html', 'privacy.html', 'nadmin.html']) assert(!pol(n).includes('wasm-unsafe-eval'), n);
  assert(!/'unsafe-eval'/.test(pol('admin.html')));
  assert(!c.buildPolicy([]).includes('wasm'));
});
test('the public app never loads the encoder (no vendor/ in index.html, sw.js CORE or app.js)', () => {
  for (const [n, s] of [['index.html', read('index.html')], ['sw.js', sw], ['app.js', app]]) assert(!s.includes('vendor/avif'), n);
});
<<<<<<< HEAD
test('release stamps: 1.9.173 in index.html and sw.js, admin 2.33.0', () => {
  assert(sw.includes("const VER='1.9.173'") && read('index.html').includes('window.APP_VER="1.9.173"'));
  assert(admin.includes("const ADMIN_VER='2.33.0'"));
=======
test('release stamps: 1.9.171 in index.html and sw.js, admin 2.31.3', () => {
  assert(sw.includes("const VER='1.9.171'") && read('index.html').includes('window.APP_VER="1.9.171"'));
  assert(admin.includes("const ADMIN_VER='2.31.3'"));
>>>>>>> parent of 208757f (۱۷۱)
});


/* ---- admin mkVariants, run with a stubbed canvas and encoder ---- */
function adminBox(encoder) {
  const a = admin.indexOf('const WIDTHS=[360,720,1080]'), b = admin.indexOf('async function cloudPull(){');
  assert(a > 0 && b > a, 'variant block not found in admin.html');
  const code = admin.slice(a, b).replace("import('./vendor/avif/avif-encoder.mjs')", '__enc()');
  const calls = [];
  const canvas = () => {
    const c = { width: 0, height: 0, getContext: () => ({ drawImage() {}, getImageData: (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4), width: w, height: h }) }), toBlob: (cb) => cb(new Blob(['w' + c.width], { type: 'image/webp' })) };
    return c;
  };
  const sb = { document: { createElement: canvas }, createImageBitmap: async () => ({ width: 2000, height: 3000, close() {} }), __enc: () => encoder(calls), calls };
  sb.document.createElement.toString = () => '';
  vm.createContext(sb);
  vm.runInContext(code.replace("document.createElement('canvas').toDataURL('image/webp').indexOf('data:image/webp')===0", 'true') + '\n;this.mkVariants=mkVariants;this.needsAv=needsAv;this.hasAvThumb=hasAvThumb', sb);
  return sb;
}
const okEnc = calls => Promise.resolve({ encodeAvif: async (img, q, sp) => { calls.push([img.width, q, sp]); return new Blob(['a' + img.width], { type: 'image/avif' }); } });
test('admin mkVariants: WebP 360/720/1080 plus a complete AVIF set when the encoder works', async () => {
  const sb = adminBox(okEnc), v = await sb.mkVariants(new Blob(['x']));
  assert(v[360] && v[720] && v[1080] && v.avif && v.avif[360] && v.avif[720] && v.avif[1080]);
  assert.deepStrictEqual(sb.calls.map(c => c[0]), [360, 720, 1080]);
  assert(sb.calls.every(c => c[2] === 8), 'fast speed setting');
  assert.strictEqual(v.avif[720].type, 'image/avif');
});
test('admin mkVariants: encoder missing -> WebP only, no AVIF set (old behaviour, no marker)', async () => {
  const sb = adminBox(() => Promise.reject(new Error('import failed'))), v = await sb.mkVariants(new Blob(['x']));
  assert(v[360] && v[720] && v[1080]); assert.strictEqual(v.avif, null);
});
test('admin mkVariants: an encoder that fails on one size drops the whole AVIF set, WebP stays', async () => {
  const sb = adminBox(() => Promise.resolve({ encodeAvif: async img => { if (img.width === 720) throw new Error('boom'); return new Blob(['a'], { type: 'image/avif' }); } }));
  const v = await sb.mkVariants(new Blob(['x']));
  assert(v[360] && v[720] && v[1080]); assert.strictEqual(v.avif, null);
});
test('admin: needsAv / hasAvThumb tell marked, unmarked and legacy thumbnails apart', () => {
  const sb = adminBox(okEnc);
  assert.strictEqual(sb.needsAv({ thumb: WEBP }), true);
  assert.strictEqual(sb.needsAv({ thumb: MARKED }), false);
  assert.strictEqual(sb.needsAv({ thumb: 'https://x/thumb-1.jpg' }), false, 'legacy jpg thumbnails are converted by the older rule first');
  assert.strictEqual(sb.hasAvThumb(MARKED + '?v=1'), true);
});

(async () => {
  let fails = 0;
  for (const [n, f] of T) { try { await f(); console.log('ok   ' + n); } catch (e) { fails++; console.log('FAIL ' + n + '\n     ' + e.message); } }
  console.log(fails ? fails + ' failed' : 'all ' + T.length + ' passed');
  process.exit(fails ? 1 : 0);
})();
