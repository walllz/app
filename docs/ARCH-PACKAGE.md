# Wallzz architecture package (v0.8.2, steps 1–8 (step 8 in progress: 8.3 of 8.10))

1. Modular, component-based structure (src/core, src/components, src/features)
2. Frontend / backend / database separation (src/services, tools/check-db-contract.py)
3. Standard REST API (api/routes.mjs, api/router.mjs, api/openapi.json)
4. API versioning (api/versions.mjs, api/versions/v1.openapi.json, tools/api-compat.mjs)
5. Environment variables and secrets (config/, tools/build-config.mjs, tools/check-env.mjs, .env.example)
6. Git and CI/CD (.github/workflows/, tools/changelog.mjs, tools/commit-lint.mjs, tools/check-release.mjs, tools/smoke-test.mjs)
7. Error handling and centralised logging (src/observability/, tools/log-report.mjs)
   7b. One error handler for browser and Edge Functions (src/observability/error-center.js, edge-guard.mjs)

8. Speed and performance (config/perf-budget.mjs, tools/check-vitals.mjs, tools/audit-assets.mjs, tools/check-delivery.mjs, docs/STEP8-performance.md)

Commands (Node 18+, no install):
    npm test                                  156 pass, 1 skipped (drift check needs WALLZZ_APP)
    npm run check:openapi                     committed spec matches the routes
    npm run check:compat                      no breaking change against frozen versions
    npm run check:env     (WALLZZ_APP=/path)  configuration audit
    npm run check:db      (WALLZZ_APP=/path)  frontend/database contract
    node tools/check-release.mjs vX.Y.Z --app /path   tag matches the files
    node tools/smoke-test.mjs https://<project>.supabase.co/functions/v1/api

Docs: docs/STEP1 … STEP7, STEP7b. Changes needed in the app repository: docs/APP-CHANGES-step5.md, step6, step7 and step7b.
The app itself is not changed by this package.
    npm run perf:vitals -- --samples vitals.jsonl | --lighthouse a.json b.json
    npm run perf:audit -- --dir dist [--max-warnings N]
    npm run perf:delivery -- <https urls...> [--warn-only]
    npm run logs:report -- <log export> --max-error-rate 0.02
