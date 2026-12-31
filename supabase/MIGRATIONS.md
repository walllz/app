# Wallzz database bootstrap and migration order

This file is the canonical migration guide for Wallzz. Keep it in sync with the SQL files in `supabase/migrations/`; CI runs `node tools/check-migrations.mjs` to detect missing, duplicate, or undocumented versions.

## New Supabase project (clean bootstrap)

1. Create the Supabase project and configure `SUPABASE_PROJECT_REF` plus the GitHub Environment secrets documented in `supabase/README.md`.
2. In the Supabase SQL Editor, run `supabase/schema.sql` once. This is the baseline schema/bootstrap file and is intentionally kept separate from the numbered migrations.
3. **Do not run `db push` until the legacy filename check is complete.** The current repository files use three-digit prefixes, while Supabase documents timestamped migration names. First link the project and run `supabase migration list --remote` with the pinned CLI. Confirm that it parses the local 002–014 files and that the remote ledger is empty or matches the intended state. If it does not, stop and plan a one-time migration-history transition; do not rename or repair versions blindly. Only after this review, set `WALLZZ_MIGRATION_HISTORY_VERIFIED=true` in the matching GitHub Environment and let the workflow apply pending SQL. The `schema.sql` baseline must exist before migration 002. If you apply SQL files manually in SQL Editor, separately reconcile the remote migration history before enabling automated `db push`.
4. Create the admin user and add its `auth.users.id` to `public.admins` as described in `supabase/README.md`.
5. Deploy the Edge Functions. `supabase/config.toml` declares the `api` and `send-push` functions and their JWT verification policy; the deployed handlers perform their own authorization checks.

## Existing project / production deploy

The release workflow is forward-only. It runs `supabase migration list --remote` for visibility, then `supabase db push --yes --remote` only when the matching GitHub Environment variable `WALLZZ_MIGRATION_HISTORY_VERIFIED=true` is set. It does not roll migrations back.

Before enabling automated migration deploy on an existing database:

- Confirm that `schema.sql` has already been applied.
- Compare the remote migration history with the local files using `supabase migration list --remote`.
- If a migration was previously pasted into SQL Editor and run manually but is missing from the remote history, **do not blindly push or repair the history**. Review the exact SQL and remote schema first, then reconcile the migration history deliberately.
- Set the GitHub Environment secrets `SUPABASE_ACCESS_TOKEN` and `SUPABASE_DB_PASSWORD` for the matching environment. The workflow fails with an explicit message if either is missing.
- After verifying the remote list against the local inventory, set the GitHub Environment variable `WALLZZ_MIGRATION_HISTORY_VERIFIED=true`. Keep it unset/false until that review is complete.

## Ordered migration inventory

