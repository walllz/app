# Wallzz × Supabase — setup (about 20 minutes)

## 1. Create the project (skip if you already have one)
1. supabase.com → New project. Pick the region closest to your users; set a strong DB password.
2. Project Settings → API: copy **Project URL** and the **anon / publishable key**.
3. Paste both into `cloud-config.js`. (Never put the `service_role` key anywhere in this folder.)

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
- Version is 1.8.8 (`APP_VER` in index.html and `VER` in sw.js).
- Also synced per account (table user_settings): content preferences, auto-change options (not the on/off switch), theme, language, search history, recent wallpapers (10 max; written at most once per 45 s and when the app goes to background), read notifications. Category suggestions go to category_suggestions. Subscription state is NOT synced (needs real payment verification).
- Profile photo is stored in profiles.avatar_url (small data URL); reports are inserted into the reports table. Not yet wired: subscriptions/purchases, server-sent push.

## v2.10.0 (admin) / v1.9.29 (app)
Run `schema.sql` once more: it adds `wallpaper_categories` (extra categories of a wallpaper) and `categories.cover_wallpaper_id` (cover of a category), and `catalog_json()` now returns `categories` per wallpaper and `cover` per category. Publishing several categories or covers needs it; everything else works without.
