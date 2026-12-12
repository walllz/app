import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const app = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
const migration = readFileSync(new URL('../supabase/migrations/015_paged_catalog.sql', import.meta.url), 'utf8');
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

const functionBody = (source, name, next) => {
  const start = source.indexOf(`function ${name}(`);
  assert.notEqual(start, -1, `${name} exists`);
  const end = source.indexOf(next, start);
  assert.notEqual(end, -1, `end marker for ${name} exists`);
  return source.slice(start, end);
};

test('paged catalog metadata contains counts and app settings without wallpaper records', () => {
  assert.match(migration, /create or replace function catalog_meta_json\(\)/i);
  const meta = migration.slice(migration.indexOf('create or replace function catalog_meta_json'), migration.indexOf('-- Keep the page contract'));
  assert.match(meta, /'wallpaperCount'/);
  assert.match(meta, /'wallpaperCount',\s*\(/);
  assert.match(meta, /'categories'/);
  assert.match(meta, /'authors'/);
  assert.match(meta, /'collections'/);
  assert.match(meta, /'notifications'/);
  assert.match(meta, /'plans'/);
  assert.match(meta, /'ads'/);
  assert.doesNotMatch(meta, /'wallpapers'\s*,/);
});

test('wallpaper_page returns the complete client wallpaper shape in bounded pages', () => {
  const page = migration.slice(migration.indexOf('create or replace function wallpaper_page'));
  for (const field of ["'uid'", "'id'", "'title'", "'type'", "'category'", "'categories'", "'author'", "'tags'", "'added'", "'likes'", "'media'"]) {
    assert.ok(page.includes(field), `page record contains ${field}`);
  }
  assert.match(page, /limit least\(greatest\(coalesce\(p_limit, 48\), 1\), 100\)/i);
  assert.match(page, /offset least\(greatest\(coalesce\(p_offset, 0\), 0\), 100000\)/i);
  assert.match(page, /order by l\.week desc, w\.created_at desc, w\.id desc/i);
});

test('cloud startup loads the first 48 rows and falls back for older Supabase deployments', () => {
  assert.match(app, /this\.rpc\('catalog_meta_json'\)/);
  assert.match(app, /p_limit:this\.pageSize,p_offset:0/);
  assert.match(app, /pageSize:48/);
  assert.match(app, /this\.rpc\('catalog_json'\)/);
  assert.match(app, /_paged:1/);
});

test('infinite scrolling requests another page and keeps a retry action on failure', () => {
  const loader = functionBody(app, 'loadMore', '/* ===== v3: Zedge-style type pages');
  assert.match(loader, /DB\.nextPage\(\)/);
  assert.match(loader, /appendCatalogPage\(rows\)/);
  assert.match(loader, /retryMore/);
  assert.match(app, /else if\(a==='retryMore'\)/);
});

test('full-index views fetch remaining pages on demand while search stays paged', () => {
  assert.match(app, /function ensureAllCatalog\(\)/);
  assert.match(app, /while\(DB\.hasMore\(\)\)/);
  assert.match(app, /ui\.tab==='popular'/);
  assert.match(app, /'cat','tcat','col','author','cpop'/);
  assert.doesNotMatch(functionBody(app, 'needsFullCatalog', 'function ensureAllCatalog'), /'sres'/);
  assert.match(app, /if\(ui\.q&&cloudMoreAvailable\)/);
});

test('app cache is kept as fetched pages and a partial cache does not offer unavailable pages offline', () => {
  assert.match(app, /this\.cache\(Object\.assign\(\{\},st\.meta,\{wallpapers:st\.rows,_cloud:1,_paged:1,_paging:/);
  assert.match(app, /cloudMoreAvailable=!!\(isPaged&&DB\.hasMore\(\)\)/);
});

test('release assets all carry the new app version', () => {
  const version = (html.match(/window\.APP_VER="([0-9.]+)"/) || [])[1];
  assert.match(version, /^\d+\.\d+\.\d+$/);
  for (const name of ['errlog', 'analytics', 'rum', 'app']) {
    assert.match(html, new RegExp(`${name}\\.js\\?v=${version.replace(/\\./g, '\\.')}`));
  }
});

test('paged startup rejects an impossible empty first page when metadata reports wallpapers', () => {
  assert.match(app, /if\(total>0&&!rows\.length\)throw new Error\('metadata reports wallpapers but the first page is empty'\)/);
});

test('page query adds an index for wallpaper popularity aggregation', () => {
  assert.match(migration, /create index if not exists favorites_wallpaper_created_idx\s+on favorites \(wallpaper_id, created_at desc\)/i);
});

test('unknown category records from later pages are preserved under Other instead of dropped', () => {
  assert.match(app, /if\(!ct\)\{ct=cm\[OTH\].*CATS\.push\(\[OTH,'سایر',200,260\]\)\}/s);
});
