/**
 * Step 3, slice 3: src/features/catalog/model.js must give the same result as
 * `sanCat` + `applyCatalog` still in app.js. The originals are read from app.js
 * and run with stubbed globals; every global they fill is compared.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join, dirname } from 'node:path';
import { sanCat, buildCatalogModel, pruneState } from '../src/features/catalog/model.js';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const lines = readFileSync(join(root, 'app.js'), 'utf8').split('\n');
const find = (p, from = 0) => {
  const i = lines.findIndex((l, k) => k >= from && l.startsWith(p));
  assert.ok(i >= 0, 'not found in app.js: ' + p);
  return i;
};
const iSan = find('const san=');
const iApply = find('function applyCatalog');
const iEnd = find('save();return true}', iApply);
const globalsLine = lines[find('const byId=')]; // byId, cname, colWalls, wcats, inCat, CCOV, catCover
const origSrc = [globalsLine, ...lines.slice(iSan, iEnd + 1)].join('\n');

const fa = (n) => String(n).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[d]);
const OWN = new Set(['w-own']);
const isOwn = (id) => OWN.has(id);

const baseState = () => ({
  favs: ['w1', 'w-001', 'gone'],
  cols: [{ id: 'c1', name: 'x', ids: ['w-001', 'gone', 'w2'] }, { id: 'c2', name: 'y', ids: [] }],
  dl: ['gone', 'w-003'],
  recent: ['w-003', 'zzz'],
  cfav: [0, 1, 5],
  prefs: ['nature', 'cars', 'removed-cat'],
  auto: { last: 'gone', every: 'day' },
  user: { name: 'u' },
});

/** Run the original applyCatalog against stub globals; return everything it set. */
function runOrig(catalog, S) {
  const rec = { saves: 0, nameEn: [] };
  const g = {
    MEDIA: { stale: 1 }, cache: { stale: [1] }, walls: [{ id: 'stale' }],
    CATS: [['old']], AU: ['old'], AUS: ['old'], AUV: [true], COL: [['old']], COLX: [['old']],
    S, fa, COLOV: { off: [] }, colourOn: () => true, smartGroupsNow: () => [],
    colKeyOf: sl => String(sl || '').startsWith('colour-') ? String(sl).slice(7) : '', 
    save: () => { rec.saves++; },
    window: { __own: isOwn, catNameEn: (a, b) => rec.nameEn.push([a, b]) },
  };
  const names = Object.keys(g);
  const fn = new Function(
    ...names,
    origSrc + '\nreturn {applyCatalog, sanCat, CCOV};',
  )(...names.map((k) => g[k]));
  const ok = fn.applyCatalog(catalog);
  return { ok, g, rec, CCOV: fn.CCOV, sanCat: fn.sanCat };
}

const rich = {
  _cloud: true,
  categories: [
    { slug: 'nature', name: 'طبیعت <b>', nameEn: 'Nature "x"', h1: 130, h2: 170, cover: 'w-001' },
    { slug: 'cars', name: 'ماشین', h1: 0, h2: null },
    { slug: 'empty', name: 'خالی' },
  ],
  authors: [
    { slug: 'a1', name: 'آتلیه "نیلوفر"', verified: true },
    { slug: 'a2', name: 'Mehr' },
    { slug: 'a3', name: 'بی‌اثر' },
  ],
  collections: [
    { title: 'پاییز <i>', emoji: '🍁', color: '#e8893a', author: 'a1', categories: ['nature', 'empty'], uid: 'u1', slug: 's1' },
    { title: 'انتخابی', author: 'zz', categories: [], wallIds: ['w-002', 'nope', 'w-own'] },
    { title: 'بدون والپیپر', categories: ['empty'] },
  ],
  wallpapers: [
    { id: 'w-001', title: 'غروب "طلایی" <b>', type: 'img', categories: ['nature', 'cars', 'unknown'], category: 'nature', author: 'a1', added: '2026-01-01', likes: { week: '3', month: 5, all: 'x' }, media: { main: 'm1.jpg', thumb: 't1.jpg' }, uid: 'U-1' },
    { id: 'w-002', title: '', type: 'video', category: 'cars', author: 'nobody', media: { video: 'v.mp4', poster: 'p.jpg', day: 'd.jpg', night: 'n.jpg', lock: 'l.jpg', home: 'h.jpg' } },
    { slug: 'by-slug', type: 'weird', category: 'ghost', author: 'a2', media: {} },
    { type: '24h', categories: ['nature'], author: 'a2', media: { day: 'd2.jpg', night: 'n2.jpg' } },
    { id: 'w-own', title: 'من', type: 'dual', category: 'cars', author: 'a1', media: { main: 'o.jpg' } },
    { id: 'w-bat', title: 'b', type: 'battery', category: 'nature' },
  ],
};
const sample = JSON.parse(readFileSync(join(root, 'quality/tests/fixtures/catalog-sample.json'), 'utf8'));
const catalogPath = join(root, 'data/catalog.json');
const real = existsSync(catalogPath) ? JSON.parse(readFileSync(catalogPath, 'utf8')) : null;
const noAuthors = { categories: [{ slug: 'n', name: 'N' }], wallpapers: [{ id: 'x', category: 'n' }, { id: 'y', category: 'q' }] };

