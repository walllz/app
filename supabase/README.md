# Wallzz × Supabase — setup (about 20 minutes)

## 1. Create the project (skip if you already have one)
1. supabase.com → New project. Pick the region closest to your users; set a strong DB password.
2. Project Settings → API: copy **Project URL** and the **publishable key**.
3. For local development, set `WALLZZ_SUPABASE_URL` and `WALLZZ_SUPABASE_PUBLISHABLE_KEY` in an ignored `.env.<environment>` file and generate `cloud-config.js` with `node tools/build-config.mjs --out cloud-config.js`. The Pages workflow builds the public config from GitHub Actions variables/secrets. Never put the `service_role` or `sb_secret_` key in this folder.

## 2. Database
SQL Editor → New query → paste `supabase/schema.sql` → Run. It is safe to re-run.
Then create your admin login:
1. Authentication → Users → Add user (e-mail + password, tick *Auto Confirm User*).
2. SQL Editor: `insert into admins (user_id) select id from auth.users where email = 'YOUR-EMAIL';`

## 3. Content
Open `admin.html` → **Cloud (Supabase)** → sign in → **Publish changes**.
The first publish uploads everything in the admin (categories, authors, collections, wallpapers + thumbnails, notifications, plans, ads) to the tables and the public `wallpapers` Storage bucket.
Have an old export? Import the .zip in *Publish & backup* first, then publish.

## 4. Admin from any device
Open `admin.html` on any device → sign in → it loads the latest online content. Edit, then **Publish changes**. Deleting something locally deletes it online on publish (you are asked to confirm). Press **Pull** before editing on a second device.

## 5. Google sign-in for users
1. Google Cloud Console → APIs & Services → Credentials → OAuth client ID (Web). Authorized redirect URI: `https://<project-ref>.supabase.co/auth/v1/callback`.
2. Supabase → Authentication → Providers → Google: paste Client ID + Secret, enable.
3. Supabase → Authentication → URL Configuration: Site URL = your app URL; add `https://your-app-domain/**` to Redirect URLs.
4. Keep *Confirm email* ON for the e-mail provider (the admin uses e-mail + password).

Favorites, personal collections, saved collections and downloads sync automatically after login (3-way merge, works offline, pushes after every change). Logging out clears them from the device; they stay in the account.

## Notes
- Without `cloud-config.js` values the app behaves exactly as before (content.js / data/catalog.json).
- Offline: the last good cloud catalog is cached in localStorage.
- App version is 1.9.150 (`APP_VER` in index.html and `VER` in sw.js).
- Also synced per account (table user_settings): content preferences, auto-change options (not the on/off switch), theme, language, search history, recent wallpapers (10 max; written at most once per 45 s and when the app goes to background), read notifications. Category suggestions go to category_suggestions. Subscription state is NOT synced (needs real payment verification).
- Profile photo is stored in profiles.avatar_url (small data URL); reports are inserted into the reports table. Not yet wired: subscriptions/purchases with server-side payment verification. Web Push is implemented, but requires the VAPID setup below.

## v2.10.0 (admin) / v1.9.29 (app)
Run `schema.sql` once more: it adds `wallpaper_categories` (extra categories of a wallpaper) and `categories.cover_wallpaper_id` (cover of a category), and `catalog_json()` now returns `categories` per wallpaper and `cover` per category. Publishing several categories or covers needs it; everything else works without.


## Web Push (v1.9.82) — notifications that arrive even when the app is closed
Until the matching client and server VAPID keys and Supabase secrets are configured, push stays off and nothing else changes.

