#!/usr/bin/env node
// Generates api/openapi.json from api/routes.mjs and api/schemas.mjs.
//   node tools/gen-openapi.mjs          write the file
//   node tools/gen-openapi.mjs --check  exit 1 if the committed file is out of date (use in CI)
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { routes } from '../api/routes.mjs';
import * as S from '../api/schemas.mjs';
import { CURRENT, VERSIONS } from '../api/versions.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const OUT = join(here, '..', 'api', 'openapi.json');

const PROBLEM_RESPONSE = { description: 'Problem details (RFC 9457).', content: { 'application/problem+json': { schema: { $ref: '#/components/schemas/Problem' } } } };

export function buildSpec(version = CURRENT) {
  const paths = {};
  for (const r of routes) {
    if (!(r.versions || ['v1']).includes(version)) continue;
    const op = {
      operationId: r.id,
      tags: [r.tag],
      summary: r.summary,
      ...(r.deprecated ? { deprecated: true, 'x-sunset': r.deprecated.sunset, 'x-successor': r.deprecated.successor } : {}),
      parameters: [
        ...(r.params || []).map((p) => ({ name: p.name, in: 'path', required: true, schema: schemaFor(p.type) })),
        ...(r.query || []).map((q) => ({
          name: q.name,
          in: 'query',
          required: !!q.required,
          description: q.description,
          schema: { ...schemaFor(q.type), ...(q.min !== undefined ? { minimum: q.min } : {}), ...(q.max !== undefined ? { maximum: q.max } : {}), ...(q.default !== undefined ? { default: q.default } : {}) },
        })),
      ],
      responses: {},
    };
    if (r.body) {
      op.requestBody = { required: true, content: { 'application/json': { schema: r.body } } };
    }
    const okStatus = r.response?.status ?? (r.response?.kind === 'none' ? 204 : 200);
    if (r.response?.kind === 'none') {
      op.responses[String(okStatus)] = { description: okStatus === 202 ? 'Accepted.' : 'Done. No body.' };
    } else {
      const schema = r.response.kind === 'list'
        ? { type: 'object', required: ['data', 'paging'], properties: { data: { type: 'array', items: r.response.item }, paging: { $ref: '#/components/schemas/Paging' } } }
        : r.response.kind === 'plain-list'
          ? { type: 'object', required: ['data'], properties: { data: { type: 'array', items: r.response.item } } }
          : r.response.item;
      op.responses['200'] = { description: 'OK.', content: { 'application/json': { schema } } };
    }
    const errs = new Set(['405', '500', '503']);
    if (r.query?.length || r.params?.length || r.body) errs.add('400');
    if (r.body) errs.add('415');
    if (r.auth === 'user') errs.add('401');
    if (r.id === 'getWallpaper') errs.add('404');
    if (r.id === 'getCatalog') errs.add('502');
    if (r.method !== 'GET') errs.add('429'); // writes are rate limited in the database (migration 006)
    for (const code of errs) op.responses[code] = code === '400' || code === '404' || code === '429' || code === '500' || code === '502' || code === '503' || code === '405' || code === '415' || code === '401'
      ? { ...PROBLEM_RESPONSE, description: DESC[code] }
      : PROBLEM_RESPONSE;
    if (r.cache) op.responses[String(okStatus === 204 ? 204 : 200)].headers = { 'Cache-Control': { schema: { type: 'string' }, description: `Cache policy: ${r.cache}` } };
    if (r.auth === 'user') op.security = [{ bearer: [] }];
    if (r.auth === 'optional') op.security = [{}, { bearer: [] }];
    if (r.auth === 'public') op.security = [{}];
    (paths['/' + version + r.path] ||= {})[r.method.toLowerCase()] = op;
  }
  return {
    openapi: '3.1.0',
    info: {
      title: 'Wallzz API',
      version: (VERSIONS[version] ? version : 'unknown') + '.0.0',
      description: 'Public REST surface for Wallzz. Reads are anonymous. User routes need a Bearer token from a signed-in session. Errors use RFC 9457 problem details.',
      license: { name: 'Proprietary' },
    },
    servers: [{ url: 'https://<project>.supabase.co/functions/v1/api/' + version, description: 'Edge Function, API version ' + version + ' (replace the project ref)' }],
    tags: [...new Set(routes.filter((r) => (r.versions || ['v1']).includes(version)).map((r) => r.tag))].map((name) => ({ name })),
    paths,
    components: {
      securitySchemes: { bearer: { type: 'http', scheme: 'bearer', bearerFormat: 'Supabase access token' } },
      schemas: {
        Problem: S.Problem,
        Paging: S.Paging,
        WallpaperSummary: S.WallpaperSummary,
        WallpaperDetail: S.WallpaperDetail,
        SitemapEntry: S.SitemapEntry,
      },
    },
  };
}

const DESC = {
  400: 'Invalid path, query or body.',
  401: 'Sign-in required.',
  404: 'Not found.',
  405: 'Method not allowed for this path (see Allow header).',
  415: 'Content-Type must be application/json.',
  429: 'Too many requests (rate limit, migration 006).',
  500: 'Unexpected server error.',
  502: 'Backend returned an unexpected shape.',
  503: 'Backend not reachable.',
};

function schemaFor(type) {
  if (type === 'int') return { type: 'integer' };
  if (type === 'slug') return { type: 'string', pattern: '^[A-Za-z0-9_-]{1,80}$' };
  if (type === 'https-url') return { type: 'string', format: 'uri', pattern: '^https://', maxLength: 1000 };
  return { type: 'string' };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const text = JSON.stringify(buildSpec(CURRENT), null, 2) + '\n';
  if (process.argv.includes('--check')) {
    const current = readFileSync(OUT, 'utf8');
    if (current !== text) {
      console.error('api/openapi.json is out of date. Run: npm run gen:openapi');
      process.exit(1);
    }
    console.log('api/openapi.json is up to date');
  } else {
    writeFileSync(OUT, text);
    console.log('wrote api/openapi.json');
  }
}
