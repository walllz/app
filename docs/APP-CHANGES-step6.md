# Changes to the Wallzz app repository (step 6)

Apply these in the repository, not in this package.

## 1. Files to add
- `.github/workflows/ci.yml`, `deploy-staging.yml`, `release.yml`, `rollback.yml`, `pages.yml` (replaces the existing `pages.yml`)
- `.github/dependabot.yml`, `.github/CODEOWNERS`, `.github/PULL_REQUEST_TEMPLATE.md`
- `tools/` and `config/` from this package (they are needed by the workflows)
- `CHANGELOG.md` (baseline below)

## 2. Files to remove
- `.github/workflows/tests.yml`: its checks are in `ci.yml` (`app-static` job). Keeping both would run the same checks twice and let them drift.

## 3. Baseline changelog

Create `CHANGELOG.md`:
```markdown
# Changelog

## 1.9.94 - 2026-12-11

### Other
- Baseline for the release process. Earlier history is in README.txt.
```
Commit as `docs: add changelog baseline`, then tag `v1.9.94`.

## 4. Repository setup
See `docs/STEP6-git-cicd.md`, section 6. In short: branch protection on `main`, environments `staging` and `production` (with required reviewers), repository variables `WALLZZ_SUPABASE_URL`, `WALLZZ_APP_URL`, repository secret `WALLZZ_SUPABASE_PUBLISHABLE_KEY`.

## 5. Check before the first release
```

npm test
```
Expect: `release v1.9.94 (1.9.94) is consistent`.
