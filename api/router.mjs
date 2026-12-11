/**
 * REST router. Pure: takes a request object, returns a response object.
 * No Deno, no Supabase, no DOM. The Edge Function and the tests both use it.
 *
 *   const api = createRouter({ routes, db, allowedOrigins });
 *   const res = await api.handle({ method, url, headers, body });
 *   // res = { status, headers, body? }   body is an object (JSON) or undefined
 */
import { problem, fromError } from './problem.mjs';
import { parseQuery, checkShape, PATTERNS } from './validate.mjs';
import { validateCatalog } from '../src/services/contracts.js';
import { VERSIONS as DEFAULT_VERSIONS, CURRENT as DEFAULT_CURRENT } from './versions.mjs';
import { createLogger } from '../src/observability/logger.mjs';
import { REQUEST_ID_RE, scrubString } from '../src/observability/redact.mjs';

const VERSION_SEG = /^\/(v\d+)(\/.*)?$/;

const BASE_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
};

const WRITE = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);
const ALLOWED_HEADERS = 'Authorization, Content-Type, apikey, Prefer, X-Request-Id';
// without this the browser hides X-Request-Id from scripts, and the client cannot quote it
const EXPOSED_HEADERS = 'X-Request-Id, X-API-Version';

function compile(template) {
  const names = [];
  const re = new RegExp(
    '^' +
      template
        .split(/(\{[a-zA-Z]+\})/)
        .map((part) => {
          const m = part.match(/^\{([a-zA-Z]+)\}$/);
          if (m) {
            names.push(m[1]);
            return '([^/]+)';
          }
          return part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        })
        .join('') +
      '$'
  );
  return { re, names };
}

