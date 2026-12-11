import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseCommit, renderSection } from '../tools/changelog.mjs';
import { lint } from '../tools/commit-lint.mjs';
import { parseTag, nextVersion, cmp } from '../tools/release-version.mjs';
import { checkRelease } from '../tools/check-release.mjs';
import { runSmoke, CHECKS } from '../tools/smoke-test.mjs';

test('tags: only vX.Y.Z is accepted', () => {
  assert.equal(parseTag('v1.9.94').version, '1.9.94');
  assert.equal(parseTag('1.9.94'), null);
  assert.equal(parseTag('v1.9'), null);
  assert.equal(parseTag('v1.9.94-beta'), null);
});

test('versions compare numerically (1.10.0 > 1.9.94)', () => {
  assert.ok(cmp('1.10.0', '1.9.94') > 0);
  assert.equal(cmp('2.0.0', '2.0.0'), 0);
});

test('next version: breaking -> major, feat -> minor, otherwise patch', () => {
  assert.equal(nextVersion('1.9.94', [{ type: 'fix', breaking: false }]), '1.9.95');
  assert.equal(nextVersion('1.9.94', [{ type: 'fix' }, { type: 'feat' }]), '1.10.0');
  assert.equal(nextVersion('1.9.94', [{ type: 'feat', breaking: true }]), '2.0.0');
});

test('commit parsing: type, scope, breaking via ! or BREAKING CHANGE footer, non-conventional kept as null', () => {
  assert.deepEqual(parseCommit('feat(api): add /v1/events'), { type: 'feat', scope: 'api', subject: 'add /v1/events', breaking: false, raw: 'feat(api): add /v1/events' });
  assert.equal(parseCommit('fix!: drop legacy field').breaking, true);
  assert.equal(parseCommit('update stuff\n\nBREAKING CHANGE: x').breaking, true);
  assert.equal(parseCommit('update stuff').type, null);
});

test('changelog section: breaking first, then grouped types, Other last', () => {
  const s = renderSection({
    version: '2.0.0', date: '2027-01-01',
    commits: [
      parseCommit('fix(app): crash on empty feed'),
      parseCommit('feat!: new envelope'),
      parseCommit('chore: bump deps'),
      parseCommit('feat(sw): offline page'),
    ],
  });
  assert.match(s, /^## 2\.0\.0 - 2027-01-01/);
  const order = ['### Breaking', '### Added', '### Fixed', '### Other'].map((h) => s.indexOf(h));
  assert.ok(order.every((i, k) => i >= 0 && (k === 0 || i > order[k - 1])), s);
  assert.match(s, /- \*\*sw:\*\* offline page/);
  assert.equal(s.split('new envelope').length - 1, 1, 'a breaking change is listed once');
});

test('commit lint: accepts conventional subjects, rejects the rest, skips merges and reverts', () => {
  assert.deepEqual(lint(['feat(api): add events', 'fix: small thing', 'Merge branch main', 'Revert "feat: x"']), []);
  const bad = lint(['update stuff', 'feat:ab', 'wip']);
  assert.equal(bad.length, 3);
});

test('release check: consistent files pass; each mismatch is named', () => {
  const good = {
    'sw.js': "const VER='1.9.94',V='walls-'+VER;",
    'index.html': '<script>window.APP_VER="1.9.94"</script><script defer src="errlog.js?v=1.9.94"></script><script defer src="analytics.js?v=1.9.94"></script><script defer src="rum.js?v=1.9.94"></script><script defer src="app.js?v=1.9.94"></script>',
    'CHANGELOG.md': '# Changelog\n\n## 1.9.94 - 2026-12-11\n',
  };
  assert.deepEqual(checkRelease({ tag: 'v1.9.94', files: good }).errors, []);
  const bad = checkRelease({ tag: 'v1.9.95', files: good });
  assert.ok(bad.errors.some((e) => /sw\.js VER is 1\.9\.94/.test(e)));
  assert.ok(bad.errors.some((e) => /CHANGELOG\.md has no section/.test(e)));
  const oldApp = { ...good, 'index.html': good['index.html'].replace('app.js?v=1.9.94', 'app.js?v=1.9.93') };
  assert.ok(checkRelease({ tag: 'v1.9.94', files: oldApp }).errors.some((e) => /app\.js\?v=1\.9\.93/.test(e)));
  assert.ok(checkRelease({ tag: 'release-2', files: good }).errors[0].includes('must look like'));
});

test('smoke test: passes against a server that behaves, reports each failure', async () => {
  const good = async (url, opts) => {
    const u = new URL(url);
    const p = u.pathname.replace(/^\/functions\/v1\/api/, '');
    if (u.pathname === '/functions/v1/api/wallpapers') return new Response(null, { status: 308, headers: { location: '/functions/v1/api/v1/wallpapers?limit=1' } });
    if (p === '/v1/wallpapers' && u.search === '?limit=1') {
      return new Response(JSON.stringify({ data: [], paging: { limit: 1, offset: 0, next_offset: null } }), { status: 200, headers: { 'content-type': 'application/json', 'x-api-version': 'v1' } });
    }
    if (p === '/v1/wallpapers' && u.search === '?limit=9999') return new Response('{"type":"x"}', { status: 400, headers: { 'content-type': 'application/problem+json' } });
    if (p.startsWith('/v1/wallpapers/')) return new Response('{}', { status: 404, headers: { 'content-type': 'application/problem+json' } });
    if (p === '/v1/sitemap-entries') return new Response('{"data":[]}', { status: 200, headers: { 'content-type': 'application/json' } });
    return new Response('nope', { status: 500 });
  };
  // the base is the Edge Function root, so the checks are relative to it; the fake server sees the full path
  const ok = await runSmoke('https://x.example/functions/v1/api/', good);
  assert.equal(ok.length, CHECKS.length);
  assert.ok(ok.every((r) => r.ok), JSON.stringify(ok));
  const broken = async () => new Response('<html>', { status: 503, headers: { 'content-type': 'text/html' } });
  const bad = await runSmoke('https://x.example/api', broken);
  assert.ok(bad.every((r) => !r.ok));
  assert.match(bad[0].problems.join(';'), /status 503/);
});

test('smoke test: a network failure is reported as a failed check, not a crash', async () => {
  const offline = async () => { throw new TypeError('fetch failed'); };
  const r = await runSmoke('https://x.example/api', offline);
  assert.equal(r.length, CHECKS.length);
  assert.ok(r.every((x) => !x.ok && /network error/.test(x.problems[0])));
});