| Version | File | Purpose / dependency |
|---:|---|---|
| Baseline | `schema.sql` | Base tables, policies and `catalog_json()` contract; run before 002 on a new project. |
| 002 | `002_seo_and_paging.sql` | Paged catalog reads and static-page RPCs; follows the baseline. |
| 003 | `003_push.sql` | Push subscriptions and notification delivery records; follows 002. |
| 004 | `004_rbac_hardening.sql` | Role/grant hardening; follows 003. |
| 005 | `005_audit_log.sql` | Audit log and catalog/admin triggers; follows 004. |
| 006 | `006_rate_limit.sql` | Database rate-limit helpers; follows 004 and 005. |
| 007 | `007_input_validation.sql` | Database-side value and URL constraints; follows 004–006. |
| 008 | `008_error_tracking.sql` | Client error table and admin summary; requires 006 rate-limit helpers. |
| 009 | `009_analytics.sql` | Anonymous usage analytics; requires 006 and 008. |
| 010 | `010_rum.sql` | Real-user performance metrics; requires 006. |
| 011 | `011_rum_ads.sql` | Ad-network RUM fields; follows 010. |
| 012 | `012_perf_dashboard.sql` | Performance dashboard segments/metrics; follows 011. |
| 013 | `013_category_name_en.sql` | English category names and catalog output. |
| 014 | `014_rl_peek.sql` | Service-role rate-limit peek helper; uses 006 and is intentionally numbered 014 because 012 is already assigned. |
| 015 | `015_catalog_speed.sql` | Faster `catalog_json()` (same output) with joins instead of per-row sub-selects, plus indexes for the catalog and the likes view. Safe to re-run. |
| 016 | `016_catalog_paged.sql` | `catalog_light()` (startup catalog without wallpapers) and `wallpaper_feed(offset, limit)` (wallpapers page by page, newest first). `catalog_json()` is unchanged. Run after 015. |
| 017 | `017_avif_mime.sql` | Adds `image/avif` to the allowed MIME types of the `wallpapers` storage bucket (AVIF thumbnail sizes and originals). Safe to re-run. Run after 016. |
| 018 | `018_wallpaper_color.sql` | Adds `wallpapers.dominant_color` (`#rrggbb`, measured by the admin from each image). Re-creates `catalog_json()` and `wallpaper_feed()` with one more key, `dom`. Wallpapers without a colour yet get one on the next admin publish. Safe to re-run. Run after 017. |
| 019 | `019_colour_switch.sql` | Admin switch for the colour filter and colour collections: `app_settings.colour` = `{"on": true|false}` (default on), returned by `catalog_light()` as `colour`. Run after 018. |
| 020 | `020_admin_ranking.sql` | `admin_wallpaper_ranking(days, limit)`: per wallpaper, favourites (week / month / all) and signed-in downloads in the period. Admins only. Used by the admin Analytics page (admin 2.26.0). Run after 019. |
| 021 | `021_quality_views.sql` | `rum_by_device(days)`: exact p75 and good share per metric and device class. `quality_by_version(days)`: errors per app version next to the measured visits of that version. Admins only; used by the admin Speed & errors page (admin 2.27.0). Run after 020. |
| 022 | `022_exit_events.sql` | Adds the `exit` event (the screen where a visit ends, counted by analytics.js when the page is hidden). Re-creates `track_event()`. Admin page Where people leave (admin 2.28.0). Run after 021. |
| 023 | `023_ads_plans_events.sql` | Adds the `ad_view` (ad on screen, once per ad per screen per visit, free users) and `plan_tap` (buy button) events, and `plan_view` is now sent. Re-creates `track_event()`. Admin page Ads & Wallzz+ (admin 2.29.0). Run after 022. |
| 024 | `024_visitors.sql` | Anonymous visitor counts: a daily-active hash per visit (sha256 of a monthly salt, IP and browser; raw values never stored; salts of past months deleted; hashes kept 35 days). Re-creates `track_event()`. `visit_summary(days)` and `visit_month_to_date()` for the admin Visitors page (admin 2.30.0). Run after 023. |
| 025 | `025_notif_switch.sql` | Admin master switch for notifications: `app_settings.notif` = `{"on": true|false}` (default on), returned by `catalog_light()` as `notif`. Off = the app hides the bell and the notifications page and sends no notification of its own. Admin 2.50.0, app 1.9.204. Run after 024. |
| 026 | `026_fix_percentile_round.sql` | Fix: `rum_summary()`, `rum_ads_impact()` and `rum_by_device()` called `round(double precision, int)`, which does not exist, so the admin Performance pages failed once `rum_samples` had data. The percentile is now cast to numeric. Run after 025. |
| 027 | `027_collection_name_en.sql` | Adds `collections.name_en` (English collection name edited in the admin); `catalog_light()` returns it as `titleEn`. Admin 2.54.1. Run after 026. |
| 028 | `028_device_profiles.sql` | Table `device_profiles` + `save_device_profile(p_device, p_data)`: the app's Edit profile > Save stores name, birth date, email, phone, news flag, login method and app version with a per-install device id and coarse device facts, for guests and signed-in users. No direct table access; admins can read. Rate limited. App 1.9.248. Run after 027. |
| 029 | `029_newsletter.sql` | Newsletter list: table `newsletter_subscribers` (e-mail, subscribed, source, `unsub_token`), filled by `save_device_profile()` and a trigger on `profiles`; `newsletter_unsubscribe(token)` for `unsubscribe.html`; admin-only `newsletter_summary()` and `newsletter_export()` (CSV in the admin Newsletter page, admin 2.55.0). Re-creates `save_device_profile()`. Run after 028. |
| 031 | `031_private_settings.sql` | Admin-only settings for the SMS provider; follows 030. |
| 032 | `032_popularity.sql` | Per-wallpaper views/downloads and popularity score; follows 031. |
| 033 | `033_admin_insights.sql` | Admin-only summary of the database for the Analytics page; follows 032. |

## Notes

- The numbered migration series intentionally starts at 002 because the initial schema is `schema.sql`, not `001_*.sql`.
- **Important compatibility warning:** [Supabase CLI migration docs](https://supabase.com/docs/reference/cli/supabase-migration-new) specify timestamped filenames. The existing files use three-digit prefixes (`002_...` through `014_...`). Supabase documentation specifies timestamped filenames (`YYYYMMDDHHmmss_name.sql`). These legacy filenames may not be accepted/compared consistently by all CLI versions. They are intentionally frozen here because renaming them changes migration version identifiers and could cause already-applied production SQL to be replayed. Before enabling the CI push gate, run `supabase migration list --remote` with the pinned CLI and confirm every expected local version matches the remote history. If the CLI does not parse the legacy names or the history differs, stop and plan a one-time migration-history transition; do not rename files or run `migration repair` blindly.
- New migrations must use the documented 14-digit UTC timestamp format and be added after this controlled legacy transition (do not create another three-digit version).
- `schema.sql` is a bootstrap snapshot. After initial setup, use forward numbered migrations for changes; do not treat re-running the bootstrap as the normal upgrade path.
- `supabase/functions/api/index.ts` is the canonical Supabase entry wrapper and imports the implementation from `api/edge/index.ts`.

- `030_phone_login.sql` — phone number on new profiles, `login_events` sign-in log.
- `035_wallpaper_page.sql` — per-wallpaper web page settings (`wallpapers.page`, `wallpaper_page_settings()`).

| 034 | `034_video_preview.sql` | Video preview settings. |
| 035 | `035_wallpaper_page.sql` | Per-wallpaper page settings. |
| 036 | `036_editorial_social.sql` | Blog posts with RLS and admin-visible social action history. Run after 035. |
| 037 | `037_editorial_workflow.sql` | Editorial scheduling, related wallpapers and social action details. Run after 036. |
| 038 | `038_bazaar_purchases.sql` | Cafe Bazaar receipts. Run after 037. |
| 039 | `039_bazaar_login.sql` | Sign in with Bazaar (`bazaar_accounts`), renewal state of a subscription. Run after 038. |
| 040 | `040_bazaar_grants.sql` | Access of the Bazaar functions (service_role) to their tables. Run after 039. |
