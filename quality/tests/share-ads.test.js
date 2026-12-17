/* Ads on the shared link pages (v1.9.234): /w/<id>/ and /collection/<slug>/. Run: node quality/tests/share-ads.test.js
   The static pages builder is run for real against the sample catalog plus a set of banners.
   1. Only the wallpaper and collection pages get the box and the script; category, creator and type pages do not.
   2. share-ads.json holds the banners of the two new places; without a banner of their own, the viewer / collection banners (and the default viewer banner) are used.
   3. Off, empty, too-small and unknown-device banners follow the app's rules.
   4. No banners at all = no box, no script, no share-ads.json (an old one is removed).
   5. share-ads.js keeps the app's safety rules (no snippet scripts, Yektanet only, waits for the first interaction, nothing for Wallzz+).
   Needs python3 (the builder is standard library only). */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const root = path.join(__dirname, '..', '..');
const fixture = path.join(__dirname, 'fixtures', 'content-sample.js');
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'sads-'));

function content(ads) {
  const txt = fs.readFileSync(fixture, 'utf8'), k = 'window.WALLS_CONTENT=';
  const c = JSON.parse(txt.slice(txt.indexOf(k) + k.length).trim().replace(/;\s*$/, ''));
  if (ads) c.ads = ads; else delete c.ads;
  const f = path.join(tmp(), 'content.js');
  fs.writeFileSync(f, k + JSON.stringify(c) + ';');
  return f;
}
function build(ads, out) {
  out = out || tmp();
  fs.mkdirSync(out, { recursive: true });
  fs.copyFileSync(path.join(root, 'index.html'), path.join(out, 'index.html'));
  const r = spawnSync('python3', [path.join(root, 'tools', 'build-pages.py'), '--from-content', content(ads), '--out', out, '--base', 'https://wallzz.ir'], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  return out;
}
const rd = (out, rel) => fs.readFileSync(path.join(out, rel), 'utf8');
const B = (id, place, o) => Object.assign({ id, w: 320, h: 100, dev: 'all', place, html: '<div id="{{id}}"></div>', on: true }, o || {});

function walk(dir, acc) {
  for (const f of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, f.name);
    if (f.isDirectory()) walk(p, acc); else if (f.name === 'index.html') acc.push(p);
  }
  return acc;
}

test('only wallpaper and collection pages get the box and the script', () => {
  const out = build({ items: [B('own1', ['sw']), B('own2', ['sc'])] });
  let w = 0, c = 0, other = 0;
  for (const f of walk(out, [])) {
    const rel = path.relative(out, f).split(path.sep)[0], h = fs.readFileSync(f, 'utf8');
    const has = h.includes('id="wz-ad"'), js = h.includes('share-ads.js?v=');
    if (rel === 'w') { assert.ok(has && js, f); assert.match(h, /data-p="sw"/); w++; }
    else if (rel === 'collection') { assert.ok(has && js, f); assert.match(h, /data-p="sc"/); c++; }
    else if (rel !== 'index.html') { assert.ok(!has && !js, f + ' must not get an ad'); other++; }
  }
  assert.ok(w > 0 && c > 0 && other > 0);
  assert.ok(!rd(out, 'index.html').includes('id="wz-ad"'), 'the app page is not touched');
});

test('the box sits after the wallpaper and after the collection grid, and the script is last in the body', () => {
  const out = build({ items: [B('own1', ['sw']), B('own2', ['sc'])] });
  const w = rd(out, 'w/' + fs.readdirSync(path.join(out, 'w'))[0] + '/index.html');
  assert.ok(w.indexOf('</section>') < w.indexOf('id="wz-ad"'));
  const col = rd(out, 'collection/col-1/index.html');
  assert.ok(col.lastIndexOf('</ul>') < col.indexOf('id="wz-ad"'));
  assert.match(w, /<script defer src="\/share-ads\.js\?v=[0-9a-f]{8}"><\/script>\n<\/body>/);
});

