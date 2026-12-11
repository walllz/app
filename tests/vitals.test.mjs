import { test } from 'node:test';
import assert from 'node:assert/strict';
import { writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { VITALS, rate } from '../config/perf-budget.mjs';
import { percentile, parseSamples, evaluateSamples, fromLighthouse, failures, format } from '../tools/check-vitals.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const run = (...a) => spawnSync(process.execPath, [join(here, '../tools/check-vitals.mjs'), ...a], { encoding: 'utf8' });

test('limits are the published Core Web Vitals thresholds', () => {
  assert.deepEqual([VITALS.lcp.good, VITALS.inp.good, VITALS.cls.good], [2500, 200, 0.1]);
  assert.deepEqual([VITALS.lcp.poor, VITALS.inp.poor, VITALS.cls.poor], [4000, 500, 0.25]);
});

test('rate: the limit itself is good; above it needs improvement; above poor is poor; junk is unknown', () => {
  assert.equal(rate('lcp', 2500), 'good');
  assert.equal(rate('lcp', 2501), 'needs-improvement');
  assert.equal(rate('lcp', 4001), 'poor');
  assert.equal(rate('cls', 0.1), 'good');
  assert.equal(rate('cls', 0.26), 'poor');
  assert.equal(rate('inp', NaN), 'unknown');
  assert.equal(rate('fid', 10), 'unknown');
});

test('percentile: nearest rank, ignores non-numbers, empty is null', () => {
  assert.equal(percentile([1, 2, 3, 4], 75), 3);
  assert.equal(percentile([5], 75), 5);
  assert.equal(percentile([], 75), null);
  assert.equal(percentile([10, 'x', NaN, 20], 50), 10);
});

test('parseSamples: reads metric or name, counts bad lines, rejects negatives and unknown metrics', () => {
  const { samples, skipped } = parseSamples('{"metric":"LCP","value":1800,"route":"home"}\n{"name":"cls","value":0.05}\nnot json\n{"metric":"FID","value":5}\n{"metric":"INP","value":-1}\n\n');
  assert.equal(samples.length, 2);
  assert.equal(skipped, 3);
  assert.equal(samples[1].metric, 'cls');
});

test('evaluateSamples: judged at p75, so a slow tail above 25% fails and a smaller one does not', () => {
  const fast = Array.from({ length: 80 }, () => ({ metric: 'lcp', value: 1500, route: '' }));
  const slow = Array.from({ length: 20 }, () => ({ metric: 'lcp', value: 6000, route: '' }));
  assert.equal(evaluateSamples([...fast, ...slow])[0].rating, 'good'); // 20% slow
  const slow30 = Array.from({ length: 30 }, () => ({ metric: 'lcp', value: 6000, route: '' }));
  assert.equal(evaluateSamples([...fast.slice(0, 70), ...slow30])[0].rating, 'poor'); // 30% slow
});

test('evaluateSamples: per route when asked', () => {
  const s = [{ metric: 'lcp', value: 1000, route: 'home' }, { metric: 'lcp', value: 5000, route: 'viewer' }];
  const rows = evaluateSamples(s, { byRoute: true });
  assert.deepEqual(rows.map((r) => [r.route, r.rating]), [['home', 'good'], ['viewer', 'poor']]);
  assert.equal(evaluateSamples(s).length, 1);
});

const lhr = (lcp, cls, tbt) => ({ audits: { 'largest-contentful-paint': { numericValue: lcp }, 'cumulative-layout-shift': { numericValue: cls }, 'total-blocking-time': { numericValue: tbt } } });

test('lighthouse: median of runs; TBT is marked as the INP stand-in', () => {
  const rows = fromLighthouse([lhr(2000, 0.02, 100), lhr(9000, 0.5, 900), lhr(2200, 0.03, 120)]);
  const by = Object.fromEntries(rows.map((r) => [r.metric, r]));
  assert.equal(by.lcp.value, 2200);
  assert.equal(by.lcp.rating, 'good');
  assert.equal(by.inp.proxy, true);
  assert.equal(by.inp.value, 120);
  assert.match(format(rows), /TBT~INP/);
  assert.equal(failures(rows).length, 0);
});

test('lighthouse: missing audits give no data, not a pass', () => {
  const rows = fromLighthouse([{ audits: {} }]);
  assert.ok(rows.every((r) => r.value === null && r.rating === 'unknown'));
});

test('CLI: exit 0 when good, 1 when above a limit (0 with --warn-only), 2 on bad input', () => {
  const d = mkdtempSync(join(tmpdir(), 'vit-'));
  const good = join(d, 'good.jsonl');
  const bad = join(d, 'bad.jsonl');
  writeFileSync(good, ['LCP:1200', 'INP:90', 'CLS:0.01'].map((x) => JSON.stringify({ metric: x.split(':')[0], value: +x.split(':')[1] })).join('\n'));
  writeFileSync(bad, ['LCP:3000', 'INP:90', 'CLS:0.01'].map((x) => JSON.stringify({ metric: x.split(':')[0], value: +x.split(':')[1] })).join('\n'));
  assert.equal(run('--samples', good).status, 0);
  const b = run('--samples', bad);
  assert.equal(b.status, 1);
  assert.match(b.stdout, /needs-improvement/);
  assert.equal(run('--samples', bad, '--warn-only').status, 0);
  assert.equal(run('--samples', join(d, 'missing.jsonl')).status, 2);
  assert.equal(run().status, 2);
});
