# Step 3 — Standard REST API

Version: arch-step3 v0.3.0 (cumulative: includes arch-step1 and arch-step2)
Scope: a public REST surface on top of the existing Supabase database, plus the rules every endpoint follows.

## 1. Why a layer on top of PostgREST

Supabase already exposes the tables and the functions over HTTP, but that API is not a REST design:
- Functions are called as `POST /rest/v1/rpc/<name>` with the arguments in the body. Every call looks the same, so caches cannot tell them apart.
- Errors come back in Supabase's own format, and the message text can contain SQL details.
- Clients must know table names, column names and RPC argument names (`p_slug`, `p_ev`, ...).

The layer in `api/` gives clients resources (`/wallpapers/{slug}`), standard methods and status codes, one error format, and documented query rules. It runs as one Supabase Edge Function. Inside, it calls the same RPCs, so the database does not change.

## 2. Files

| File | Role |
|---|---|
| `api/routes.mjs` | **Single source of truth.** Every endpoint: method, path, auth, query and body rules, cache policy, database call, response |
| `api/schemas.mjs` | Response and request shapes (JSON Schema subset) |
| `api/validate.mjs` | Query parser, body and response shape checks, slug pattern |
| `api/problem.mjs` | RFC 9457 error responses, mapping from backend error kinds to HTTP |
| `api/router.mjs` | Pure router: method, path, auth, validation, CORS, caching, error mapping |
| `api/edge/index.ts` | Supabase Edge Function wrapper (thin; not run by the Node tests) |
| `api/openapi.json` | Generated from the route table by `npm run gen:openapi`; checked in CI with `npm run check:openapi` |
| `tests/api.test.mjs` | 21 tests: routing, validation, auth, errors, CORS, caching, spec consistency |

## 3. Conventions

**Resources and paths**
- Plural nouns, lowercase, kebab-case: `/wallpapers`, `/sitemap-entries`, `/me/push-subscriptions`.
- No verbs in paths. Actions are methods: `POST /events`, `DELETE /me/push-subscriptions`.
- Path parameters are validated with the same slug rule as the database (`^[A-Za-z0-9_-]{1,80}$`).

**Methods and status codes**

| Situation | Status |
|---|---|
| Read succeeded | 200 |
| Write accepted, nothing to return | 202 (telemetry) or 204 (push subscriptions) |
| Bad path, query or body | 400 |
| Body is not JSON | 400 |
| Body is not `application/json` | 415 |
| Sign-in required | 401 with `WWW-Authenticate: Bearer` |
| Resource missing | 404 |
| Path exists but method does not | 405 with `Allow` |
| Rate limit (from migration 006) | 429 |
| Database unreachable | 503 |
| Database error | 502 |
| Anything else | 500, message hidden |

**Responses**
- Collections use an envelope: `{ "data": [...], "paging": { "limit", "offset", "next_offset" } }`. `next_offset` is `null` on the last page.
- Single resources are returned as the object itself, with no wrapper.
- Lists that have no paging (sitemap) use `{ "data": [...] }`.
- Field names in new endpoints are snake_case. Items from `wallpaper_page` and `wallpaper_by_slug` keep the names the SQL already produces.

**Errors (RFC 9457)**
```json
{
  "type": "https://wallzz.ir/problems/bad-request",
  "title": "Invalid request",
  "status": 400,
  "detail": "Invalid query parameters.",
  "errors": [{ "field": "limit", "message": "must be <= 100" }]
}
```
Content type `application/problem+json`. Database messages and stack traces are never sent to clients.

**Query rules**
- Unknown parameters are an error (400), not ignored. This catches typos such as `?catagory=`.
- Integers are checked for range. `limit` is 1–100, default 48. `offset` is 0–100000.
- Defaults are applied by the server and are listed in the OpenAPI document.

**Caching**
- Public reads: `Cache-Control: public, max-age=60, s-maxage=300` (wallpapers), `s-maxage=3600` (sitemap).
- User data: `private, no-store`.
- Every response has `X-Content-Type-Options: nosniff` and `Referrer-Policy`.