test('share-ads.json: own banners first, then the viewer / collection banners, then the default viewer banner', () => {
  let j = JSON.parse(rd(build({ items: [B('own1', ['sw']), B('v1', ['viewer']), B('c1', ['col'])] }), 'share-ads.json'));
  assert.deepEqual(j.p.sw.map(i => i.id), ['own1']);
  assert.deepEqual(j.p.sc.map(i => i.id), ['c1']);
  j = JSON.parse(rd(build({ items: [B('v1', ['viewer', 'list'])] }), 'share-ads.json'));
  assert.deepEqual(j.p.sw.map(i => i.id), ['v1']);
  assert.ok(!j.p.sc, 'no collection banner: no box on collection pages');
  j = JSON.parse(rd(build({ vw: '<div id="x"></div>' }), 'share-ads.json'));
  assert.deepEqual(j.p.sw.map(i => i.id), ['vw']);
  assert.equal(j.p.sw[0].w, 320); assert.equal(j.p.sw[0].h, 100);
  assert.ok(!j.p.sc);
});

test('a place with no banner gets no box (the other place still does)', () => {
  const out = build({ items: [B('own1', ['sw'])] });
  assert.ok(!rd(out, 'collection/col-1/index.html').includes('id="wz-ad"'));
  assert.ok(!rd(out, 'collection/col-1/index.html').includes('share-ads.js?v='));
  assert.ok(rd(out, 'w/' + fs.readdirSync(path.join(out, 'w'))[0] + '/index.html').includes('id="wz-ad"'));
});

test('banner rules match the app: off, empty, tiny, huge and place-less banners are dropped; an unknown device means any', () => {
  const j = JSON.parse(rd(build({ scripts: ['https://cdn.yektanet.com/x.js'], items: [
    B('ok', ['sw']), B('ok2', ['sw'], { dev: 'phone' }), B('odd', ['sw'], { dev: 'tv' }),
    B('off', ['sw'], { on: false }), B('empty', ['sw'], { html: '  ' }), B('tiny', ['sw'], { w: 10 }),
    B('huge', ['sw'], { h: 2001 }), B('nowhere', []), B('bad id!', ['sw'])] }), 'share-ads.json'));
  assert.deepEqual(j.p.sw.map(i => i.id), ['ok', 'ok2', 'odd']);
  assert.equal(j.p.sw[2].dev, 'all');
  assert.deepEqual(j.scripts, ['https://cdn.yektanet.com/x.js']);
});

test('no banners: no box, no script, no share-ads.json, and an old file is removed', () => {
  const out = tmp();
  fs.writeFileSync(path.join(out, 'share-ads.json'), '{"old":1}');
  build(null, out);
  assert.ok(!fs.existsSync(path.join(out, 'share-ads.json')));
  for (const f of walk(out, [])) { const h = fs.readFileSync(f, 'utf8'); assert.ok(!h.includes('id="wz-ad"') && !h.includes('share-ads.js?v='), f); }
});

test('share-ads.js keeps the safety rules of the app', () => {
  const js = fs.readFileSync(path.join(root, 'share-ads.js'), 'utf8');
  assert.match(js, /<script\\b\[\\s\\S\]\*\?<\\\/script\\s\*>/, 'snippet scripts must be removed');
  assert.match(js, /cdn\\\.yektanet\\\.\(ir\|com\)/, 'only the Yektanet network script may load');
  assert.match(js, /pointerdown/); assert.match(js, /setTimeout\(idle, 3500\)/);
  assert.match(js, /S\.premium/); assert.match(js, /S\.gift/);
  assert.ok(!/\beval\s*\(|new Function|document\.write/.test(js));
  assert.match(js, /data-ld/, 'the slot stays collapsed until the creative has loaded');
});

test('the service worker fetches share-ads.json network first', () => {
  assert.match(fs.readFileSync(path.join(root, 'sw.js'), 'utf8'), /share-ads\\\.json/);
});

test('the admin knows both places, groups them and has the Persian text', () => {
  const a = fs.readFileSync(path.join(root, 'admin.html'), 'utf8');
  assert.match(a, /BPK=\[[^\]]*'sw','sc'\]/);
  assert.match(a, /\['Shared link pages',\['sw','sc'\]\]/);
  for (const k of ['Shared wallpaper page', 'Shared collection page', 'Shared link pages']) {
    const n = a.split("'" + k + "'").length - 1;
    assert.ok(n >= 2, k + ' needs an English label and a Persian line');
  }
});
