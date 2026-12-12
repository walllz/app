import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const source = read('../chunks/search.js');
const module = await import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`);
const { normalizeSearch, createSearchEngine, createSearchController, renderSearchResults } = module;

const wallpapers = [
  { id: 'a', title: 'ماشین آبی اسپرت', tags: ['سرعت', 'blue'], cat: 'car', cats: ['car'], author: 'استودیو آرتا', type: 'img', date: '2026-10-01', likes: { week: 12 } },
  { id: 'b', title: 'ماشین قرمز', tags: ['اسپرت', 'red'], cat: 'car', cats: ['car'], author: 'آتلیه نیلوفر', type: 'video', date: '2026-11-01', likes: { week: 55 } },
  { id: 'c', title: 'دریای آبی', tags: ['آرامش'], cat: 'nature', cats: ['nature'], author: 'استودیو آرتا', type: 'img', date: '2026-12-01', likes: { week: 3 } },
  { id: 'd', title: 'پس‌زمینه شب', tags: ['dark'], cat: 'space', cats: ['space'], author: 'هنرکده مهر', type: 'battery', date: '2026-09-01', likes: { week: 80 } }
];
const categoryNames = (w) => ({ car: ['ماشین'], nature: ['طبیعت'], space: ['فضا'] }[w.cat] || []);

test('Persian and Arabic letters, diacritics, ZWNJ and digits normalize consistently', () => {
  assert.equal(normalizeSearch('يَك ۱۲۳٤٥'), 'یک 12345');
  assert.equal(normalizeSearch('إِضَاءَة كِبْرَى'), 'اضاءه کبری');
});

test('search matches all tokens across title, every tag, category and creator', () => {
  const engine = createSearchEngine();
  assert.deepEqual(engine.search(wallpapers, 'آبی اسپرت', { categoryNames }).map(w => w.id), ['a']);
  assert.deepEqual(engine.search(wallpapers, 'blue سرعت', { categoryNames }).map(w => w.id), ['a']);
  assert.deepEqual(engine.search(wallpapers, 'طبیعت آرامش', { categoryNames }).map(w => w.id), ['c']);
  assert.deepEqual(engine.search(wallpapers, 'هنرکده dark', { categoryNames }).map(w => w.id), ['d']);
});

test('current-language translations are searchable without replacing the source text', () => {
  const engine = createSearchEngine();
  const translate = value => ({ 'ماشین آبی': 'Blue car', 'ماشین': 'Cars', 'استودیو آرتا': 'Arta Studio' }[value] || value);
  assert.deepEqual(engine.search(wallpapers, 'blue', { categoryNames, translate }).map(w => w.id), ['a']);
  assert.deepEqual(engine.search(wallpapers, 'cars', { categoryNames, translate }).map(w => w.id), ['b', 'a']);
});



test('search index refreshes translated fields when the UI language changes', () => {
  const engine = createSearchEngine();
  const wall = { id: 'localized', title: 'ماشین آبی', tags: [], cats: [], author: 'Wallzz' };
  const categoryNames = () => [];
  const translateFa = value => value;
  const translateEn = value => value === 'ماشین آبی' ? 'Blue car' : value;
  assert.deepEqual(engine.search([wall], 'blue', { categoryNames, translate: translateFa, localeKey: 'fa' }), []);
  assert.deepEqual(engine.search([wall], 'blue', { categoryNames, translate: translateEn, localeKey: 'en' }).map(w => w.id), ['localized']);
  assert.equal(engine.getIndexedCount(), 1);
});

test('exact title relevance ranks ahead of tag-only matches', () => {
  const engine = createSearchEngine();
  const items = [
    { id: 'tag', title: 'پس‌زمینه', tags: ['ماشین آبی'], cat: 'car', author: 'A' },
    { id: 'title', title: 'ماشین آبی', tags: [], cat: 'car', author: 'A' }
  ];
  assert.deepEqual(engine.search(items, 'ماشین آبی', { categoryNames }).map(w => w.id), ['title', 'tag']);
});

test('category, creator and type filters work together', () => {
  const engine = createSearchEngine();
  const out = engine.search(wallpapers, 'ماشین', { category: 'car', author: 'استودیو آرتا', type: 'img', categoryNames });
  assert.deepEqual(out.map(w => w.id), ['a']);
});

test('popular and newest sort modes are deterministic', () => {
  const engine = createSearchEngine();
  assert.deepEqual(engine.search(wallpapers, 'آبی', { sort: 'recent', categoryNames }).map(w => w.id), ['c', 'a']);
  assert.deepEqual(engine.search(wallpapers, 'ماشین', { sort: 'popular', categoryNames }).map(w => w.id), ['b', 'a']);
});

test('search index grows when later catalog pages append new wallpaper objects', () => {
  const engine = createSearchEngine();
  assert.deepEqual(engine.search(wallpapers.slice(0, 2), 'آبی', { categoryNames }).map(w => w.id), ['a']);
  assert.equal(engine.getIndexedCount(), 2);
  const nextPage = { id: 'next', title: 'آبی', tags: ['جدید'], cat: 'nature', author: 'X' };
  assert.deepEqual(engine.search([...wallpapers.slice(0, 2), nextPage], 'آبی', { categoryNames }).map(w => w.id), ['next', 'a']);
  assert.equal(engine.getIndexedCount(), 3);
});

test('empty query returns no results instead of the entire catalog', () => {
  assert.deepEqual(createSearchEngine().search(wallpapers, '   '), []);
});

test('search result renderer exposes category, creator, sort and type controls', () => {
  const html = renderSearchResults({
    query: 'ماشین', items: wallpapers.slice(0, 1), type: 'all', counts: { all: 2, img: 1, video: 1 },
    categories: [['car', 'ماشین']], authors: [['استودیو آرتا', 'استودیو آرتا']],
    category: 'all', author: 'all', sort: 'relevance', sortOptions: [['relevance', 'مرتبط‌تر']],
    types: [['all', 'همه', 'image'], ['video', 'ویدیویی', 'video']],
    esc: (x) => String(x).replace(/[&<>"']/g, ''), icon: () => '', countLabel: String,
    grid: () => '<div class="results"></div>', empty: () => '<div class="empty"></div>', ad: () => ''
  });
  assert.match(html, /data-srcat/);
  assert.match(html, /data-srauthor/);
  assert.match(html, /data-srsort/);
  assert.match(html, /data-rt="video"/);
  assert.match(html, /class="zg"/);
});



test('search controller performs local/offline filtering and localized indexing', async () => {
  const ui = { sub: 'sres', rq: 'cars', rt: 'img', srCat: 'car', srAuthor: 'all', srSort: 'relevance' };
  const localWalls = [
    { id: 'a', title: 'ماشین آبی', tags: ['سرعت'], cats: ['car'], author: 'استودیو آرتا', type: 'img', likes: { week: 2 } },
    { id: 'b', title: 'ماشین قرمز', tags: ['سرعت'], cats: ['car'], author: 'استودیو آرتا', type: 'video', likes: { week: 5 } },
    { id: 'c', title: 'ماشین سبز', tags: ['طبیعت'], cats: ['nature'], author: 'هنرکده', type: 'img', likes: { week: 1 } }
  ];
  const controller = createSearchController({
    ui, DB: { cloudOn: () => false, paged: null },
    getWalls: () => localWalls,
    getCategories: () => [['car', 'ماشین'], ['nature', 'طبیعت']],
    getCategorySlugs: w => w.cats,
    translate: value => ({ 'ماشین آبی': 'Blue car', 'ماشین قرمز': 'Red car', 'ماشین سبز': 'Green car', 'ماشین': 'Cars' }[value] || value),
    getLocaleKey: () => 'en',
    render: () => {}
  });
  await controller.run(true);
  assert.deepEqual(ui.srItems.map(w => w.id), ['a']);
  assert.equal(ui.srCounts.all, 2);
  assert.equal(ui.srCounts.video, 1);
  assert.equal(ui.srHasMore, false);
  assert.equal(ui.srLoading, false);
  ui.rq = 'red';
  ui.rt = 'all';
  await controller.run(true);
  assert.deepEqual(ui.srItems.map(w => w.id), ['b']);
});

test('search controller loads remote results in bounded pages and appends without duplicates', async () => {
  const ui = { sub: 'sres', rq: 'blue', rt: 'all', srCat: 'all', srAuthor: 'all', srSort: 'relevance' };
  const catalog = new Map();
  const requests = [];
  const firstRows = Array.from({ length: 48 }, (_, index) => ({ id: `wall-${index + 1}`, title: `Blue ${index + 1}` }));
  const pages = [
    { total: 49, counts: { all: 49, img: 49 }, rows: firstRows },
    { total: 49, counts: { all: 49, img: 49 }, rows: [{ id: 'wall-49', title: 'Blue 49' }] }
  ];
  const DB = {
    paged: { ready: true },
    cloudOn: () => true,
    hasMore: () => false,
    async searchPage(query, filters, offset) {
      requests.push({ query, filters: { ...filters }, offset });
      return pages[offset / 48] || { total: 49, counts: { all: 49, img: 49 }, rows: [] };
    }
  };
  const controller = createSearchController({
    ui, DB, getCloudMeta: () => ({ categories: [] }), isPreview: () => false,
    appendPage: rows => rows.forEach(row => catalog.set(row.id, { ...row, type: 'img', likes: { week: 0 } })),
    byId: id => catalog.get(id), getWalls: () => [...catalog.values()],
    getCategories: () => [], getCategorySlugs: () => [], render: () => {}
  });
  await controller.run(true);
  assert.equal(ui.srItems.length, 48);
  assert.equal(ui.srHasMore, true);
  assert.equal(ui.srOffset, 48);
  await controller.run(false);
  assert.equal(ui.srItems.length, 49);
  assert.equal(ui.srItems[48].id, 'wall-49');
  assert.equal(ui.srHasMore, false);
  assert.equal(requests[0].offset, 0);
  assert.equal(requests[1].offset, 48);
  assert.equal(requests[0].filters.category, 'all');
  assert.equal(requests[0].filters.author, 'all');
  assert.equal(ui.srLoading, false);
});

test('search controller falls back to local catalog when remote page is unexpectedly empty', async () => {
  const local = { id: 'local', title: 'آبی', tags: [], cats: [], author: 'Wallzz', type: 'img' };
  const ui = { sub: 'sres', rq: 'آبی', rt: 'all', srCat: 'all', srAuthor: 'all', srSort: 'relevance' };
  const controller = createSearchController({
    ui,
    DB: { cloudOn: () => true, paged: null, async searchPage() { return { total: 1, rows: [], counts: { all: 1 } }; } },
    getCloudMeta: () => ({}), getWalls: () => [local], getCategories: () => [], getCategorySlugs: () => [], render: () => {}
  });
  await controller.run(true);
  assert.deepEqual(ui.srItems.map(w => w.id), ['local']);
});

test('database search is bounded, lazy and treats all as no filter', () => {
  const app = read('../app.js');
  const migration = read('../supabase/migrations/016_advanced_search.sql');
  const sw = read('../sw.js');
  assert.match(app, /import\('\.\/chunks\/search\.js\?v='\+APP_VER\)/);
  assert.match(app, /p_category:filters\.category&&filters\.category!=='all'\?filters\.category:null/);
  assert.match(app, /p_author:filters\.author&&filters\.author!=='all'\?filters\.author:null/);
  assert.doesNotMatch(app.slice(app.indexOf('function needsFullCatalog'), app.indexOf('function ensureAllCatalog')), /'sres'/);
  assert.match(sw, /'chunks\/search\.js\?v='\+VER/);
  assert.match(migration, /create index if not exists wallpapers_search_vector_idx\s+on wallpapers using gin \(search_vector\) where status = 'published'/i);
  assert.match(migration, /create or replace function wallpaper_search\(/i);
  assert.match(migration, /security definer\s+set search_path = public/i);
  assert.match(migration, /revoke all on function wallpaper_search\([^;]+\) from public;/i);
  assert.match(migration, /least\(greatest\(coalesce\(p_limit, 48\), 1\), 48\)/i);
  assert.match(migration, /least\(greatest\(coalesce\(p_offset, 0\), 0\), 100000\)/i);
  assert.match(migration, /category_filter/);
  assert.match(migration, /author_filter/);
  assert.match(migration, /c2\.name_en/);
  const base = migration.slice(migration.indexOf('base as'), migration.indexOf('), searchable as'));
  const page = migration.slice(migration.indexOf('), page as'), migration.indexOf('), result_count as'));
  assert.doesNotMatch(base, /wallpaper_media/, 'media URLs should not be aggregated for every matching row');
  assert.match(page, /wallpaper_media/, 'media URLs are fetched only for the selected page');
});

test('dominant-color filtering is not fabricated without source metadata', () => {
  const changelog = read('../CHANGELOG.md');
  assert.match(changelog, /Dominant-color filtering is not exposed yet/i);
  assert.doesNotMatch(source, /data-srcolor|colorFilter/);
});
