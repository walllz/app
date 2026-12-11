# Merge notes: wallzz-arch v0.8.2 into wallzz v1.9.94 (SEO step 8, duplicates)

Added: api/ config/ docs/ src/ tests/ package.json .env.example CHANGELOG.md (baseline 1.9.94),
tools/*.mjs + check-db-contract.py, workflows ci / deploy-staging / release / rollback, dependabot.yml, CODEOWNERS, PR template.
Arch README is docs/ARCH-PACKAGE.md (ARCHITECTURE.md of the app is untouched).

Applied from APP-CHANGES:
- step 5: .env lines in .gitignore.
- step 6: new pages.yml (builds the latest release tag, writes cloud-config.js from variables), tests.yml removed (its checks are in ci.yml app-static).
- step 7: send-push no longer returns the internal error text (request_id instead) and writes one push.run log line.

Adjusted so the package works inside this repo:
- package.json has no "type":"module" (it would turn app.js/errlog.js and quality/tests into ES modules); src/package.json has it instead.
- tools/check-env.mjs skips tests/; config/env.schema.mjs and .env.example list SUPABASE_ACCESS_TOKEN; one docs line reworded for check-https.

NOT applied:
- step 5 item 3 (load.yml variable rename): quality scripts still read SUPABASE_URL / SUPABASE_KEY.
- step 5 item 2: cloud-config.js is still committed (pages.yml overwrites it on deploy).
- step 7 item 3 (request_id in errlog.js) and step 7b (error-center instead of errlog.js): check-release and version-sync still require errlog.js.

Before the first release: create environments staging/production, variables WALLZZ_SUPABASE_URL and WALLZZ_APP_URL,
secrets WALLZZ_SUPABASE_PUBLISHABLE_KEY and SUPABASE_ACCESS_TOKEN (docs/STEP6-git-cicd.md section 6); then tag v1.9.94.
