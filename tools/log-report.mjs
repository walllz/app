#!/usr/bin/env node
// Reads structured log lines (one JSON object per line) and summarises them. Stdlib only.
//   <any export of the function logs as JSON lines> | node tools/log-report.mjs -
//   (how the logs are exported depends on your Supabase plan or log drain; not verified here)
//   node tools/log-report.mjs api.log --max-error-rate 0.02 --max-p95-ms 1500
// Exit 1 when a threshold is crossed (use it in a scheduled workflow to alert).
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export function parseLines(text) {
  const out = [];
  for (const line of String(text).split('\n')) {
    const t = line.trim();
    if (!t.startsWith('{')) continue;
    try {
      out.push(JSON.parse(t));
    } catch (e) {
      /* not one of ours: skip */
    }
  }
  return out;
}

export function percentile(sorted, p) {
  if (!sorted.length) return null;
  const i = Math.min(sorted.length - 1, Math.max(0, Math.ceil((p / 100) * sorted.length) - 1));
  return sorted[i];
}

/** stable id for "the same error": event + error name + message with digits removed */
export function fingerprint(rec) {
  const msg = String(rec.error?.message ?? rec.msg ?? '').toLowerCase().replace(/\d+/g, '0').slice(0, 120);
  const s = [rec.event, rec.error?.name ?? '', msg].join('|');
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0;
  return h.toString(36);
}

export function summarize(records) {
  const byLevel = {};
  const byEvent = {};
  const routes = {};
  const errors = {};
  const durations = [];
  let requests = 0, fails = 0;
  for (const r of records) {
    byLevel[r.level] = (byLevel[r.level] || 0) + 1;
    byEvent[r.event] = (byEvent[r.event] || 0) + 1;
    if (r.level === 'error' || r.level === 'warn') {
      const fp = fingerprint(r);
      const e = (errors[fp] ||= { fingerprint: fp, event: r.event, message: r.error?.message ?? '', count: 0, route: r.route ?? null });
      e.count++;
    }
    if (r.event === 'http.request' || r.event === 'api.error' || r.event === 'api.backend_error') {
      if (r.event === 'http.request') {
        requests++;
        const key = r.route || r.template || 'unknown';
        const rt = (routes[key] ||= { count: 0, errors: 0, durations: [] });
        rt.count++;
        if (typeof r.duration_ms === 'number') {
          rt.durations.push(r.duration_ms);
          durations.push(r.duration_ms);
        }
        if (r.status >= 500) {
          rt.errors++;
          fails++;
        }
      }
    }
  }
  const sortedAll = [...durations].sort((a, b) => a - b);
  const routeSummary = Object.fromEntries(
    Object.entries(routes).map(([k, v]) => {
      const d = [...v.durations].sort((a, b) => a - b);
      return [k, { count: v.count, errors: v.errors, error_rate: v.count ? v.errors / v.count : 0, p50_ms: percentile(d, 50), p95_ms: percentile(d, 95) }];
    })
  );
  return {
    total: records.length,
    by_level: byLevel,
    by_event: byEvent,
    requests,
    server_errors: fails,
    error_rate: requests ? fails / requests : 0,
    p50_ms: percentile(sortedAll, 50),
    p95_ms: percentile(sortedAll, 95),
    routes: routeSummary,
    top_errors: Object.values(errors).sort((a, b) => b.count - a.count).slice(0, 10),
  };
}

/** returns the list of threshold breaches; empty = healthy. minRequests avoids alerting on tiny samples */
export function evaluate(summary, { maxErrorRate = 0.02, maxP95Ms = 1500, minRequests = 20 } = {}) {
  const alerts = [];
  if (summary.requests < minRequests) return alerts;
  if (summary.error_rate > maxErrorRate) alerts.push(`server error rate ${(summary.error_rate * 100).toFixed(1)}% > ${(maxErrorRate * 100).toFixed(1)}%`);
  if (summary.p95_ms !== null && summary.p95_ms > maxP95Ms) alerts.push(`p95 latency ${summary.p95_ms} ms > ${maxP95Ms} ms`);
  return alerts;
}

function main() {
  const args = process.argv.slice(2);
  const arg = (n) => (args.includes(n) ? args[args.indexOf(n) + 1] : null);
  const src = args.find((a, i) => !a.startsWith('--') && (i === 0 || !args[i - 1].startsWith('--')));
  if (!src) {
    console.error('usage: node tools/log-report.mjs <file|-> [--max-error-rate 0.02] [--max-p95-ms 1500] [--min-requests 20] [--json]');
    process.exit(2);
  }
  const text = src === '-' ? readFileSync(0, 'utf8') : readFileSync(src, 'utf8');
  const summary = summarize(parseLines(text));
  const alerts = evaluate(summary, {
    maxErrorRate: arg('--max-error-rate') ? Number(arg('--max-error-rate')) : undefined,
    maxP95Ms: arg('--max-p95-ms') ? Number(arg('--max-p95-ms')) : undefined,
    minRequests: arg('--min-requests') ? Number(arg('--min-requests')) : undefined,
  });
  if (args.includes('--json')) {
    console.log(JSON.stringify({ summary, alerts }, null, 2));
  } else {
    console.log(`${summary.total} line(s), ${summary.requests} request(s), ${summary.server_errors} server error(s)`);
    console.log(`latency p50 ${summary.p50_ms ?? '-'} ms, p95 ${summary.p95_ms ?? '-'} ms`);
    for (const [route, r] of Object.entries(summary.routes)) {
      console.log(`  ${route.padEnd(24)} ${String(r.count).padStart(6)} req  ${String(r.errors).padStart(4)} 5xx  p95 ${r.p95_ms ?? '-'} ms`);
    }
    if (summary.top_errors.length) {
      console.log('top errors:');
      for (const e of summary.top_errors) console.log(`  ${String(e.count).padStart(4)}x ${e.event} ${e.message.slice(0, 100)} [${e.fingerprint}]`);
    }
    for (const a of alerts) console.log('ALERT ' + a);
    if (!alerts.length) console.log('no threshold crossed');
  }
  process.exit(alerts.length ? 1 : 0);
}

if (import.meta.url === `file://${process.argv[1]}`) main();
