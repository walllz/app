/* Wallzz - product analytics dashboard and privacy checks. Run in CI with the other quality tests. */
const fs = require('fs'), path = require('path'), assert = require('assert');
const root = path.join(__dirname, '..', '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const T = [];
const test = (n, f) => T.push([n, f]);

const sql = read('supabase/migrations/017_product_analytics.sql');
const executableSql = sql.replace(/--[^\n]*/g, '');
const admin = read('admin.html');
const app = read('app.js');
const analytics = read('analytics.js');
const rum = read('rum.js');

 test('migration extends only bounded analytics events and route names', () => {
  assert.match(sql, /recommend_view/);
  assert.match(sql, /recommend_open/);
  assert.match(sql, /'for_you'/);
  assert.match(sql, /'search'/);
  assert.doesNotMatch(executableSql, /\b(user_id|session_id|visitor_id|search_term|referrer)\b/i);
});

test('trend and RUM overview RPCs are admin-only and not executable by anon/public', () => {
  for (const fn of ['analytics_timeseries', 'rum_overview']) {
    const start = sql.indexOf('create or replace function ' + fn);
    assert.ok(start >= 0, fn + ' exists');
    const body = sql.slice(start, sql.indexOf('$$;', start) + 3);
    assert.match(body, /if not is_admin\(\) then raise exception 'admin only'/);
    if (fn === 'analytics_timeseries') assert.match(body, /generate_series/);
    assert.match(sql.slice(sql.indexOf('revoke execute on function ' + fn), sql.indexOf('grant execute on function ' + fn)), /from public, anon/);
  }
});

test('RUM percentages exclude intentionally unrated trend metrics and percentiles cast to numeric', () => {
  assert.match(sql, /round\(\(percentile_cont\(0\.75\)[\s\S]*?\)\:\:numeric/);
  assert.match(sql, /case when count\(s\.rating\) = 0 then null[\s\S]*?count\(s\.rating\)/);
  assert.ok((sql.match(/case when count\(s\.rating\) = 0 then null/g) || []).length >= 2);
});

test('event tracking prefers app route names and records For You events without identifiers', () => {
  assert.match(analytics, /recommend_view: 1, recommend_open: 1/);
  assert.match(analytics, /W\.WZ_ROUTE/);
  assert.match(analytics, /recommend_view.*recommend_open.*for_you/s);
  assert.match(analytics, /ev === 'view' \? 'w'/);
  assert.match(app, /wzSetAnalyticsRoute\(\)/);
  assert.match(app, /ui\.d!=null\?'w'/);
  assert.match(app, /wzEv\('recommend_view'\)/);
  assert.match(app, /wzEv\('recommend_open'\)/);
  assert.doesNotMatch(analytics, /p_user_id|p_session_id|p_visitor_id/);
});

test('RUM recognizes SPA route labels without sending a URL or identity', () => {
  assert.match(rum, /W\.WZ_ROUTE/);
  assert.match(rum, /for_you/);
  assert.match(rum, /ROUTE_OF\[h\] \|\| ROUTE_OF\[h\.split/);
  assert.doesNotMatch(rum, /user_id|session_id|visitor_id|p_url/);
});

test('admin analytics dashboard verifies administrator before requesting metrics', () => {
  assert.match(admin, /\['analytics','Analytics'\]/);
  const view = admin.slice(admin.indexOf('VIEW.analytics=async function'), admin.indexOf('after.analytics=function'));
  const gate = view.indexOf("CL.rest.rpc('is_admin')");
  const data = view.indexOf('Promise.all');
  assert.ok(gate >= 0 && data > gate, 'admin check must precede analytics RPCs');
  for (const fn of ['analytics_summary', 'analytics_timeseries', 'rum_overview', 'rum_summary', 'rum_ads_impact', 'error_summary']) assert.ok(view.includes("'" + fn + "'") || view.includes("call('" + fn + "'"), fn + ' is displayed');
  assert.match(view, /cannot calculate unique visitors, DAU\/MAU, individual retention or revenue attribution/i);
  assert.match(view, /Top routes \(event counts\)/);
  assert.match(view, /Device mix \(event counts\)/);
  assert.match(view, /esc\(x\)/, 'dynamic RPC errors must be escaped');
});

test('version and changelog identify analytics dashboard release', () => {
  const sw = read('sw.js'), html = read('index.html'), log = read('CHANGELOG.md');
  assert.match(sw, /VER='1\.9\.143'/);
  assert.match(html, /APP_VER="1\.9\.143"/);
  assert.match(log, /## 1\.9\.142 - 2026-12-12/);
  assert.ok(fs.existsSync(path.join(root, 'supabase/migrations/017_product_analytics.sql')));
});

let fails = 0;
for (const [name, fn] of T) {
  try { fn(); console.log('ok   ' + name); }
  catch (e) { fails++; console.log('FAIL ' + name + '\n     ' + e.message); }
}
console.log(fails ? fails + ' failed' : 'all ' + T.length + ' passed');
process.exit(fails ? 1 : 0);
