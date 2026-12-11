# Step 4 — API versioning

Version: arch-step4 v0.4.0 (cumulative: steps 1–4)

## 1. Scheme

- The major version is in the path: `/v1/wallpapers`. Each Edge Function URL is `…/functions/v1/api/v1/…`. The `functions/v1` part is Supabase's own path and is not the API version.
- **Within a version, changes are additive only.** New optional fields, new optional parameters, new endpoints, and new response status codes are allowed. Clients must ignore fields they do not know.
- **Any breaking change needs a new version.** Breaking means: removing a path, operation, parameter, response field, or response status; making an optional parameter required; adding a required request field; changing a type; narrowing an allowed range or enum.
- Each route lists the versions it belongs to (`versions: ['v1']`). The default is `['v1']`, so routes do not disappear from an old version when a new one is added.

## 2. Lifecycle

| State | What happens | Headers |
|---|---|---|
| `current` | Served, documented, new clients use it | `X-API-Version` |
| `deprecated` | Served. Sunset is announced; at least six months of notice | + `Deprecation` (RFC 9745, structured date), `Sunset` (RFC 8594), `Link: <successor>; rel="successor-version"` on deprecated operations |
| `sunset` | Answered with `410 Gone` (problem details) and a `Link` to the current version | — |

Unversioned requests (`/wallpapers`) get `308 Permanent Redirect` to `/v1/wallpapers`, with the query string kept. A 308 keeps the method, so a POST is not turned into a GET.

Unknown versions (`/v9/…`) get `404` with the list of supported versions.

Right now `/catalog` is deprecated (sunset 2027-06-30, successor `/v1/wallpapers`).

## 3. How it is enforced

| Tool | What it checks | Runs in |
|---|---|---|
| `api/versions.mjs` | The registry: which versions exist, their state | Router and generator |
| `api/versions/v1.openapi.json` | **Frozen snapshot** of v1 as released | Read by the compat check |
| `tools/api-compat.mjs` | Compares every frozen snapshot with the live routes of that version. Reports breaking and additive changes | `npm run check:compat` |
| `tests/versioning.test.mjs` | Redirects, 404 and 410 for versions, deprecation headers, version filtering, and six compatibility-rule tests | `npm test` |

If someone changes v1 in a way that breaks clients, `check:compat` exits 1 and names the change. For example, removing a `limit` parameter gives: `BREAKING GET /v1/wallpapers: removed query:limit`. This was checked against the real spec.

Snapshots are only refreshed on purpose. The v1 snapshot was refreshed once, before any client used it, because one description string changed (`Edge Function, version v1` → `Edge Function, API version v1`). The compat check confirmed zero breaking changes between the old and the new snapshot.

## 4. Procedure for a breaking change (v2)

1. Add `v2` to `api/versions.mjs` with status `current`. Set `v1` to `deprecated` with `sunset` (set it in the route entries for the routes you deprecate).
2. Add the new routes with `versions: ['v2']`, or add `'v2'` to the list of routes that stay the same.
3. `npm run gen:openapi` regenerates `api/openapi.json` for v2. Freeze v2 when it is released: `cp api/openapi.json api/versions/v2.openapi.json`.
4. `npm run check:compat` keeps checking v1 against its snapshot, so v1 cannot change while it is supported.
5. Switch `sunset` only after the notice period. Then `v1` answers 410.

## 5. Results of the checks

- `npm test`: 60 of 60 pass (8 core, 13 services, 21 API, 18 versioning).
- `npm run check:compat`: 0 breaking changes against v1.
- `npm run check:openapi`: `api/openapi.json` matches the route table.
- `check:db` on the uploaded project: 0 errors.

## 6. Limits and open decisions

1. **Sunset dates are proposals.** The six-month minimum is a policy choice. The date 2027-06-30 for `/catalog` needs your decision before it is published.
2. **Only one version exists.** The machinery for two versions is tested with a fake `v2`, but no real v2 has been built.
3. **The Edge Function is still not run in Deno.** The redirect fix (prefixing `Location` with `/functions/v1/api`) is in `api/edge/index.ts` and is covered only by reading the code. Test it with `supabase functions serve api`.
4. **The app still calls the database directly** (RPC names, not `/v1/...` paths). Moving the services to `/v1/...` is the next migration step and is not done.
5. **Deprecation is a header only.** Nothing tells the app that it uses an old endpoint. If the app moves to `/v1/` paths, this is no longer a problem; before that, the admin would need to read `Deprecation` in the logs.

## 7. Verification status

Tested in Node only, with fake database responses. Not run against the live Supabase project. The app is not changed in this step.
