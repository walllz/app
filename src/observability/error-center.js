/**
 * Central error handling for the browser. Every error in the app ends up in handle(), from three doors:
 *
 *   1. global      window 'error' and 'unhandledrejection' (install())
 *   2. transport   http.js onError / onServerError   (silent: no message to the user)
 *   3. UI code     try { await services.catalog.load() } catch (e) { center.handle(e) }
 *
 * One call does four things, in this order:
 *   classify  -> kind, severity, whether it is reported, whether a retry makes sense
 *   log       -> one structured line (same shape as the server logs, service 'web')
 *   report    -> one row for client_errors (only server/unknown failures; noise, repeats and floods are dropped)
 *   notify    -> a short message in the user's language, with the request id when the server gave one
 *
 * No DOM, no globals except what install() is given, so it runs in Node tests.
 * Nothing here may throw into the caller: an error handler that fails would hide the original error.
 */
import { scrubString } from './redact.mjs';
import { createLogger } from './logger.mjs';

/** what each error kind means for the user and for us */
export const POLICY = {
  network: { severity: 'warn', report: false, retryable: true, key: 'network' },
  auth: { severity: 'warn', report: false, retryable: false, key: 'auth' },
  notfound: { severity: 'warn', report: false, retryable: false, key: 'notfound' },
  client: { severity: 'warn', report: false, retryable: false, key: 'client' },
  server: { severity: 'error', report: true, retryable: true, key: 'server' },
  unknown: { severity: 'error', report: true, retryable: false, key: 'unknown' },
};

export const MESSAGES = {
  fa: {
    network: 'اتصال اینترنت برقرار نیست. دوباره تلاش کنید.',
    auth: 'نشست شما منقضی شده است. دوباره وارد شوید.',
    notfound: 'مورد درخواستی پیدا نشد.',
    client: 'درخواست انجام نشد. ورودی را بررسی کنید.',
    ratelimit: 'درخواست‌ها زیاد بود. کمی بعد دوباره تلاش کنید.',
    server: 'سرور مشکل دارد. کمی بعد دوباره تلاش کنید.',
    unknown: 'مشکلی پیش آمد. اگر تکرار شد، کد پیگیری را به پشتیبانی بگویید.',
    ref: 'کد پیگیری',
  },
  en: {
    network: 'No internet connection. Please try again.',
    auth: 'Your session has expired. Please sign in again.',
    notfound: 'The requested item was not found.',
    client: 'The request failed. Check your input.',
    ratelimit: 'Too many requests. Please try again shortly.',
    server: 'The server has a problem. Please try again shortly.',
    unknown: 'Something went wrong. If it keeps happening, quote the reference to support.',
    ref: 'Reference',
  },
};

/** errors that say nothing about our code: browser quirks, extensions, user cancellations */
const NOISE = [
  /ResizeObserver loop/i,
  /^Script error\.?$/i,
  /\bAbortError\b/i,
  /The user aborted a request/i,
  /Non-Error promise rejection captured/i,
  /(chrome|moz|safari)-extension:\/\//i,
];

const MAX = { msg: 500, src: 300, stack: 4000, path: 300 };

/** same message with digits and ids removed, so "item 12 failed" and "item 98 failed" group together */
export function fingerprint(kind, message) {
  const base = scrubString(message || '', 200)
    .replace(/[0-9a-f]{8}-[0-9a-f-]{27}/gi, '#')
    .replace(/\d+/g, '#');
  let h = 5381;
  const s = kind + '|' + base;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0;
  return kind + '-' + h.toString(36);
}

