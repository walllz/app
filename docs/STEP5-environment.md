# Step 5 — Environment variables and secrets

Version: arch-step5 v0.5.0 (cumulative: steps 1–5)

## 1. What was wrong

Checked against the uploaded project (`wallzz-seo-step8-duplicates-1994.zip`):

1. **One environment only.** `cloud-config.js` is a hand-written file with the production project URL and key. A staging build cannot be made without editing the file.
2. **Three names for the same thing.** The Edge Function reads `SUPABASE_ANON_KEY`; the load test and the synthetic monitor read `SUPABASE_KEY`; the staging secret is `STAGING_SUPABASE_KEY`.
3. **No record of what exists.** Twelve variables are read across JavaScript, TypeScript, Python, k6 and the workflows. None are listed in one place, and nothing checks the list.
4. **Secrets are safe today, by convention only.** A grep of the whole project found no `sb_secret_` value and no `service_role` JWT. The one JWT-looking string is a test fixture for error redaction (`quality/tests/errlog.test.js`). Nothing enforces this.
5. **`.gitignore` does not exclude `.env` files.** A developer who creates a local `.env` with a secret can commit it.
6. **Naming drift in this package.** Step 3 used `API_ALLOWED_ORIGINS` in the Edge wrapper; the audit found it, and it is now `WALLZZ_API_ALLOWED_ORIGINS`.

## 2. The model

Every variable has one **kind**. The kind decides where it may go.

| Kind | May go to | Examples |
|---|---|---|
| `public` | Browser (generated `cloud-config.js`) | `WALLZZ_SUPABASE_URL`, `WALLZZ_SUPABASE_PUBLISHABLE_KEY`, `WALLZZ_APP_URL`, `WALLZZ_VAPID_PUBLIC_KEY` |
| `server` | Edge Functions, scripts. Not the browser | `WALLZZ_API_ALLOWED_ORIGINS`, `SUPABASE_URL`, `VAPID_SUBJECT` |
| `secret` | Supabase secrets or GitHub Environment secrets only | `SUPABASE_SERVICE_ROLE_KEY`, `VAPID_PRIVATE_KEY`, `PUSH_SECRET`, `AUDIT_DB_URL` |
| `build` / `ci` | Build scripts and CI only | `WALLZZ_ENV`, `WZ_BASE`, `SITE_URL` |

Names: product variables start with `WALLZZ_`. Platform-provided variables (`SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`) keep their names because Supabase sets them.

Environments: `development` (defaults, no cloud), `staging`, `production`. Required variables are listed per environment in the schema. A production build with a missing value stops and lists every missing value.

## 3. What was built

| File | Purpose |
|---|---|
| `config/env.schema.mjs` | **Single source of truth**: each variable, kind, format, requirement per environment, legacy names, and the files that use it. Also the CI secret names |
| `config/env.mjs` | Loader and validator. Scopes (`client`, `server`, `build`, `ci`) decide what is returned. Detects `sb_secret_` keys and `service_role` JWTs by value, not by name |
| `tools/build-config.mjs` | Writes `cloud-config.js` for one environment from variables or an env file. Refuses to write a secret-looking value |
| `tools/check-env.mjs` | Static audit: reads not in the schema, schema entries that a file no longer mentions, secrets in client files, `.gitignore`, `.env.example` |
| `.env.example` | Every variable with a comment, no real values. Secret lines must be empty (checked by the tests) |
| `tests/env.test.mjs` | 15 tests: schema, required values per environment, key formats, scope rules, legacy names, env-file parsing, the audit itself |

## 4. Results

- `npm test`: 75 of 75 pass (8 core, 13 services, 21 API, 18 versioning, 15 env).
- `check:env` on the uploaded project: **1 error, 1 warning**:
  - ERROR: `.gitignore` does not exclude `.env` files. Fix in `docs/APP-CHANGES-step5.md`.
  - WARN: the Supabase project URL is written in `cloud-config.js`. Fix: generate the file with `build-config`.
- No secret-looking value in any client file.

Examples:
```
WALLZZ_ENV=staging WALLZZ_SUPABASE_URL=https://x.supabase.co \
WALLZZ_SUPABASE_PUBLISHABLE_KEY=sb_publishable_... WALLZZ_APP_URL=https://staging.wallzz.ir \
node tools/build-config.mjs --out dist/cloud-config.js            # ok

WALLZZ_ENV=production WALLZZ_SUPABASE_PUBLISHABLE_KEY=sb_secret_... node tools/build-config.mjs
# ConfigError: WALLZZ_SUPABASE_PUBLISHABLE_KEY contains a secret key ...
#              WALLZZ_SUPABASE_URL is required in production ...
```

## 5. Decisions for you

1. **Staging project.** The loader and the build work for `staging` now. A real staging Supabase project is still needed to use it.
2. **Where `cloud-config.js` lives.** Generated into `dist/` by the Pages workflow is the clean option. It means the repository no longer contains the production URL. The URL is not a secret, so keeping it committed is also acceptable. Choose one.
3. **GitHub Environments.** The recommendation is to use two GitHub Environments (`staging`, `production`), each with its own secrets under the `WALLZZ_` names, instead of repository-wide `STAGING_*` secrets.

## 6. Limits

- The audit reads files; it cannot read the platform's secret store. Whether the secrets are set correctly in Supabase and GitHub is not verified here.
- The schema says which files use a variable, and the audit checks that the file mentions it. It does not check that the file uses it correctly.
- The app itself does not read the generated config yet. `cloud-config.js` in the uploaded project is still hand-written.
- Not run in CI, not run against any live project.
