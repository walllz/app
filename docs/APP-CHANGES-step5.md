# Changes to the Wallzz app folder (step 5)

These changes are **not** applied to the uploaded project. The package does not modify `walls-pwa`. Apply them in your repository, then run `npm run check:env -- ` (or `WALLZZ_APP=/path node tools/check-env.mjs --app ...`) and expect 0 errors.

## 1. `.gitignore` (fixes the audit error)

Add these lines:
```
.env
.env.*
!.env.example
```

## 2. `cloud-config.js` (fixes the warning)

Stop committing the file. Generate it per environment:
```
WALLZZ_ENV=production WALLZZ_SUPABASE_URL=https://ntmhlnugwbjjoobaemjd.supabase.co \
WALLZZ_SUPABASE_PUBLISHABLE_KEY=sb_publishable_... WALLZZ_APP_URL=https://wallzz.ir \
node tools/build-config.mjs --out cloud-config.js
```
Keep the publishable key value the same as today. It is public by design.

Then add `cloud-config.js` to `.gitignore`, or keep the generated file committed for the production build only and generate it in the Pages workflow (`.github/workflows/pages.yml`) from GitHub Environment variables.

## 3. Workflows: use one name per variable

`load.yml` currently maps `STAGING_SUPABASE_URL` / `STAGING_SUPABASE_KEY` to `SUPABASE_URL` / `SUPABASE_KEY`. Change to:
```yaml
environment: staging
env:
  WALLZZ_SUPABASE_URL: ${{ secrets.WALLZZ_SUPABASE_URL }}
  WALLZZ_SUPABASE_PUBLISHABLE_KEY: ${{ secrets.WALLZZ_SUPABASE_PUBLISHABLE_KEY }}
```
Create those two secrets in the GitHub Environment named `staging`. The quality scripts (`api-latency.mjs`, `k6-reads.js`) still accept the old names with a warning, so the change can be made in one pull request.

`security.yml` keeps `SUPABASE_AUDIT_DB_URL` (secret) and sets `AUDIT_DB_URL` in the job, as today.

## 4. Edge Function environment

Set in Supabase (Project Settings > Edge Functions > Secrets, or `supabase secrets set`):
```
WALLZZ_API_ALLOWED_ORIGINS=https://wallzz.ir,https://walllz.github.io
```
`SUPABASE_URL` and `SUPABASE_ANON_KEY` are provided by Supabase; do not set them yourself.

## 5. Rotation check

No credential is in the repository. If `sb_secret_` or `service_role` values were ever pasted into a commit, rotate them in Supabase and purge the history. The current scan found none.
