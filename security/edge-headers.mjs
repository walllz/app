// Pure helpers for the Cloudflare Worker (security/cloudflare-worker.mjs). No network, no Cloudflare API: tested by tests/edge-headers.test.mjs.
//
// Why a Worker: GitHub Pages cannot send headers, and a <meta> CSP ignores frame-ancestors and report-uri.
// The Worker sits in front of the site, copies the policy that tools/csp-build.mjs already wrote into each page
// (so the script hashes can never drift), and sends it as a real header with frame-ancestors and a report endpoint added.

export const REPORT_PATH = '/__csp-report';

// directives that only work in a header (or must be replaced by ours)
const HEADER_ONLY = /^(frame-ancestors|report-uri|report-to)\b/i;

export function extractMetaCsp(html) {
  const m = /<meta\s+http-equiv="Content-Security-Policy"\s+content="([^"]*)"/i.exec(String(html || ''));
  return m ? m[1].replace(/&amp;/g, '&').replace(/&#39;/g, "'") : null;
}

/** the header policy: the page's own policy + frame-ancestors + report endpoints. null when the page has no policy. */
export function headerPolicy(meta, reportPath = REPORT_PATH) {
  if (!meta) return null;
  const parts = meta.split(';').map((s) => s.trim()).filter(Boolean).filter((d) => !HEADER_ONLY.test(d));
  parts.push("frame-ancestors 'none'", `report-uri ${reportPath}`, 'report-to csp');
  return parts.join('; ');
}

export const STATIC_HEADERS = {
  'Strict-Transport-Security': 'max-age=31536000',               // no includeSubDomains / preload: decide that on purpose, it cannot be undone quickly
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()',
};

/**
 * Headers to add to one response.
 * html: the page text (only for HTML answers); mode: 'enforce' (default) or 'report-only'.
 * Non-HTML files (sw.js, json, images) get no CSP: a CSP on a worker script would also govern the worker itself.
 */
export function securityHeaders({ isHtml = false, html = '', mode = 'enforce', origin = '', isAdmin = false } = {}) {
  const h = { ...STATIC_HEADERS };
  if (isAdmin) {
    h['Cache-Control'] = 'no-store, private, max-age=0';
    h.Pragma = 'no-cache';
    h['X-Robots-Tag'] = 'noindex, nofollow, noarchive';
  }
  if (!isHtml) return h;
  const pol = headerPolicy(extractMetaCsp(html));
  if (pol) {
    h[mode === 'report-only' ? 'Content-Security-Policy-Report-Only' : 'Content-Security-Policy'] = pol;
    h['Reporting-Endpoints'] = `csp="${origin}${REPORT_PATH}"`;
  }
  if (mode !== 'report-only') h['X-Frame-Options'] = 'DENY';       // old browsers that do not know frame-ancestors
  return h;
}

// ---------- CSP violation reports -> one client_errors row (table and limits: supabase/migrations/008) ----------
const NOISE = /^(chrome-extension|moz-extension|safari-extension|safari-web-extension|webkit-masked-url):/i;
const cut = (s, n) => String(s ?? '').slice(0, n);
const noQuery = (u) => String(u ?? '').split('#')[0].split('?')[0];
const pathOf = (u) => { try { return new URL(u).pathname; } catch { return noQuery(u); } };
const int = (v) => (Number.isInteger(+v) && +v >= 0 && +v <= 1e7 ? +v : null);

function fp(s) { let h = 5381; for (const c of s) h = ((h * 33) ^ c.charCodeAt(0)) >>> 0; return 'csp' + h.toString(36); }

/** accepts report-uri ({"csp-report":{...}}) and report-to ([{type:'csp-violation',body:{...}}]); returns rows (no noise, no queries, no ids) */
export function cspReportRows(payload) {
  const items = Array.isArray(payload) ? payload.filter((x) => x && x.type === 'csp-violation').map((x) => x.body) : [payload && payload['csp-report']];
  const rows = [];
  for (const r of items.slice(0, 5)) {
    if (!r || typeof r !== 'object') continue;
    const directive = cut(r['effective-directive'] || r.effectiveDirective || r['violated-directive'] || r.violatedDirective, 40);
    const blocked = String(r['blocked-uri'] ?? r.blockedURL ?? r.blockedUri ?? '');
    if (!directive || !blocked || NOISE.test(blocked) || NOISE.test(String(r['source-file'] ?? r.sourceFile ?? ''))) continue;
    const b = /^[a-z][a-z0-9+.-]*:\/\//i.test(blocked) ? noQuery(blocked) : blocked.split(':')[0] === 'data' ? 'data:' : cut(blocked, 40);
    const src = noQuery(r['source-file'] ?? r.sourceFile ?? '');
    rows.push({
      kind: 'resource',
      fp: fp(directive + '|' + b),
      msg: cut(`CSP ${directive} blocked ${b}`, 300),
      src: src ? cut(src, 200) : null,
      line: int(r['line-number'] ?? r.lineNumber),
      col: int(r['column-number'] ?? r.columnNumber),
      path: cut(pathOf(r['document-uri'] ?? r.documentURL ?? ''), 200) || null,
    });
  }
  return rows;
}
