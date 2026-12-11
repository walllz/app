// Rate limiting for Edge Functions, on the same counters as the database triggers (table rate_counters, migration 006 + 012).
// Pure: the caller gives it `call(fn, args) -> { status, data }`, so it runs in Deno, in Node tests, with fetch or supabase-js.
//
// Two ways to count:
//   hit()   counts one request now. Over the limit -> { ok:false, retryAfter }.
//   peek()  only looks (no count). Used for FAILED logins: look first, count only when the secret was wrong, so a caller
//           that is over the limit is refused before the secret is even compared, and honest calls are never counted.
// Fails open: when the database cannot be reached the request is let through (and `error` is set so the function can log it).
// An outage of the counters must not become an outage of the site.

/** the caller's address: cf-connecting-ip (set by Cloudflare), then x-real-ip, then the first x-forwarded-for entry. IPv6 grouped by /64 like client_ip() in migration 006. */
export function clientIp(headers) {
  const g = (n) => (typeof headers.get === 'function' ? headers.get(n) : headers[n]) || '';
  const raw = (g('cf-connecting-ip') || g('x-real-ip') || String(g('x-forwarded-for')).split(',')[0]).trim();
  if (!raw) return null;
  if (raw.includes(':')) {
    const parts = raw.split('::')[0].split(':').slice(0, 4);   // /64 = first four groups (a '::' inside them is rare enough to ignore)
    while (parts.length < 4) parts.push('0');
    return parts.join(':') + '::/64';
  }
  return raw.slice(0, 64);
}

export function createLimiter(call) {
  return {
    async hit(name, who, max, secs) {
      try {
        const r = await call('rl_hit', { p_name: name, p_who: who ?? '-', p_max: max, p_secs: secs });
        if (r.status === 429) return { ok: false, retryAfter: secs };
        if (r.status >= 400) return { ok: true, error: `rl_hit ${r.status}` };
        return { ok: true };
      } catch (e) { return { ok: true, error: String(e) }; }
    },
    async peek(name, who, max, secs) {
      try {
        const r = await call('rl_peek', { p_name: name, p_who: who ?? '-', p_max: max, p_secs: secs });
        if (r.status >= 400) return { ok: true, error: `rl_peek ${r.status}` };
        return r.data === true ? { ok: false, retryAfter: secs } : { ok: true };
      } catch (e) { return { ok: true, error: String(e) }; }
    },
  };
}

/** adapter: PostgREST over fetch with the service-role key (Deno / Node) */
export function restCaller(baseUrl, serviceKey, fetchFn = fetch) {
  return async (fn, args) => {
    const r = await fetchFn(baseUrl.replace(/\/$/, '') + '/rest/v1/rpc/' + fn, {
      method: 'POST',
      headers: { apikey: serviceKey, Authorization: 'Bearer ' + serviceKey, 'Content-Type': 'application/json' },
      body: JSON.stringify(args),
    });
    let data = null;
    try { data = JSON.parse(await r.text()); } catch { /* empty */ }
    return { status: r.status, data };
  };
}

export const problem429 = (retryAfter) => ({
  status: 429,
  headers: { 'Content-Type': 'application/problem+json; charset=utf-8', 'Cache-Control': 'no-store', 'Retry-After': String(retryAfter) },
  body: { type: 'https://wallzz.ir/problems/rate-limited', title: 'Too many requests', status: 429, detail: 'Try again later.' },
});