/** anything thrown (Error, string, ErrorEvent, plain object, undefined) -> an Error-like with name, message, stack */
export function normalize(input) {
  if (input && typeof input === 'object' && typeof input.message === 'string' && ('name' in input || 'stack' in input || 'kind' in input)) return input;
  if (input && typeof input === 'object' && input.error && typeof input.error === 'object') return normalize(input.error); // ErrorEvent
  if (input && typeof input === 'object' && typeof input.message === 'string') return { name: 'Error', message: input.message };
  let text = '';
  try {
    text = typeof input === 'string' ? input : input === undefined ? 'undefined error' : JSON.stringify(input);
  } catch (e) {
    text = String(input);
  }
  return { name: 'NonError', message: text || 'unknown error' };
}

export function classify(err) {
  const kind = err && POLICY[err.kind] && err.name === 'AppError' ? err.kind : 'unknown';
  const base = POLICY[kind];
  if (kind === 'client' && err.status === 429) return { kind, ...base, key: 'ratelimit', retryable: true };
  return { kind, ...base };
}

export function messageFor(key, lang = 'fa', requestId = '') {
  const m = MESSAGES[lang] || MESSAGES.fa;
  const text = m[key] || m.unknown;
  return requestId ? `${text} (${m.ref}: ${requestId})` : text;
}