**Auth**
- `public`: anonymous. The publishable key is enough; the router does not check it because the Edge Function is deployed with `--no-verify-jwt`.
- `optional`: a Bearer token is forwarded if sent, so the database can use `auth.uid()`.
- `user`: a Bearer token is required. The router checks that one is present; the database checks that it is valid through RLS.

**CORS**
- Only the origins in `WALLZZ_API_ALLOWED_ORIGINS` (default: `https://wallzz.ir`, `https://walllz.github.io`) get `Access-Control-Allow-Origin`.
- `Vary: Origin` is always sent, so caches keep the answers apart.

**Deprecation**
- `/catalog` is marked `deprecated: true` in the spec and sends `Deprecation: true`. It is kept for the offline fallback until the app moves to `/wallpapers`.

## 4. Endpoints

| Method | Path | Auth | Database call | Success |
|---|---|---|---|---|
| GET | `/wallpapers?category&limit&offset` | public | `wallpaper_page` | 200 envelope |
| GET | `/wallpapers/{slug}` | public | `wallpaper_by_slug` | 200 object, 404 if missing |
| GET | `/sitemap-entries` | public | `sitemap_entries` | 200 `{data}` |
| GET | `/catalog` (deprecated) | public | `catalog_json` | 200 object, 502 if the shape is wrong |
| GET | `/notifications` | public | `notifications_json` | 200 |
| GET | `/me/sync` | user | `my_sync` | 200 |
| POST | `/me/push-subscriptions` | optional | `save_push_subscription` | 204 |
| DELETE | `/me/push-subscriptions?endpoint=` | optional | `delete_push_subscription` | 204 |
| POST | `/events` | public | `track_event` | 202 |
| POST | `/rum-samples` (max 50 items) | public | `rum_track` | 202 |
| POST | `/client-errors` | public | insert into `client_errors` | 202 |

## 5. What the tests show

`npm test` runs 42 tests (13 services, 8 core, 21 API) and all pass. Two defects were found and fixed while writing them:
1. `validateCatalog` crashed (500 instead of a clean 502) when `wallpapers` was not an array. Fixed in `src/services/contracts.js`. This bug was in step 2.
2. A 405 response did not send the `Allow` header required by the standard. Fixed in `api/router.mjs`.

`npm run check:openapi` confirms that `api/openapi.json` matches the route table.

`npm run check:db -- --app <wallzz folder>` (or `--app` directly) reports 0 errors. The new layer calls `wallpaper_page`, `wallpaper_by_slug`, `sitemap_entries`, `track_event`, `rum_track`, and inserts into `client_errors`. Three functions that were unused in step 2 are now used (see `docs/contract-report-step3.txt`).

## 6. Known gaps (to handle in later steps)

1. **No version in the path yet.** Paths are `/wallpapers`, not `/v1/wallpapers`. Step 4 adds the version prefix and the deprecation rules.
2. **Not deployed or run live.** `api/edge/index.ts` has not been executed in Deno. Test it with `supabase functions serve api` before deploying, then call each endpoint against the real project.
3. **Push subscription delete uses the endpoint URL in the query string.** It works, but the URL is long and is logged by proxies. An id-based path would be cleaner; the database has no id column today.
4. **Duplicate `uid` field.** Wallpaper rows carry both `uid` and `id`. They are kept for compatibility; plan to drop `uid` in a new version.
5. **The app does not use this API yet.** `src/services/` still calls RPCs directly. Step 5 moves the services onto these paths, one endpoint at a time, with the old call kept as a fallback.
6. **Rate limits apply only to writes**, as set in migration 006. Read traffic is not limited in the database; the plan is Cloudflare in front of the Edge Function.
7. **Admin writes are still direct table writes**, not part of this API. The atomic publish RPC from step 2 remains open.

## 7. Adding an endpoint

1. Add an entry to `api/routes.mjs` (and a shape in `api/schemas.mjs` if the response is new).
2. Run `npm run gen:openapi`.
3. Add tests to `tests/api.test.mjs`.
4. Run `npm test` and `npm run check:openapi`.
5. If it calls a new RPC, add the migration first and run `npm run check:db`.
