// Analytics dashboard, step 1: the admin page reads only what migrations 009 and 020 provide, with the same names.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join, dirname } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(root, p), 'utf8');
const admin = read('admin.html');
const m20 = read('supabase/migrations/020_admin_ranking.sql');

test('migration 020 defines the admin ranking with admin-only access', () => {
  assert.match(m20, /create or replace function admin_wallpaper_ranking\(p_days int default 30, p_limit int default 300\)/);
  assert.match(m20, /if not is_admin\(\) then raise exception 'admin only'/);
  assert.match(m20, /revoke execute on function admin_wallpaper_ranking\(int, int\) from public, anon;/);
  assert.match(m20, /grant  execute on function admin_wallpaper_ranking\(int, int\) to authenticated;/);
});

test('admin analytics page calls the RPCs with the parameter names they declare', () => {
  assert.match(admin, /CL\.rest\.rpc\('admin_wallpaper_ranking',\{p_days:days,p_limit:300\}\)/);
  assert.match(admin, /CL\.rest\.rpc\('analytics_summary',\{p_days:days\}\)/);
  const m9 = read('supabase/migrations/009_analytics.sql');
  assert.match(m9, /function analytics_summary\(p_days int default 7\)/);
});

test('admin analytics page is in the navigation and the view is registered', () => {
  assert.match(admin, /\['analytics','Analytics'\]/);
  assert.match(admin, /VIEW\.analytics=async function\(\)/);
  assert.match(admin, /after\.analytics=function\(\)/);
});

test('the page escapes every wallpaper title and slug', () => {
  const block = admin.slice(admin.indexOf('VIEW.analytics=async'), admin.indexOf('after.analytics='));
  assert.match(block, /esc\(r\.title\|\|r\.slug\)/);
  assert.match(block, /esc\(r\.slug\)/);
  assert.match(block, /esc\(r\.category\|\|'—'\)/);
  assert.doesNotMatch(block, /innerHTML|\$\{r\.title\}/);
});
