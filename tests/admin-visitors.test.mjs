// Analytics dashboard, step 5: anonymous visitor hashes. Checks the rules that make the counts private, not just that they run.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join, dirname } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(root, p), 'utf8');
const admin = read('admin.html');
const m24 = read('supabase/migrations/024_visitors.sql');
const privacy = read('privacy.html');

test('only a hash is written per visit; the raw IP and browser string are never inserted', () => {
  assert.match(m24, /insert into visit_ids \(day, h\) values \(current_date, h\) on conflict do nothing;/);
  assert.doesNotMatch(m24, /insert into visit_ids[^;]*\bip\b/);
  assert.doesNotMatch(m24, /insert into visit_ids[^;]*\bua\b/);
  assert.match(m24, /encode\(sha256\(convert_to\(s \|\| '\|' \|\| ip \|\| '\|' \|\| coalesce\(left\(ua, 300\), ''\), 'UTF8'\)\), 'hex'\)/);
});

test('salts of earlier months are deleted, and hashes are kept at most 35 days', () => {
  assert.match(m24, /delete from visit_salts where month < date_trunc\('month', current_date\)::date;/);
  assert.match(m24, /delete from visit_ids where day < current_date - 35;/);
});

test('visitor tables are invisible to the API and the admin functions are admin only', () => {
  assert.match(m24, /revoke all on visit_salts from anon, authenticated;/);
  assert.match(m24, /revoke all on visit_ids   from anon, authenticated;/);
  assert.equal((m24.match(/if not is_admin\(\) then raise exception 'admin only'/g) || []).length, 2);
});

test('the admin page reads the two functions and is registered', () => {
  assert.match(admin, /CL\.rest\.rpc\('visit_summary',\{p_days:days\}\)/);
  assert.match(admin, /CL\.rest\.rpc\('visit_month_to_date',\{\}\)/);
  assert.match(admin, /\['visitors','Visitors'\]/);
});

test('the privacy page describes the anonymous counts in both languages', () => {
  assert.match(privacy, /آمار ناشناس استفاده/);
  assert.match(privacy, /Anonymous usage counts/);
  assert.match(privacy, /Do Not Track یا Global Privacy Control/);
  assert.match(privacy, /Do Not Track or Global Privacy Control is on/);
});
