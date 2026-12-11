# Step 2 — Separate frontend, backend and database

Version: arch-step2 v0.2.0 (builds on arch-step1 v0.1.0; app still runs as v1.9.94, the services are not wired in yet)

## 1. The three layers

| Layer | What lives here | Owns | Talks to |
|---|---|---|---|
| Frontend | `app.js`, `index.html`, `admin.html`, `sw.js`, `src/features/`, `src/components/` | Rendering, state, routing, gestures, offline UI | Only `src/services/*` |
| Backend | `src/services/` (client side); Supabase Auth, PostgREST RPC, Edge Function `send-push` (server side) | The contract: RPC names, argument names, JSON shapes, error kinds | Database via RPC/REST only |
| Database | `supabase/schema.sql`, `supabase/migrations/*.sql` | Tables, RLS, functions, triggers, rate limits | Nothing outside itself |

Rules:
1. Frontend code never calls `fetch()` for the backend. It calls a service method.
2. A service method is the only place that knows an RPC name, a table name or a SQL argument name.
3. The database is changed only through migrations. A function name or argument is part of the contract: change it with a new migration, never by editing an old one.
4. Errors leave the backend as `AppError` with a `kind`. The UI never reads HTTP status or Supabase message text.

## 2. What was built

| File | Purpose | Replaces |
|---|---|---|
| `src/services/http.js` | One transport: `rpc`, `get`, `post`, `del`, `fireRpc`, auth header rule | Four copies of fetch: `DB.rpc` (app.js), `rpc()` in supabase-lite, `errlog.js` post, `rum.js` and `analytics.js` raw fetch |
| `src/services/errors.js` | `AppError` with kinds `network`, `auth`, `notfound`, `client`, `server` | Ad-hoc `fail()` messages in supabase-lite and app.js |
| `src/services/contracts.js` | `validateCatalog`, `validateNotifications`, `validateMySync` | Nothing; catalog was rendered without checks |
| `src/services/catalog.service.js` | Provider switch (static / cloud), validation, cache fallback | `DB.load`, `fromStatic`, `fromSupabase`, `cache`, `cached` in app.js |
| `src/services/user.service.js` | `mySync`, push subscribe / unsubscribe | Direct `SB.rest.rpc` calls in app.js |
| `src/services/telemetry.service.js` | `trackEvent`, `rumTrack`, `reportError`; all off when DNT is on | Raw fetch in analytics.js, rum.js, errlog.js |
| `src/services/index.js` | Composition root: `createServices({...})` | Globals `SB`, `CL`, `DB`, `WZAN`, `WZERR` |
| `tools/check-db-contract.py` | Checks the contract between client, build scripts and database (stdlib only) | Nothing; new |
| `tests/services.test.mjs` | 13 tests on transport, error mapping, fallback, validation, argument names, DNT | Nothing; new |

Behaviour kept on purpose:
- Publishable keys (`sb_publishable_…`) go only in `apikey`, never as `Bearer` (same rule as supabase-lite).
- Catalog from cloud is cached and used when the network is down, as before.
- Telemetry is `keepalive` and never awaited by the UI.
- Output shape of the catalog is unchanged, plus `_cloud`.

Deliberate changes:
- Cloud catalog is validated before it is rendered or cached. A bad shape falls back to cache instead of breaking the home page.
- `server` errors are reported once through `onServerError`, not from every call site.

## 3. Contract check: result on the uploaded project

Command: `python3 tools/check-db-contract.py` (full output: `docs/contract-report-step3.txt`)

Summary of the baseline run:
- Database: 24 functions, 27 tables.
- Client RPCs used: 9. All are defined, so **0 errors**.
- Direct table access from legacy client files and admin: **21 warnings**.
- Information: 13 items (see section 4).

Errors: none. The first run did report one false error (`rpc` read as a table name from `/rest/v1/rpc/…`) and one false "not called" for trigger functions. Both were fixed in the checker, and the fixes are in the file.

## 4. Findings (things to fix in later steps)

1. **Admin publish is not atomic.** `cloudPublish` in admin.html writes categories, authors, wallpapers, wallpaper_media, wallpaper_categories, collections, collection_wallpapers, notifications and app_settings in sequence, each in its own request. If one step fails in the middle, the database is left half-updated. Target: one `admin_publish(p_payload jsonb)` RPC that runs in one transaction. This is the most important backend fix.
2. **The build does not use the paged read functions.** `ARCHITECTURE.md` says `tools/build-pages.py` reads `wallpaper_page`, `wallpaper_by_slug` and `sitemap_entries`. The script calls only `catalog_json`. The checker shows these three functions are defined and not called. Either update the build or update the document.
3. **Duplicate function definitions.** `save_push_subscription` and `delete_push_subscription` are defined in 003 and again in 006; `wallpaper_page` in 002 and 007; `is_admin` in schema.sql and 004. The last definition wins, which is correct today but fragile. Consolidate in a squash migration once the contract is frozen.
4. **Legacy app reads user tables directly.** app.js reads `favorites`, `downloads`, `reports`, `profiles`, `user_settings`, `user_collections`, `user_collection_items`, `saved_collections` and `category_suggestions` through `SB.rest` or raw REST. RLS protects them, but the client holds the table layout. Target: move these into `user.service.js` in step 4 (feature extraction), one service method per use.
5. **Three telemetry paths use separate fetch code** (errlog, rum, analytics). They now go through `telemetry.service.js` in code, but the legacy files still run until they are replaced.
6. **Admin reads `blobs` from IndexedDB, not from the backend.** The checker does not flag this (correct), but the name is easy to confuse with a table. Leave as is.
7. The Edge Function `supabase/functions/send-push/index.ts` is backend code and is **not scanned** by the checker. Add it in step 3 or step 5 if its table use grows.

## 5. How to wire it in (next steps)

1. Load the services in `app.js` with `createServices({...})` and keep the old globals as thin shims that call the new services. Remove the shims one feature at a time.
2. Replace `DB.load` with `services.catalog.load()`. Diff the output of old and new against the same `data/catalog.json` and the same cloud snapshot before removing the old code.
3. Replace `SB.rest.rpc('my_sync')` and the push calls with `services.user.*`.
4. Replace the three telemetry files with `services.telemetry.*`. Keep the `WZAN.track` and `WZERR.report` names in place for existing call sites.
5. Add the `check:db` script to the CI workflow (`.github/workflows/tests.yml`) so a new RPC call without a migration fails the build.

Nothing in section 5 is done yet. `app.js` and `index.html` are not changed in this step.

## 6. Verification status (honest)

- `npm test`: 13 of 13 pass against mocked `fetch`.
- `check:db`: 0 errors on the uploaded project.
- Not run against a live Supabase project. Behaviour against real RLS and real RPC responses has not been checked.
- Not run in a browser.