export function createRouter({ routes, db, allowedOrigins = [], logger = createLogger({ service: 'api', level: 'silent' }), versions = DEFAULT_VERSIONS, current = DEFAULT_CURRENT }) {
  const VERSIONS = versions;
  const CURRENT = current;
  const versionStatus = (v) => VERSIONS[v]?.status ?? null;
  const compiled = routes.map((r) => ({ route: r, ...compile(r.path) }));

  function corsHeaders(origin, methods) {
    const h = { Vary: 'Origin' };
    if (origin && allowedOrigins.includes(origin)) {
      h['Access-Control-Allow-Origin'] = origin;
      h['Access-Control-Allow-Methods'] = methods;
      h['Access-Control-Allow-Headers'] = ALLOWED_HEADERS;
      h['Access-Control-Expose-Headers'] = EXPOSED_HEADERS;
      h['Access-Control-Max-Age'] = '600';
    }
    return h;
  }

  function finish(status, headers, body) {
    const res = { status, headers: { ...BASE_HEADERS, ...headers } };
    if (body !== undefined && status !== 204) {
      res.body = body;
      res.headers['Content-Type'] ||= 'application/json; charset=utf-8';
    }
    return res;
  }

  /* RFC 9745 (Deprecation as a structured date) and RFC 8594 (Sunset) */
  function deprecationHeaders(route) {
    const d = route.deprecated;
    if (!d) return {};
    const h = {};
    const since = Date.parse(d.since);
    if (!Number.isNaN(since)) h.Deprecation = '@' + Math.floor(since / 1000);
    if (d.sunset && !Number.isNaN(Date.parse(d.sunset))) h.Sunset = new Date(d.sunset).toUTCString();
    if (d.successor) h.Link = `<${d.successor}>; rel="successor-version"`;
    return h;
  }

  function bearer(headers) {
    const v = headers.authorization || '';
    const m = v.match(/^Bearer\s+(.+)$/i);
    return m ? m[1] : null;
  }

  async function dispatch(req, ctx) {
    const method = (req.method || 'GET').toUpperCase();
    const headers = Object.fromEntries(Object.entries(req.headers || {}).map(([k, v]) => [k.toLowerCase(), v]));
    const origin = headers.origin;
    ctx.method = method;

    let url;
    try {
      url = new URL(req.url, 'https://api.local');
    } catch (e) {
      return withCommon(problem('bad-request', 400, 'Malformed URL.'), origin, '');
    }
    let path = url.pathname;
    if (path.length > 1) path = path.replace(/\/+$/, '');

    // 1. version segment: /v1/... is served; /... without a version redirects to the current version
    const vm = path.match(VERSION_SEG);
    let version = null;
    let rest = path;
    if (vm) {
      version = vm[1];
      rest = vm[2] || '/';
      const st = versionStatus(version);
      if (st === null) {
        const p = problem('unknown-version', 404, `Unknown API version "${version}". Supported: ${Object.keys(VERSIONS).join(', ')}.`, { instance: path });
        return withCommon(p, origin, '');
      }
      if (st === 'sunset') {
        const p = problem('gone', 410, `${version} has been removed. Use ${CURRENT}.`, { instance: path });
        p.headers.Link = `<${'/' + CURRENT + rest}>; rel="successor-version"`;
        return withCommon(p, origin, '');
      }
    } else if (compiled.some((c) => c.re.test(path))) {
      const loc = '/' + CURRENT + path + url.search;
      return finish(308, { Location: loc, 'Cache-Control': 'public, max-age=3600', ...corsHeaders(origin, '') }, undefined);
    }

    const matches = compiled.filter((c) => c.re.test(rest) && (c.route.versions || ['v1']).includes(version || CURRENT));
    if (matches.length === 0) return withCommon(problem('not-found', 404, 'No such endpoint.', { instance: path }), origin, '');

    const allowed = [...new Set(matches.map((m) => m.route.method))];
    const allowedList = allowed.includes('GET') ? [...allowed, 'HEAD', 'OPTIONS'] : [...allowed, 'OPTIONS'];
    const allowHeader = allowedList.join(', ');

    if (method === 'OPTIONS') {
      return finish(204, { Allow: allowHeader, ...corsHeaders(origin, allowHeader) });
    }

    const hit = matches.find((m) => m.route.method === method || (method === 'HEAD' && m.route.method === 'GET'));
    if (!hit) {
      const r405 = problem('method-not-allowed', 405, `Use one of: ${allowHeader}.`);
      r405.headers.Allow = allowHeader;
      return withCommon(r405, origin, allowHeader);
    }
    const route = hit.route;
    // known from here on, so even a rejected request is logged with its route template
    ctx.route = route.id;
    ctx.template = route.path;
    ctx.version = version || CURRENT;

    const token = bearer(headers);
    if (route.auth === 'user' && !token) {
      const r = problem('unauthorized', 401, 'Send a Bearer token from a signed-in session.');
      r.headers['WWW-Authenticate'] = 'Bearer';
      return withCommon(r, origin, allowHeader);
    }

    // path params
    const params = {};
    const pm = rest.match(hit.re);
    hit.names.forEach((n, i) => {
      try {
        params[n] = decodeURIComponent(pm[i + 1]);
      } catch (e) {
        params[n] = '\u0000';
      }
    });
    const pathErrors = [];
    for (const p of route.params || []) {
      if (!PATTERNS[p.type].test(params[p.name])) pathErrors.push({ field: p.name, message: 'invalid format' });
    }
    if (pathErrors.length) return withCommon(problem('bad-request', 400, 'Invalid path.', { errors: pathErrors }), origin, allowHeader);

    // query
    const q = parseQuery(url.searchParams, route.query || []);
    if (q.errors.length) return withCommon(problem('bad-request', 400, 'Invalid query parameters.', { errors: q.errors }), origin, allowHeader);

    // body
    let body;
    if (route.body) {
      const ct = (headers['content-type'] || '').split(';')[0].trim();
      if (ct !== 'application/json') {
        return withCommon(problem('unsupported-media-type', 415, 'Send Content-Type: application/json.'), origin, allowHeader);
      }
      try {
        body = req.body === undefined || req.body === '' ? undefined : JSON.parse(req.body);
      } catch (e) {
        return withCommon(problem('bad-request', 400, 'Body is not valid JSON.'), origin, allowHeader);
      }
      const errs = checkShape(route.body, body);
      if (errs.length) {
        return withCommon(
          problem('bad-request', 400, 'Body does not match the schema.', { errors: errs.slice(0, 20).map((m) => ({ field: '$', message: m })) }),
          origin,
          allowHeader
        );
      }
    }

    try {
      ctx.auth = token ? 'token' : 'none';
      const out = await route.handler({ params, query: q.value, body, token, db });
      if (out.problem) {
        const [code, status, detail] = out.problem;
        return withCommon(problem(code, status, detail), origin, allowHeader);
      }
      const status = out.status ?? route.response?.status ?? 200;
      const cache = route.cache ? { 'Cache-Control': route.cache } : { 'Cache-Control': 'no-store' };
      const extra = { ...cache, ...corsHeaders(origin, allowHeader), 'X-API-Version': version || CURRENT, ...deprecationHeaders(route) };
      if (method === 'HEAD') return finish(status, extra, undefined);
      return finish(status, extra, status === 204 || out.data === undefined ? undefined : out.data);
    } catch (err) {
      ctx.route = route.id;
      ctx.error = err;
      return withCommon(fromError(err, path), origin, allowHeader);
    }
  }

  function withCommon(p, origin, allowHeader) {
    const headers = { ...p.headers, ...corsHeaders(origin, allowHeader) };
    return finish(p.status, headers, p.body);
  }

  /**
   * Every request passes here: request id, one access-log line, one error line for failures.
   * The request id is taken from X-Request-Id when it is safe (8-64 of [A-Za-z0-9._-]), otherwise generated.
   * It is echoed in the response header and in every problem body as request_id.
   */
  async function handle(req) {
    const incoming = req.headers && (req.headers['x-request-id'] || req.headers['X-Request-Id']);
    const requestId = typeof incoming === 'string' && REQUEST_ID_RE.test(incoming) ? incoming : globalThis.crypto.randomUUID();
    const started = Date.now();
    const ctx = { requestId };
    let res;
    try {
      res = await dispatch(req, ctx);
    } catch (err) {
      // should not happen (dispatch catches handler errors); still never leak the message
      ctx.error = err;
      res = fromError(err, '');
    }
    const duration_ms = Date.now() - started;
    res.headers = { ...res.headers, 'X-Request-Id': requestId };
    const ct = res.headers['Content-Type'] || '';
    if (ct.startsWith('application/problem+json') && res.body && typeof res.body === 'object') {
      res.body = { ...res.body, request_id: requestId };
    }
    const common = { request_id: requestId, method: ctx.method || (req.method || 'GET').toUpperCase(), status: res.status, duration_ms, route: ctx.route || null, template: ctx.template || null, version: ctx.version || null, auth: ctx.auth || 'none' };
    if (ctx.error) {
      const e = ctx.error;
      const fields = { ...common, error_kind: e.kind || 'unknown', error_status: e.status || null, error: { name: e.name, message: scrubString(e.message || '', 300) } };
      // 5xx is a failure on our side (error); a 4xx from the backend is expected (warn)
      if (res.status >= 500) logger.error('api.error', fields);
      else logger.warn('api.backend_error', fields);
    } else {
      logger.info('http.request', common);
    }
    return res;
  }

  return { handle, routes };
}