export function createErrorCenter({
  logger = createLogger({ service: 'web', level: 'warn' }),
  report = () => {},
  onNotice = () => {},
  getContext = () => ({}),
  getLang = () => 'fa',
  now = () => Date.now(),
  dedupeMs = 30000,
  maxReports = 10,
  windowMs = 60000,
  maxBreadcrumbs = 20,
} = {}) {
  const seen = new WeakMap(); // error object -> result, so the same error is logged and reported once
  const recent = new Map(); // fingerprint -> last time it was reported
  let sent = []; // times of recent reports (flood limit)
  let busy = false; // re-entrancy guard: a failure inside the handler must not start another round
  const crumbs = [];

  function breadcrumb(message, data) {
    crumbs.push({ t: now(), m: scrubString(message, 120), d: data === undefined ? undefined : scrubString(JSON.stringify(data) || '', 200) });
    if (crumbs.length > maxBreadcrumbs) crumbs.shift();
  }

  function allowReport(fp) {
    const t = now();
    sent = sent.filter((x) => t - x < windowMs);
    if (sent.length >= maxReports) return false;
    const last = recent.get(fp);
    if (last !== undefined && t - last < dedupeMs) return false;
    recent.set(fp, t);
    if (recent.size > 200) recent.delete(recent.keys().next().value);
    sent.push(t);
    return true;
  }

  function buildRow(err, c, fp, source, extra) {
    const ctx = safeCall(getContext) || {};
    const rid = err.requestId ? ` [req ${err.requestId}]` : '';
    const trail = scrubString(crumbs.slice(-5).map((b) => b.m).join(' > '), 500);
    // the trail is worth more than the tail of a long stack: reserve its room before cutting the stack
    const room = MAX.stack - (trail ? trail.length + 8 : 0);
    const stack = [scrubString(err.stack || '', Math.max(room, 0)), trail ? 'trail: ' + trail : ''].filter(Boolean).join('\n');
    const row = {
      kind: source === 'unhandledrejection' ? 'rejection' : source === 'resource' ? 'resource' : err.name === 'AppError' ? 'api' : 'error',
      fp,
      msg: scrubString(err.message || c.kind, MAX.msg - rid.length) + rid,
      src: scrubString(extra.src || err.path || '', MAX.src),
      path: scrubString(ctx.path || '', MAX.path),
      app_ver: ctx.app_ver ? String(ctx.app_ver).slice(0, 20) : undefined,
      ua: ctx.ua ? scrubString(ctx.ua, 300) : undefined,
      pwa: typeof ctx.pwa === 'boolean' ? ctx.pwa : undefined,
      stack: stack || undefined,
    };
    if (Number.isInteger(extra.line)) row.line = extra.line;
    for (const k of Object.keys(row)) if (row[k] === undefined || row[k] === '') delete row[k];
    return row;
  }

  /**
   * @param input   whatever was thrown
   * @param opts    { source: 'manual'|'global'|'unhandledrejection'|'resource'|'api', silent: bool, src, line }
   * @returns       { ignored } or { kind, severity, fp, reported, notice }
   */
  function handle(input, opts = {}) {
    const { source = 'manual', silent = false } = opts;
    let err;
    try {
      err = normalize(input);
    } catch (e) {
      err = { name: 'NonError', message: 'unreadable error' };
    }
    const subject = typeof input === 'object' && input !== null ? input : null;
    try {
      if (NOISE.some((re) => [err.name, err.message, err.stack, opts.src].some((part) => re.test(String(part || ''))))) return { ignored: true };

      const c = classify(err);
      const prior = subject && seen.get(subject);
      let result = prior;
      if (!result) {
        if (busy) return { ignored: true, reentrant: true };
        busy = true;
        try {
          const fp = fingerprint(c.kind, err.message);
          logger[c.severity === 'error' ? 'error' : 'warn']('client.error', {
            source,
            error_kind: c.kind,
            error_status: err.status || null,
            fp,
            path: err.path || undefined,
            request_id: err.requestId || undefined,
            error: err,
          });
          let reported = false;
          if (c.report && allowReport(fp)) {
            const row = buildRow(err, c, fp, source, opts);
            try {
              const r = report(row);
              if (r && typeof r.catch === 'function') r.catch(() => {});
              reported = true;
            } catch (e) {
              /* the report channel failed; the log line above still exists */
            }
          }
          result = { kind: c.kind, severity: c.severity, retryable: c.retryable, key: c.key, fp, reported, requestId: err.requestId || '' };
          if (subject) seen.set(subject, result);
        } finally {
          busy = false;
        }
      }
      const notice = { key: result.key, kind: result.kind, severity: result.severity, retryable: result.retryable, requestId: result.requestId, text: messageFor(result.key, safeCall(getLang) || 'fa', result.requestId) };
      // a user message only for failures that need one: a lost image is not worth a toast
      if (!silent && source !== 'resource') safeCall(() => onNotice(notice));
      return { ...result, notice };
    } catch (e) {
      return { ignored: true, failed: true };
    }
  }

  /** window 'error' / 'unhandledrejection' / resource load failures. Returns an uninstall function. */
  function install(target = globalThis) {
    if (!target || typeof target.addEventListener !== 'function') return () => {};
    const onError = (ev) => {
      const t = ev && ev.target;
      // resource failures (img/script/link) arrive with a DOM target and capture phase; they are not exceptions
      if (t && t !== target && t.tagName) {
        const tag = String(t.tagName).toLowerCase();
        if (tag === 'script' || tag === 'link') handle({ name: 'ResourceError', message: `${tag} failed to load`, requestId: '' }, { source: 'resource', src: t.src || t.href, silent: true });
        else logger.warn('client.resource_failed', { tag, src: t.src || t.href });
        return;
      }
      handle(ev && ev.error ? ev.error : ev && ev.message ? { name: 'Error', message: ev.message } : ev, { source: 'global', src: ev && ev.filename, line: ev && ev.lineno });
    };
    const onRejection = (ev) => handle(ev && ev.reason, { source: 'unhandledrejection' });
    target.addEventListener('error', onError, true);
    target.addEventListener('unhandledrejection', onRejection);
    return () => {
      target.removeEventListener('error', onError, true);
      target.removeEventListener('unhandledrejection', onRejection);
    };
  }

  /** wrap an async function: errors go to handle(), the caller gets `fallback` instead of an exception */
  function guard(fn, { fallback = undefined, ...opts } = {}) {
    return async (...args) => {
      try {
        return await fn(...args);
      } catch (e) {
        handle(e, opts);
        return fallback;
      }
    };
  }

  return { handle, install, guard, breadcrumb, breadcrumbs: () => crumbs.slice() };
}

function safeCall(fn) {
  try {
    return fn();
  } catch (e) {
    return undefined;
  }
}
