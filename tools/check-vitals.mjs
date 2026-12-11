#!/usr/bin/env node
// Checks Core Web Vitals against config/perf-budget.mjs. Two kinds of input:
//
//   field (real users)   node tools/check-vitals.mjs --samples vitals.jsonl
//        one JSON object per line: {"metric":"LCP","value":1800,"route":"home"}  (metric: LCP, INP or CLS; ms, ms, unitless)
//        judged at the 75th percentile, per metric (and per route with --by-route)
//
//   lab (Lighthouse)     node tools/check-vitals.mjs --lighthouse run1.json run2.json run3.json
//        Lighthouse JSON reports (--output=json). Median of the runs. INP is not measured in a page-load run:
//        Total Blocking Time is reported instead and judged against the INP limit, marked as a stand-in.
//
// Exit code 1 when a metric is above its "good" limit, 0 otherwise. --warn-only always exits 0.
import { readFileSync } from 'node:fs';
import { VITALS, PERCENTILE, LAB_PROXY, rate } from '../config/perf-budget.mjs';

export function percentile(values, p) {
  const s = values.filter((v) => typeof v === 'number' && Number.isFinite(v)).sort((a, b) => a - b);
  if (!s.length) return null;
  return s[Math.min(s.length - 1, Math.max(0, Math.ceil((p / 100) * s.length) - 1))];
}

export function parseSamples(text) {
  const out = [];
  let bad = 0;
  for (const line of String(text).split(/\r?\n/)) {
    if (!line.trim()) continue;
    try {
      const r = JSON.parse(line);
      const metric = String(r.metric || r.name || '').toLowerCase();
      if (VITALS[metric] && typeof r.value === 'number' && Number.isFinite(r.value) && r.value >= 0) out.push({ metric, value: r.value, route: r.route || '' });
      else bad++;
    } catch (e) {
      bad++;
    }
  }
  return { samples: out, skipped: bad };
}

/** per metric (and optionally per route): count, p75, rating */
export function evaluateSamples(samples, { byRoute = false, p = PERCENTILE } = {}) {
  const groups = new Map();
  for (const s of samples) {
    const key = s.metric + '|' + (byRoute ? s.route : '');
    if (!groups.has(key)) groups.set(key, { metric: s.metric, route: byRoute ? s.route : '', values: [] });
    groups.get(key).values.push(s.value);
  }
  return [...groups.values()]
    .map((g) => {
      const value = percentile(g.values, p);
      return { metric: g.metric, route: g.route, n: g.values.length, value, rating: rate(g.metric, value), proxy: false };
    })
    .sort((a, b) => a.metric.localeCompare(b.metric) || a.route.localeCompare(b.route));
}

export function fromLighthouse(reports) {
  const pick = (lhr, id) => lhr && lhr.audits && lhr.audits[id] && lhr.audits[id].numericValue;
  const rows = [];
  const spec = [
    ['lcp', 'largest-contentful-paint', false],
    ['cls', 'cumulative-layout-shift', false],
    ['inp', LAB_PROXY.inp.audit, true],
  ];
  for (const [metric, audit, proxy] of spec) {
    const vals = reports.map((r) => pick(r, audit)).filter((v) => typeof v === 'number');
    const value = percentile(vals, 50);
    rows.push({ metric, route: '', n: vals.length, value, rating: rate(metric, value), proxy });
  }
  return rows;
}

export function failures(rows) {
  return rows.filter((r) => r.rating === 'needs-improvement' || r.rating === 'poor');
}

export function format(rows) {
  const fmt = (r) => {
    const v = VITALS[r.metric];
    if (r.value === null) return 'no data';
    return r.metric === 'cls' ? r.value.toFixed(3) : Math.round(r.value) + ' ' + v.unit;
  };
  const lines = ['metric        value        limit        rating              n'];
  for (const r of rows) {
    const v = VITALS[r.metric];
    const name = (r.proxy ? 'TBT~INP' : v.label) + (r.route ? ' ' + r.route : '');
    const limit = r.metric === 'cls' ? v.good : v.good + ' ' + v.unit;
    lines.push(`${name.padEnd(13)} ${fmt(r).padEnd(12)} ${String(limit).padEnd(12)} ${r.rating.padEnd(19)} ${r.n}`);
  }
  return lines.join('\n');
}

function main() {
  const args = process.argv.slice(2);
  const flag = (n) => args.includes(n);
  const after = (n) => {
    const i = args.indexOf(n);
    if (i < 0) return [];
    const out = [];
    for (let j = i + 1; j < args.length && !args[j].startsWith('--'); j++) out.push(args[j]);
    return out;
  };
  let rows;
  if (flag('--lighthouse')) {
    const files = after('--lighthouse');
    if (!files.length) return die('--lighthouse needs at least one JSON report');
    rows = fromLighthouse(files.map((f) => JSON.parse(readFileSync(f, 'utf8'))));
  } else if (flag('--samples')) {
    const [file] = after('--samples');
    if (!file) return die('--samples needs a file');
    const { samples, skipped } = parseSamples(readFileSync(file, 'utf8'));
    if (skipped) console.error(`skipped ${skipped} unreadable line(s)`);
    rows = evaluateSamples(samples, { byRoute: flag('--by-route') });
  } else return die('usage: check-vitals.mjs --samples file.jsonl [--by-route] | --lighthouse a.json [b.json ...] [--warn-only]');
  if (!rows.length || rows.every((r) => r.value === null)) return die('no data for LCP, INP or CLS');
  console.log(format(rows));
  const bad = failures(rows);
  if (bad.length && !flag('--warn-only')) {
    console.error(`\n${bad.length} metric(s) above the good limit`);
    process.exit(1);
  }
}

function die(msg) {
  console.error(msg);
  process.exit(2);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  try {
    main();
  } catch (e) {
    die(`cannot read input: ${e.message.split('\n')[0]}`);
  }
}
