/**
 * Structured logger. One JSON object per line, written to a sink (stdout by default).
 * Runs in Node and Deno: no imports beyond this folder, no globals except console and crypto.
 *
 *   const log = createLogger({ service: 'api', env: 'production', release: '1.9.94' });
 *   log.info('http.request', { route: 'listWallpapers', status: 200, duration_ms: 12 });
 *   const child = log.child({ request_id: 'abc12345' });
 *
 * Every line has: ts, level, service, env, release, event, plus the fields passed.
 * Strings are scrubbed (see redact.mjs). Error objects become { name, message, kind, status } and
 * a stack trace only outside production, and it is scrubbed and truncated too.
 */
import { sanitize } from './redact.mjs';

export const LEVELS = { debug: 10, info: 20, warn: 30, error: 40, silent: 99 };

export function consoleSink(line) {
  // eslint-disable-next-line no-console
  console.log(line);
}

export function createLogger({ service, env = 'development', release = '', level = 'info', sink = consoleSink, now = () => new Date(), context = {} }) {
  const min = LEVELS[level] ?? LEVELS.info;
  const base = { service, env, release };

  function emit(lvl, event, fields = {}) {
    if (LEVELS[lvl] < min) return;
    const f = { ...fields };
    if (f.error instanceof Error || (f.error && typeof f.error === 'object' && 'message' in f.error)) {
      const e = f.error;
      f.error = { name: e.name, message: sanitize(e.message, { max: 300 }), kind: e.kind, status: e.status };
      if (env !== 'production' && e.stack) f.error.stack = sanitize(e.stack, { max: 2000 });
    }
    const record = { ts: now().toISOString(), level: lvl, ...base, ...context, event, ...sanitize(f) };
    try {
      sink(JSON.stringify(record));
    } catch (err) {
      // logging must never break a request
    }
  }

  return {
    debug: (event, fields) => emit('debug', event, fields),
    info: (event, fields) => emit('info', event, fields),
    warn: (event, fields) => emit('warn', event, fields),
    error: (event, fields) => emit('error', event, fields),
    child: (extra) => createLogger({ service, env, release, level, sink, now, context: { ...context, ...extra } }),
  };
}

/** a logger that keeps lines in memory (tests, and the reporter's self-test) */
export function memorySink() {
  const lines = [];
  return { lines, sink: (l) => lines.push(l), parsed: () => lines.map((l) => JSON.parse(l)) };
}
