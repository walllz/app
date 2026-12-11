/**
 * Catalog read path. Owns the provider switch that used to live in app.js (DB.load).
 *
 *   provider 'supabase' + cloud on : RPC catalog_json  -> validate -> cache
 *   on network error               : last good cache (if any)
 *   otherwise                      : data/catalog.json (static build)
 *
 * The UI receives the same object shape as before, plus `_cloud` (1 when from cloud).
 */
import { validateCatalog, validateNotifications } from './contracts.js';
import { AppError } from './errors.js';

export function createCatalogService({ http, provider = 'static', staticFetch, cache }) {
  const cloudOn = () => provider === 'supabase' && http.enabled;

  async function fromCloud() {
    const j = await http.rpc('catalog_json');
    const v = validateCatalog(j);
    if (!v.ok) throw new AppError('server', 'catalog shape invalid: ' + v.errors[0]);
    j._cloud = 1;
    cache.save(j);
    return j;
  }

  async function load() {
    if (!cloudOn()) return staticFetch();
    try {
      return await fromCloud();
    } catch (e) {
      if (e.kind === 'network' || e.kind === 'server') {
        const c = cache.read();
        if (c) return c;
      }
      throw e;
    }
  }

  async function notifications() {
    if (!cloudOn()) return null; // caller uses content.js (static / admin export)
    const n = await http.rpc('notifications_json');
    const v = validateNotifications(n);
    if (!v.ok) throw new AppError('server', v.errors[0]);
    return n;
  }

  return { load, notifications, cloudOn };
}
