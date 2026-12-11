/**
 * Redaction for anything that leaves the process (logs, error reports, responses).
 * Same rules as the browser's errlog.js scrub(); tests/observability.test.mjs checks that
 * the patterns below still appear in errlog.js, so the two cannot drift apart silently.
 */
const RULES = [
  [/(https?:\/\/[^\s?#)'"]+)[?#][^\s:)'"]*/g, '$1'], // query strings and hashes of URLs
  [/eyJ[\w-]{5,}\.[\w-]{5,}\.[\w-]*/g, '[token]'], // JWT
  [/sb_(publishable|secret)_\w+/gi, '[key]'], // Supabase keys
  [/Bearer\s+[A-Za-z0-9._~+/-]+=*/gi, 'Bearer [token]'],
  [/[\w.+-]+@[\w-]+\.[\w.-]+/g, '[email]'], // e-mail
  [/(access_token|refresh_token|token|apikey|password|secret)=[^&\s]+/gi, '$1=[x]'],
  [/\b09\d{9}\b/g, '[phone]'], // Iranian mobile numbers (09xxxxxxxxx)
  [/[A-Za-z0-9_-]{40,}/g, '[long]'], // other long opaque strings
];

const SECRET_KEYS = /^(authorization|apikey|api_key|password|passwd|secret|token|access_token|refresh_token|cookie|set-cookie|x-push-secret|service_role|private_key)$/i;

export function scrubString(s, max = 500) {
  let out = String(s);
  for (const [re, rep] of RULES) out = out.replace(re, rep);
  return out.length > max ? out.slice(0, max) + '…' : out;
}

/** deep copy with secrets removed by key name and strings scrubbed; depth and size are capped */
export function sanitize(value, { depth = 0, max = 500 } = {}) {
  if (value === null || value === undefined) return value;
  if (typeof value === 'string') return scrubString(value, max);
  if (typeof value === 'number' || typeof value === 'boolean') return value;
  if (value instanceof Error) return { name: value.name, message: scrubString(value.message, 300) };
  if (depth >= 4) return '[depth]';
  if (Array.isArray(value)) return value.slice(0, 50).map((v) => sanitize(v, { depth: depth + 1, max }));
  if (typeof value === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(value).slice(0, 50)) {
      out[k] = SECRET_KEYS.test(k) ? '[redacted]' : sanitize(v, { depth: depth + 1, max });
    }
    return out;
  }
  return String(value);
}

export const REQUEST_ID_RE = /^[A-Za-z0-9._-]{8,64}$/;
