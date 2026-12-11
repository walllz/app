/**
 * Response and request shapes, written once and used for three things:
 * the OpenAPI document, server-side response checks, and tests.
 * Wallpaper shapes follow migrations 002 (wallpaper_page, wallpaper_by_slug).
 */
export const Problem = {
  type: 'object',
  required: ['type', 'title', 'status'],
  properties: {
    type: { type: 'string' },
    title: { type: 'string' },
    status: { type: 'integer' },
    detail: { type: 'string' },
    instance: { type: 'string' },
    errors: { type: 'array', items: { type: 'object', required: ['field', 'message'], properties: { field: { type: 'string' }, message: { type: 'string' } } } },
  },
};

export const WallpaperSummary = {
  type: 'object',
  required: ['uid', 'id', 'slug', 'title', 'type', 'added', 'likes', 'media'],
  properties: {
    uid: { type: 'string', maxLength: 64 },
    id: { type: 'string', pattern: '^[A-Za-z0-9_-]{1,80}$' },
    slug: { type: 'string', pattern: '^[A-Za-z0-9_-]{1,80}$' },
    title: { type: 'string', maxLength: 200 },
    type: { type: 'string', enum: ['img', 'video', '24h', 'dual', 'battery'] },
    category: { type: 'string' },
    author: { type: 'string' },
    added: { type: 'string' },
    likes: { type: 'object', required: ['all'], properties: { all: { type: 'integer' } } },
    media: { type: 'object' },
  },
};

export const WallpaperDetail = {
  type: 'object',
  required: ['uid', 'id', 'slug', 'title', 'type', 'added', 'likes', 'media'],
  properties: {
    ...WallpaperSummary.properties,
    categories: { type: 'array', items: { type: 'string' } },
    tags: { type: 'array', items: { type: 'string' }, maxItems: 30 },
    likes: { type: 'object', required: ['all'], properties: { all: { type: 'integer' }, week: { type: 'integer' }, month: { type: 'integer' } } },
  },
};

export const SitemapEntry = {
  type: 'object',
  required: ['slug', 'added'],
  properties: { slug: { type: 'string', pattern: '^[A-Za-z0-9_-]{1,80}$' }, added: { type: 'string' } },
};

export const Paging = {
  type: 'object',
  required: ['limit', 'offset', 'next_offset'],
  properties: {
    limit: { type: 'integer' },
    offset: { type: 'integer' },
    next_offset: { type: 'integer' },
  },
};

export const Ev = {
  type: 'object',
  required: ['ev'],
  properties: {
    ev: { type: 'string', pattern: '^[a-z_]{1,32}$' },
    route: { type: 'string', maxLength: 200 },
    device: { type: 'string', maxLength: 40 },
  },
};

export const RumSample = {
  type: 'object',
  properties: {},
};

export const ClientError = {
  type: 'object',
  required: ['kind', 'msg'],
  properties: {
    kind: { type: 'string', enum: ['error', 'rejection', 'resource', 'api', 'sw'] },
    fp: { type: 'string', maxLength: 64 },
    msg: { type: 'string', maxLength: 500 },
    src: { type: 'string', maxLength: 300 },
    line: { type: 'integer' },
    stack: { type: 'string', maxLength: 4000 },
    path: { type: 'string', maxLength: 300 },
    app_ver: { type: 'string', maxLength: 20 },
    ua: { type: 'string', maxLength: 300 },
    pwa: { type: 'boolean' },
  },
};

export const PushSubscription = {
  type: 'object',
  required: ['endpoint', 'p256dh', 'auth'],
  properties: {
    endpoint: { type: 'string', pattern: '^https://', maxLength: 1000 },
    p256dh: { type: 'string', maxLength: 200 },
    auth: { type: 'string', maxLength: 100 },
    lang: { type: 'string', maxLength: 10 },
    plan: { type: 'string', enum: ['free', 'premium'] },
  },
};