test('sanCat matches app.js on a messy catalog', () => {
  const { sanCat: o } = runOrig(rich, baseState());
  assert.deepEqual(sanCat(rich), o(rich));
  assert.deepEqual(sanCat(sample), o(sample));
});

for (const [name, cat] of [['rich cloud catalog', rich], ['fixture sample', sample], ['no authors, unknown category', noAuthors]]) {
  test(`model and pruned state match applyCatalog: ${name}`, () => {
    const S0 = baseState();
    const before = JSON.stringify(S0);
    const { ok, g, rec, CCOV } = runOrig(cat, baseState());
    const model = buildCatalogModel(cat, { fa, isOwn });
    assert.equal(ok, true);
    assert.ok(model);
    assert.deepEqual(model.walls, g.walls);
    assert.deepEqual(model.media, g.MEDIA);
    assert.deepEqual(model.ccov, CCOV);
    assert.deepEqual(model.cats, g.CATS);
    assert.deepEqual(model.authors, g.AU);
    assert.deepEqual(model.authorSlugs, g.AUS);
    assert.deepEqual(model.authorVerified, g.AUV);
    assert.deepEqual(model.col, g.COL);
    assert.deepEqual(model.colx, g.COLX);
    assert.deepEqual(model.nameEn, rec.nameEn);
    const next = pruneState(S0, model);
    assert.equal(JSON.stringify(S0), before, 'pruneState must not change its input');
    assert.deepEqual(next, g.S);
    assert.equal(rec.saves, 1);
  });
}

test('rich catalog: spot checks on what the rules produce', () => {
  const m = buildCatalogModel(rich, { fa, isOwn });
  assert.equal(m.walls.find((w) => w.id === 'w-own').own, 1, 'own flag from isOwn on a cloud catalog');
  assert.equal(m.walls.find((w) => w.id === 'by-slug').cat, '_other', 'unknown category goes to سایر');
  assert.ok(!JSON.stringify(m.walls).includes('<'), 'angle brackets are stripped');
  assert.ok(!m.cats.some((c) => c[0] === 'empty'), 'unused category is dropped');
  assert.equal(m.col.length, 2, 'collection without wallpapers is dropped');
  const noOwn = buildCatalogModel({ ...rich, _cloud: false }, { fa, isOwn });
  assert.ok(!noOwn.walls.some((w) => w.own), 'no own flag for a static catalog');
});

test('invalid catalogs: both return false / null the same way', () => {
  const bad = [null, undefined, {}, { wallpapers: [], categories: [{ slug: 'a' }] }, { wallpapers: [{ id: 1 }], categories: [] }, { wallpapers: 'x', categories: [] }, real && !real.wallpapers.length ? real : null];
  for (const c of bad) {
    const { ok } = runOrig(c, baseState());
    assert.equal(ok, false, JSON.stringify(c));
    assert.equal(buildCatalogModel(c, { fa, isOwn }), null, JSON.stringify(c));
  }
});

test('shipped data/catalog.json: same result as applyCatalog', { skip: !real && 'offline seed is generated at build time' }, () => {
  const { ok } = runOrig(real, baseState());
  assert.equal(buildCatalogModel(real, { fa, isOwn }) !== null, ok);
});
