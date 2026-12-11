/**
 * Single HTTP transport for the Supabase REST / RPC / Auth endpoints.
 * Replaces four copies of the same fetch code (app.js DB.rpc, supabase-lite,
 * errlog.js, rum.js, analytics.js). Frontend code never calls fetch() for the
 * backend directly.
 *
 * Auth rule (kept from supabase-lite.js): publishable keys (sb_publishable_...)
 * are not JWTs, so they go only in `apikey`, never as Bearer.
 */
import { AppError, fromResponse, fromNetwork } from './errors.js';

const isJwt = (k) => /^eyJ/.test(k || '');

/* observers must never change the outcome of a request */
const safe = (fn, arg) => {
  try {
    fn(arg);
  } catch (e) {
    /* ignore */
  }
};

export function createHttp({ baseUrl, anonKey, getAccessToken = () => null, fetchImpl = globalThis.fetch, onServerError = () => {}, onError = () => {} }) {
  const base = String(baseUrl || '').replace(/\/+$/, '');
  const enabled = !!(base && anonKey);

  async function request(path, { method = 'GET', body, headers = {}, keepalive = false } = {}) {
    if (!enabled) throw new AppError('network', 'cloud is off', { path });
    const token = await getAccessToken();
    const h = { apikey: anonKey, ...headers };
    if (token) h.Authorization = 'Bearer ' + token;
    else if (isJwt(anonKey)) h.Authorization = 'Bearer ' + anonKey;
    let res;
    try {
      res = await fetchImpl(base + path, { method, headers: h, body, keepalive });
    } catch (err) {
      const ne = fromNetwork(err, path);
      safe(onError, ne);
      throw ne;
    }
    const text = await res.text();
    if (!res.ok) {
      const e = fromResponse(res, text, path);
      if (e.kind === 'server') safe(onServerError, e);
      safe(onError, e);
      throw e;
    }
    return text ? JSON.parse(text) : null;
  }

  const JSON_H = { 'Content-Type': 'application/json' };

  return {
    enabled,
    request,
    rpc(fn, args = {}) {
      return request('/rest/v1/rpc/' + fn, { method: 'POST', headers: JSON_H, body: JSON.stringify(args) });
    },
    get(table, qs) {
      return request('/rest/v1/' + table + (qs ? '?' + qs : ''), { headers: { Accept: 'application/json' } });
    },
    post(table, rows, { prefer = 'return=minimal', qs = '', keepalive = false } = {}) {
      return request('/rest/v1/' + table + (qs ? '?' + qs : ''), {
        method: 'POST',
        headers: { ...JSON_H, Prefer: prefer },
        body: JSON.stringify(rows),
        keepalive,
      });
    },
    del(table, qs) {
      return request('/rest/v1/' + table + '?' + qs, { method: 'DELETE', headers: { Prefer: 'return=minimal' } });
    },
    /* fire-and-forget telemetry: never throws, never awaited by the UI */
    fireRpc(fn, args) {
      if (!enabled) return;
      request('/rest/v1/rpc/' + fn, { method: 'POST', headers: JSON_H, body: JSON.stringify(args), keepalive: true }).catch(() => {});
    },
  };
}
