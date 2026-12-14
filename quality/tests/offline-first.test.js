/* Offline-first release content. The checked-in source archive has no real wall images;
   Pages CI exports the live public catalog before deployment, then the service worker
   precaches its metadata and best-effort seeds a few thumbnails. */
const fs = require('fs');
const path = require('path');
const os = require('os');
const assert = require('assert');
const { execFileSync } = require('child_process');
const root = path.join(__dirname, '..', '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const tests = [];
const test = (name, fn) => tests.push([name, fn]);

test('Pages catalog export writes a usable offline catalog from the admin export', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'wallzz-offline-'));
  try {
    const out = path.join(tmp, 'dist');
    const fixture = path.join(__dirname, 'fixtures', 'content-sample.js');
    execFileSync('python3', [path.join(root, 'tools', 'build-pages.py'), '--from-content', fixture, '--out', out, '--base', 'https://wallzz.ir'], { stdio: 'pipe' });
    const catalogPath = path.join(out, 'data', 'catalog.json');
    assert(fs.existsSync(catalogPath), 'build did not create dist/data/catalog.json');
    const catalog = JSON.parse(fs.readFileSync(catalogPath, 'utf8'));
    assert(Array.isArray(catalog.wallpapers) && catalog.wallpapers.length >= 4, 'offline seed is missing wallpapers');
    assert(catalog.wallpapers.some(w => w.media && (w.media.thumb || w.media.main || w.media.day)), 'offline seed has no wallpaper media references');
    assert(catalog.wallpapers.length <= 60, 'offline seed is not bounded for small devices');
    assert(fs.statSync(catalogPath).size <= 512 * 1024, 'offline catalog exceeds the 512 KiB service-worker budget');
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});


test('offline starter is capped at 60 wallpapers while SEO output uses the full catalog', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'wallzz-offline-cap-'));
  try {
    const out = path.join(tmp, 'dist');
    const fixtureData = {
      categories: [{ slug: 'nature', name: 'طبیعت' }], authors: [], collections: [],
      walls: Array.from({ length: 75 }, (_, i) => ({
        id: `wall-${String(i).padStart(3, '0')}`, title: `Wall ${i}`, type: 'img', cat: 'nature',
        files: { cover: `https://cdn.wallzz.ir/wall-${i}.webp` }
      }))
    };
    const fixture = path.join(tmp, 'content.js');
    fs.writeFileSync(fixture, `window.WALLS_CONTENT=${JSON.stringify(fixtureData)};`);
    execFileSync('python3', [path.join(root, 'tools', 'build-pages.py'), '--from-content', fixture, '--out', out, '--base', 'https://wallzz.ir'], { stdio: 'pipe' });
    const catalog = JSON.parse(fs.readFileSync(path.join(out, 'data', 'catalog.json'), 'utf8'));
    assert.strictEqual(catalog.wallpapers.length, 60, 'offline starter should contain exactly 60 entries');
    assert(fs.existsSync(path.join(out, 'w', 'wall-074', 'index.html')), 'SEO builder must still use all 75 source wallpapers');
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
});

test('service worker precaches (best effort since 1.9.188) and copies the offline catalog into the data cache', () => {
  const sw = read('sw.js');
  assert(/const CORE=\[[^\]]*'data\/catalog\.json'/.test(sw), 'data/catalog.json is not in the service-worker install core');
  assert(/put\(DATA,U\('data\/catalog\.json'\),seed\.clone\(\)\)/.test(sw), 'offline catalog is not seeded into the data cache');
  assert(/const OFFLINE_IMAGE_SEED=4,OFFLINE_IMAGE_MAX_BYTES=450000/.test(sw), 'expected a bounded four-thumbnail seed with a 450 KB per-image cap');
  assert(/m\.thumb\|\|m\.poster\|\|m\.main\|\|m\.day/.test(sw), 'main image media is not considered for first-run offline thumbnails');
  assert(/async function warmOfflineImages/.test(sw), 'thumbnail warm-up is missing');
  assert(/Promise\.allSettled\(MORE\.map/.test(sw), 'optional shell assets must not fail the install');
});

test('checked-in content backups contain no demo/test notifications', () => {
  const content = read('content.js');
  const marker = 'window.WALLS_CONTENT=';
  const obj = JSON.parse(content.slice(content.indexOf(marker) + marker.length).trim().replace(/;\s*$/, ''));
  const backup = JSON.parse(read('admin-backup.json'));
  // The admin exports real notifications into content.js on purpose (offline fallback), so only demo/test
  // entries and malformed entries are rejected here. Real messages such as the welcome notice are allowed.
  for (const n of [...(obj.notifications || []), ...(backup.notifications || [])]) {
    assert(n && n.id && (n.title || n.body), 'notification without id or text');
    assert(!/تست|digikaalaa/i.test(`${n.title || ''} ${n.body || ''}`), 'demo notification survived cleanup');
  }
});

let failed = 0;
for (const [name, fn] of tests) {
  try { fn(); console.log('ok   ' + name); }
  catch (error) { failed++; console.error('FAIL ' + name + '\n     ' + error.message); }
}
console.log(failed ? `${failed} failed` : `all ${tests.length} passed`);
process.exit(failed ? 1 : 0);
