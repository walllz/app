# Step 6 — Git and CI/CD

Version: arch-step6 v0.6.0 (cumulative: steps 1–6)

## 1. What was wrong

Checked against the uploaded project:

1. **Every hourly build publishes whatever is on `main`.** `pages.yml` runs at minute 17 of every hour and deploys the site from `main`. A merge that has not been tested or reviewed goes live within the hour.
2. **Nothing ties a release to a version.** The app version is typed by hand in two places (`sw.js` VER, `index.html` APP_VER) plus four `?v=` tags. The existing `version-sync` test catches a mismatch, but no step creates a tag, a changelog entry, or a release record.
3. **Edge Functions and migrations are deployed by hand** (`supabase functions deploy`, SQL Editor). There is no record of what is live and no automated check after a deploy.
4. **No staging gate.** Changes to the database and the API reach production directly.
5. **No rollback path** except re-editing files under pressure.
6. **Two CI definitions** (`tests.yml` and the new `ci.yml`) would drift; the new one replaces the old one.

## 2. The model

**Branches.** `main` is always deployable. Work happens on short-lived branches and enters `main` through a pull request. Direct pushes and force pushes to `main` are blocked (branch protection, section 6).

**Commits.** Conventional commits: `type(scope): description`. Types: `feat`, `fix`, `perf`, `refactor`, `docs`, `security`, `revert`, `test`, `build`, `ci`, `chore`. A `!` after the type, or a `BREAKING CHANGE:` footer, marks a breaking change. The commit messages are the source of the changelog.

**Versions.** The app version is `X.Y.Z`. A release is a git tag `vX.Y.Z` on `main`. The tag must equal `sw.js` VER, `index.html` APP_VER and every `?v=` tag, and `CHANGELOG.md` must have a section for it. The next version follows from the commits: breaking → major, `feat` → minor, otherwise patch.

**Environments.** Three, all using the same code:
| Environment | Trigger | Gates |
|---|---|---|
| CI (every PR and push to `main`) | automatic | commit messages, unit tests, contract checks (API spec, frozen API versions, DB contract, configuration audit), app syntax and quality tests, configuration build |
| staging | every push to `main` | the CI gates, then migrations, Edge Functions, smoke test on the staging project |
| production | tag `vX.Y.Z` | CI, tag consistency check, **manual approval** for migrations and functions (GitHub Environment `production`), smoke test, site build from the tag |

**Site build.** Pages is built from the **latest release tag**, not from `main`. The hourly run still refreshes the content from Supabase (wallpapers, categories) but keeps the app code at the last release. This removes finding 1.

## 3. Workflows

| File | Trigger | What it does |
|---|---|---|
| `.github/workflows/ci.yml` | PR, push to `main`, called by other workflows | Five jobs: commit messages (PR only), unit tests, API and configuration contracts, app files, configuration build |
| `.github/workflows/deploy-staging.yml` | push to `main` | CI, then migrations, Edge Functions, smoke test on staging |
| `.github/workflows/release.yml` | tag `vX.Y.Z` | CI, tag consistency, migrations (approval), Edge Functions (approval), smoke test, site build |
| `.github/workflows/rollback.yml` | manual, input: a tag | Tag check, Edge Functions redeployed from that tag, smoke test, site built from it |
| `.github/workflows/pages.yml` | hourly, manual, called by release and rollback | Builds the site from the latest release tag (or the given ref), generates SEO pages, deploys Pages |
| `.github/dependabot.yml` | weekly | Keeps action versions current (grouped into one pull request) |

Tools used by the workflows (all in `tools/`, stdlib or Node only):
- `commit-lint.mjs`: checks commit subjects in a range.
- `changelog.mjs`: builds a changelog section from `git log` (`--write` prepends it to `CHANGELOG.md`).
- `release-version.mjs`: tag parsing, version comparison, next version from commits.
- `check-release.mjs`: checks that a tag matches `sw.js`, `index.html`, `CHANGELOG.md`.
- `smoke-test.mjs`: six read-only checks against a live API: current version, envelope, problem 404 and 400, unversioned redirect, sitemap source.

## 4. Rollback

- **Code and functions:** run `rollback.yml` with the previous tag. It redeploys the Edge Functions from that tag, runs the smoke test, and rebuilds the site from it.
- **Database:** migrations are forward-only. A bad schema change is undone by a new migration, never by editing or deleting an applied one. This is why migrations run in their own approved job before the functions.
- **Site:** rebuilt from the tag by `rollback.yml`. The hourly job also keeps building from the latest tag, so the rollback stays in place until the next release.

Before a release, check the migration for destructive statements (DROP, column type change, data deletion). Those need a reviewer who reads the SQL.

## 5. Results

- `npm test`: 84 of 84 pass (added 9 release tests: tags, versions, commit lint, changelog, release consistency, smoke test).
- Workflow files parse as YAML; every reusable call points to an existing file.
- The changelog and commit-lint tools were run in a real git repository: a bad commit message is reported with its position; a breaking change is listed once under "Breaking"; the next version from those commits is 2.0.0.
- `check-release` on the uploaded project: `v1.9.94` is consistent except for the missing `CHANGELOG.md` (created as a baseline, see the app changes).

## 6. Setup in GitHub (one time)

1. Create the repository from the uploaded app folder, with this package merged into its root. Run `git init`, commit, push.
2. Branch protection on `main`: require a pull request; require status checks `commits`, `node-tests`, `contracts`, `app-static`, `build`; require review from Code Owners; block force pushes and deletion; require linear history.
3. Environments:
   - `staging`: no reviewers. Variables: `SUPABASE_PROJECT_REF`, `STAGING_API_URL`. Secret: `SUPABASE_ACCESS_TOKEN`.
   - `production`: **required reviewers**; deployment branches limited to tags `v*`. Variables: `SUPABASE_PROJECT_REF`, `PRODUCTION_API_URL`. Secret: `SUPABASE_ACCESS_TOKEN`.
   - `github-pages`: created by Pages.
4. Repository variables (public values): `WALLZZ_SUPABASE_URL`, `WALLZZ_APP_URL`. Repository secret: `WALLZZ_SUPABASE_PUBLISHABLE_KEY`. Public values are repository-level so the hourly job can read them without an approval.
5. Edge Function secrets are set in Supabase, not in GitHub (step 5).
6. Tag the baseline: `git tag v1.9.94` on the commit that matches the current app, after `CHANGELOG.md` exists.

## 7. Limits and decisions

1. **Not run.** The workflows have not been executed on GitHub. The first run will show any setup mistake (missing variable, wrong environment name). Start with a pull request against a test repository.
2. **`supabase db push` needs the project to be linked and the migration history to match.** If migrations were applied by hand in the SQL Editor, the history table will not match and the push will fail. Record existing migrations with `supabase migration repair` before the first automated push.
3. **Tag protection.** Tags can be pushed by anyone with write access unless tag protection rules are set. Add a rule for `v*` (GitHub: Settings > Rules > Tag rulesets).
4. **Changelog quality depends on commit messages.** Messages like "update stuff" are rejected in PRs, but the squash-merge title is what lands in `main`. Make the squash title follow the same format (set it in repository settings: default to pull request title).
5. **The site is still a static build from Supabase data.** The app does not yet call the `/v1` API (see step 4, limits).
