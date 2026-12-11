/**
 * The REST surface, defined once.
 *
 * Each route says: method, path template, auth, query/body rules, cache policy,
 * the database call it makes, and the response it returns. The router, the
 * OpenAPI generator and the tests all read this table.
 *
 * Handler contract: async ({ params, query, body, token, db }) => { status, data? }
 *   db.rpc(name, args, token)   -> parsed JSON
 *   db.insert(table, row, token) -> void
 */
import * as S from './schemas.mjs';
import { validateCatalog } from '../src/services/contracts.js';


const PUBLIC_CACHE_SHORT = 'public, max-age=60, s-maxage=300';
const PUBLIC_CACHE_LONG = 'public, max-age=300, s-maxage=3600';
const NO_STORE = 'private, no-store';

const listEnvelope = (data, limit, offset) => ({
  data,
  paging: { limit, offset, next_offset: data.length === limit ? offset + limit : null },
});

const toArray = (v) => (Array.isArray(v) ? v : []);

/* versions: which API versions serve this route. Default ['v1']. From v2 on, list versions explicitly. */
export const routes = [
  {
    id: 'listWallpapers',
    method: 'GET',
    path: '/wallpapers',
    auth: 'public',
    tag: 'Wallpapers',
    summary: 'List published wallpapers, most liked first.',
    query: [
      { name: 'category', type: 'slug', description: 'Primary or extra category slug.' },
      { name: 'limit', type: 'int', min: 1, max: 100, default: 48, description: 'Page size.' },
      { name: 'offset', type: 'int', min: 0, max: 100000, default: 0, description: 'Items to skip.' },
    ],
    cache: PUBLIC_CACHE_SHORT,
    response: { kind: 'list', item: S.WallpaperSummary },
    async handler({ query, db }) {
      const rows = toArray(await db.rpc('wallpaper_page', { p_category: query.category, p_limit: query.limit, p_offset: query.offset }));
      return { status: 200, data: listEnvelope(rows, query.limit, query.offset) };
    },
  },
  {
    id: 'getWallpaper',
    method: 'GET',
    path: '/wallpapers/{slug}',
    auth: 'public',
    tag: 'Wallpapers',
    summary: 'Get one published wallpaper by slug.',
    params: [{ name: 'slug', type: 'slug' }],
    cache: PUBLIC_CACHE_SHORT,
    response: { kind: 'one', item: S.WallpaperDetail },
    async handler({ params, db }) {
      const row = await db.rpc('wallpaper_by_slug', { p_slug: params.slug });
      if (!row) return { problem: ['not-found', 404, 'No published wallpaper with this slug.'] };
      return { status: 200, data: row };
    },
  },
  {
    id: 'listSitemapEntries',
    method: 'GET',
    path: '/sitemap-entries',
    auth: 'public',
    tag: 'Wallpapers',
    summary: 'Slug and date of every published wallpaper (sitemap source).',
    cache: PUBLIC_CACHE_LONG,
    response: { kind: 'plain-list', item: S.SitemapEntry },
    async handler({ db }) {
      return { status: 200, data: { data: toArray(await db.rpc('sitemap_entries', {})) } };
    },
  },
  {
    id: 'getCatalog',
    method: 'GET',
    path: '/catalog',
    auth: 'public',
    tag: 'Legacy',
    deprecated: { since: '2026-12-11', sunset: '2027-06-30', successor: '/v1/wallpapers' },
    summary: 'Whole catalog in one document. Kept for the offline fallback; use /v1/wallpapers instead.',
    cache: PUBLIC_CACHE_SHORT,
    response: { kind: 'one', item: { type: 'object' } },
    async handler({ db }) {
      const c = await db.rpc('catalog_json', {});
      const v = validateCatalog(c);
      if (!v.ok) return { problem: ['upstream-error', 502, 'Catalog from the database has an unexpected shape.'] };
      return { status: 200, data: c };
    },
  },
  {
    id: 'getNotifications',
    method: 'GET',
    path: '/notifications',
    auth: 'public',
    tag: 'Content',
    summary: 'Notifications that are visible now.',
    cache: PUBLIC_CACHE_SHORT,
    response: { kind: 'one', item: { type: 'object' } },
    async handler({ db }) {
      return { status: 200, data: await db.rpc('notifications_json', {}) };
    },
  },
  {
    id: 'getMySync',
    method: 'GET',
    path: '/me/sync',
    auth: 'user',
    tag: 'Me',
    summary: 'Signed-in user data: favourites, collections, profile.',
    cache: NO_STORE,
    response: { kind: 'one', item: { type: 'object' } },
    async handler({ token, db }) {
      return { status: 200, data: await db.rpc('my_sync', {}, token) };
    },
  },
  {
    id: 'createPushSubscription',
    method: 'POST',
    path: '/me/push-subscriptions',
    auth: 'optional',
    tag: 'Me',
    summary: 'Save or refresh a browser push subscription.',
    body: S.PushSubscription,
    response: { kind: 'none' },
    async handler({ body, token, db }) {
      await db.rpc('save_push_subscription', {
        p_endpoint: body.endpoint,
        p_p256dh: body.p256dh,
        p_auth: body.auth,
        p_lang: body.lang ?? null,
        p_plan: body.plan ?? null,
      }, token);
      return { status: 204 };
    },
  },
  {
    id: 'deletePushSubscription',
    method: 'DELETE',
    path: '/me/push-subscriptions',
    auth: 'optional',
    tag: 'Me',
    summary: 'Remove a browser push subscription by its endpoint URL.',
    query: [{ name: 'endpoint', type: 'https-url', required: true, description: 'The subscription endpoint (https URL).' }],
    response: { kind: 'none' },
    async handler({ query, token, db }) {
      await db.rpc('delete_push_subscription', { p_endpoint: query.endpoint }, token);
      return { status: 204 };
    },
  },
  {
    id: 'postEvent',
    method: 'POST',
    path: '/events',
    auth: 'public',
    tag: 'Telemetry',
    summary: 'Count one anonymous product event for today.',
    body: S.Ev,
    response: { kind: 'none', status: 202 },
    async handler({ body, db }) {
      await db.rpc('track_event', { p_ev: body.ev, p_route: body.route ?? '', p_device: body.device ?? '' });
      return { status: 202 };
    },
  },
  {
    id: 'postRumSamples',
    method: 'POST',
    path: '/rum-samples',
    auth: 'public',
    tag: 'Telemetry',
    summary: 'Send one batch of real-user timing samples (max 50).',
    body: { type: 'array', maxItems: 50, items: S.RumSample },
    response: { kind: 'none', status: 202 },
    async handler({ body, db }) {
      await db.rpc('rum_track', { p_rows: body });
      return { status: 202 };
    },
  },
  {
    id: 'postClientError',
    method: 'POST',
    path: '/client-errors',
    auth: 'public',
    tag: 'Telemetry',
    summary: 'Report one client-side error (noise is filtered in the browser first).',
    body: S.ClientError,
    response: { kind: 'none', status: 202 },
    async handler({ body, db }) {
      const row = {};
      for (const k of Object.keys(S.ClientError.properties)) if (body[k] !== undefined) row[k] = body[k];
      await db.insert('client_errors', row);
      return { status: 202 };
    },
  },
];