1. **Keys.** On any computer with Node: `npx web-push generate-vapid-keys`. You get a Public and a Private key.
2. **App build.** Add the **Public** key as the GitHub Actions repository/environment variable `WALLZZ_VAPID_PUBLIC_KEY`. The `pages.yml` workflow passes it to `tools/build-config.mjs`, which writes it to the generated `cloud-config.js` as `vapidKey`. For a local build, set `WALLZZ_VAPID_PUBLIC_KEY` in your ignored `.env.<environment>` file. Never put the Private key in the repository or browser config.
3. **Database.** SQL Editor → run `supabase/migrations/003_push.sql`. Existing notifications are marked as already pushed, so nothing old is re-sent.
4. **Function.** With the Supabase CLI (`supabase login`, `supabase link --project-ref <ref>`):
   ```
   supabase secrets set VAPID_PUBLIC_KEY=<same-public-key> VAPID_PRIVATE_KEY=<private> VAPID_SUBJECT=mailto:admin@wallzz.ir PUSH_SECRET=<any-long-random-string>
   supabase functions deploy send-push --no-verify-jwt
   ```
   (`--no-verify-jwt` is intended: the function checks the caller itself — the cron secret or a signed-in admin.)
5. **Scheduling.** A notification with "Also send as a system notification" is pushed when its *Show from* time arrives. Something has to call the function every few minutes. Enable the `pg_cron` and `pg_net` extensions (Database → Extensions), then in the SQL Editor:
   ```sql
   select cron.schedule('wallzz-push', '*/5 * * * *', $$
     select net.http_post(
       url := 'https://<project-ref>.supabase.co/functions/v1/send-push',
       headers := '{"Content-Type":"application/json","x-push-secret":"<PUSH_SECRET>"}'::jsonb,
       body := '{}'::jsonb) $$);
   ```
   Remove it later with `select cron.unschedule('wallzz-push');`.
6. **Instantly.** In the admin, open a published notification → **Send push now**.

How it works / limits
- The browser permission prompt appears only through the user's own actions (the notification switch, the "allow notifications" sheet after install, auto change). Switching it off unsubscribes the device and deletes its row.
- Each notification is pushed once (`notifications.pushed_at`). Audience *free / premium* uses the plan the app reports; subscription state is not verified on the server, so treat it as targeting, not security.
- Dead subscriptions (HTTP 404/410 from the push service) are deleted automatically on the next send.
- iPhone/iPad: push works only for the installed app (Add to Home Screen), iOS 16.4 or newer.
- Delivery to a device that is off is kept by the push service for 3 days (TTL).
- Test quickly: allow notifications in the app, publish a notification, press **Send push now**; the function answers `{"by":"admin","notifications":[{"id":…,"sent":N,…}]}` (the admin shows the count).


## Security migrations
- `migrations/004_rbac_hardening.sql` (v1.9.85): closes grant-level gaps and warns about tables without RLS. Run once, then run `checks/rbac-audit.sql` and compare with the "expected" comments.
- `migrations/005_audit_log.sql` (v1.9.86): audit_log table + triggers on the catalog / admins / subscriptions tables. Admin v2.16.0 shows it under **Audit log**.
- `migrations/006_rate_limit.sql`: database-side rate limits (HTTP 429) for reports, category suggestions, push registration and per-user tables. Test with `checks/rate-limit-test.sql`. Re-run 005 once (its IP source changed).
- `migrations/007_input_validation.sql` (v1.9.87): 31 CHECK constraints (lengths, slug format, https-only urls, avatar data-url types, size caps). Audit with `checks/input-audit.sql`.

- `migrations/008_error_tracking.sql` (v1.9.89, quality step 2): `client_errors` table for anonymous error reports from the app (`errlog.js`), rate-limited (needs 006), 14-day retention, readable only by admins; `error_summary()` feeds admin panel > **Errors** (admin v2.17.0). Test with `checks/error-tracking-test.sql`.

## Performance dashboard and Edge Function rate-limit migrations
- `migrations/012_perf_dashboard.sql` (v1.9.129): adds the OS/device-tier fields and performance trend metrics to RUM.
- `migrations/013_category_name_en.sql`: adds English category names.
- `migrations/014_rl_peek.sql` (formerly `012_rl_peek.sql`): adds the service-role-only `rl_peek()` helper used by Edge Function rate limiting. The filename was renumbered because migration version 012 is already assigned to the performance dashboard migration. The SQL uses `CREATE OR REPLACE` and explicit grants and is safe to re-run.
- Before production `supabase db push`, compare local and remote history with `supabase migration list`. Do not repair or mark remote versions as applied without confirming which SQL has actually run.
