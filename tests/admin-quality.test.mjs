// Analytics dashboard, step 2: speed by device and errors by version, admin only, same names in page and migration.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join, dirname } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(root, p), 'utf8');
const admin = read('admin.html');
const m21 = read('supabase/migrations/021_quality_views.sql');

test('migration 021 defines both functions, admin only', () => {
  assert.match(m21, /create or replace function rum_by_device\(p_days int default 7\)/);
  assert.match(m21, /create or replace function quality_by_version\(p_days int default 7\)/);
  assert.equal((m21.match(/if not is_admin\(\) then raise exception 'admin only'/g) || []).length, 2);
  assert.equal((m21.match(/revoke execute on function \w+\(int\) from public, anon;/g) || []).length, 2);
});

test('the page calls the two functions with the parameter name they declare', () => {
  assert.match(admin, /CL\.rest\.rpc\('rum_by_device',\{p_days:days\}\)/);
  assert.match(admin, /CL\.rest\.rpc\('quality_by_version',\{p_days:days\}\)/);
});

test('the page is in the navigation and every value is escaped', () => {
  assert.match(admin, /\['quality','Speed &amp; errors'\]|\['quality','Speed & errors'\]/);
  const block = admin.slice(admin.indexOf('VIEW.quality=async'), admin.indexOf('after.quality='));
  assert.match(block, /esc\(r\.ver\)/);
  assert.match(block, /esc\(name\)/);
  assert.doesNotMatch(block, /innerHTML|\$\{r\.ver\}/);
});
