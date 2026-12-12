/* Wallzz - paged catalog guard. Run: node quality/tests/paged-catalog.test.js
   The startup path must use the light catalog + the first page, and the rest must come page by page. */
const fs = require('fs'), path = require('path'), assert = require('assert');
const root = path.join(__dirname, '..', '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const app = ['services/catalog-source.js','services/image-loader.js','app.js'].map(read).join('\n'), mig = read('supabase/migrations/016_catalog_paged.sql');
const T = [];
T.push(['migration 016 defines catalog_light and wallpaper_feed', () => {
  assert(/create or replace function catalog_light\(\)/.test(mig));
  assert(/create or replace function wallpaper_feed\(p_offset int default 0, p_limit int default 24\)/.test(mig));
  assert(/least\(greatest\(coalesce\(p_limit, 24\), 1\), 100\)/.test(mig), 'page size must be capped at 100');
}]);
T.push(['catalog_light returns no wallpapers', () => {
  const body = mig.slice(mig.indexOf('function catalog_light'), mig.indexOf('grant execute on function catalog_light'));
  assert(!/'wallpapers'/.test(body), 'catalog_light must not return wallpapers');
}]);
T.push(['startup uses light catalog and the first page only', () => {
  assert(/rpc\('catalog_light'\)/.test(app));
  assert(/rpc\('wallpaper_feed',\{p_offset:0,p_limit:24\}\)/.test(app));
  assert(!/rpc\('catalog_json'\)/.test(app.slice(app.indexOf('fromSupabase(){'), app.indexOf('fromSupabase(){') + 400)), 'startup still loads catalog_json');
}]);
T.push(['rest of the wallpapers load page by page', () => {
  assert(/window\.BOOT\.more=function/.test(app));
  assert(/rpc\('wallpaper_feed',\{p_offset:off,p_limit:60\}\)/.test(app));
}]);
T.push(['partial catalog is never cached', () => {
  assert(/if\(!j\._partial\)DB\.cache\(j\)/.test(app));
  assert(/if\(!c\._partial\)\{DB\.cache\(c\)\}/.test(app));
}]);
let fails = 0;
for (const [n, f] of T) { try { f(); console.log('ok   ' + n); } catch (e) { fails++; console.log('FAIL ' + n + '\n     ' + e.message); } }
console.log(fails ? fails + ' failed' : 'all ' + T.length + ' passed');
process.exit(fails ? 1 : 0);
