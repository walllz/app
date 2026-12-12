# Changelog

## 1.9.107 - 2026-12-12

### Admin 2.20.0 - wallpaper list
- Mouse selection: drag a rectangle over empty space in the wallpaper grid to select every card it touches (Ctrl/Shift adds to the selection). Dragging over the grid in Select mode works anywhere. The selection bar then appears as before.
- Reorder by drag and drop: drag a card onto the left or right half of another card. The new order is kept in the admin (and in the exported `content.js` order). Reordering is off while Select mode is on.
- Drop files on the list to add them. One file opens the full new-wallpaper form with the file already attached (video gets its poster from the first frame). Several files open a review form with a title, category and author per file; nothing is added until you confirm.

### Content
- No content changes: `content.js`, `admin-backup.json` and `data/` are unchanged.

## 1.9.106 - 2026-12-12

### Me page (app)
- The "Vibration" (لرزش) setting is removed from Me > App. Haptic pulses are always on where the browser supports the Vibration API.
- "Live preview" (پیش‌نمایش زنده) is shown only when the catalog has wallpapers other than regular ones (video, 24-hour, dual or battery).

### Content
- No content changes: `content.js`, `admin-backup.json` and `data/` are byte-identical to 1.9.104, so content updated in the admin keeps working with the existing images.

## 1.9.105 - 2026-12-12

### Home and cards (app)
- Wallpaper cards: the object icons (image / video / 24-hour / battery badges) and the "wallpaper / lock screen" text labels are shown only on dual (lock + home) cards. Other cards show just the thumbnail (and the play mark on videos, and the rank on Popular).
- Wallpapers tab: the "Popular collections" heading and its row are hidden when there are no collections.

### Categories (admin 2.19.0 + app)
- Every category has an English name next to its Persian one. Both are edited in the admin, exported in `content.js` (`nameEn`) and read by the app: in English mode the app shows the English name.
- Cloud: `categories.name_en` (migration `supabase/migrations/013_category_name_en.sql`, also in `schema.sql`); `catalog_json()` returns `nameEn`. Run the migration once before publishing English names; publishing without it stops with a message and changes nothing else.
- Deleting a category asks first, with a checkbox "Also delete the wallpapers of this category and their images":
  - not ticked: the category is removed; its wallpapers stay in their other categories, and a wallpaper with no category left goes to Unassigned;
  - ticked: those wallpapers and their files are deleted completely.
- The old "Move or delete its wallpapers first" block is gone.

## 1.9.104 - 2026-12-12

### SEO (checklist SEO, step 1)
- `tools/build-pages.py` reads the admin export directly: `--from-content` (default `content.js`). The app's own mapping (`adminToCatalog`) is ported as `admin_to_catalog()`, so a static build no longer needs Supabase or the placeholder `data/catalog.json`.
- Safety: a build with no wallpapers stops with exit code 1 before anything is deleted (`--allow-empty` overrides). The deploy workflow therefore fails instead of publishing an empty sitemap.
- Sitemap: above `--sitemap-max` URLs (default 45,000, below the 50,000 protocol limit) `sitemap.xml` becomes a sitemap index with `sitemap-N.xml` parts. Stale parts are removed on the next build. Image entries are unchanged.
- `--patch-index`: the `<noscript>` fallback of the deployed `index.html` lists only the category and collection pages that were actually built, with links. Crawlers and readers without JavaScript can reach every listing page from the home page. The deploy workflow passes this flag.
- Domain: `https://wallzz.ir` is used everywhere (canonical, sitemap, robots, JSON-LD, builder default). No other domain remains in shipped files; a test checks the sitemap.
- Tests: `quality/tests/seo-pages.test.js` (5 checks) runs the real builder against `quality/tests/fixtures/content-sample.js`.
- Search Console and Bing: account steps only; see `docs/SEO-WEBMASTER.md`.
- Version bumped in `index.html` and `sw.js`. No app behaviour change.

## 1.9.103 - 2026-12-12

### Architecture (checklist 8.10, code splitting and dynamic imports)
- New `chunks/me.js` (ES module, about 10 KB, about 4 KB gzipped). It holds the Me settings page, the FAQ, the auto-change sheet and the device name. It loads with `import()` the first time one of those is opened, and the URL carries the release number (`chunks/me.js?v=1.9.103`).
- `app.js` no longer defines those functions. Its callers use `WZME.*`. `render()` (`meGate()`) and `sheet()` show the skeleton while the chunk loads, then draw again. A failed load shows a retry screen (`retry` action). The chunk is precached in `sw.js` and served cache first, so it works offline after the first visit.
- Measured: `app.js` drops from 242.6 KB to 234.2 KB (about 3.4%). The rendered Me page, FAQ and auto sheet are byte-identical to 1.9.102 except for the version number.
- Not split yet: the wallpaper viewer (gesture state, kept in `app.js` on purpose), Wallzz+ celebration and purchase flow, notifications. The admin is a separate page already (`admin.html`).
- `.github/workflows/pages.yml`: `dist/chunks/*.js` are checked as ES modules (copied to `.mjs` for `node --check`), the other files as before.
- Tests: `quality/tests/code-split.test.js` (7 checks). Existing suites unchanged and passing (182 root tests, all quality tests).
- Version bumped in `index.html` (APP_VER, `?v=` tags) and `sw.js` (VER, precache, cache-first rule). No database change, no migration.

## 1.9.102 - 2026-12-12

### Security
- Content-Security-Policy as a real HTTP header (checklist Security, step 9). New Cloudflare Worker `security/cloudflare-worker.mjs` (setup in `security/README-fa.md`): for every HTML page it copies the policy that `tools/csp-build.mjs` already wrote into the page (so the script hashes cannot drift) and sends it as a header with `frame-ancestors 'none'` and `report-uri` / `report-to` added, plus `X-Frame-Options: DENY`. Every answer also gets HSTS (1 year, no includeSubDomains/preload), `nosniff`, Referrer-Policy and Permissions-Policy. `sw.js`, JSON and images get no CSP.
- Violation reports go to `POST /__csp-report` on the same Worker and are stored in `client_errors` (admin panel > Errors): no query strings, no ids, extension noise dropped, one report per violation per minute per isolate.
- Edge Functions now use `rate_counters`. `send-push`: 10 failed secrets/tokens per address in 10 minutes, then 429 before the secret is compared; correct calls are never counted. `api`: 60 writes and 600 reads per address in 10 minutes (counted in the function, because the database only sees the function's own address). Both fail open if the counters are unreachable. Shared code: `api/edge/rate-limit.mjs`.
- Migration `supabase/migrations/012_rl_peek.sql` (run it before deploying the functions): `rl_peek()` and an explicit service-role grant on `rl_hit()`.
- `tools/check-security-headers.py` also checks `frame-ancestors` and a report endpoint when a CSP header exists.
- Tests: `tests/edge-headers.test.mjs`, `tests/rate-limit.test.mjs` (16 cases). The app itself is unchanged; the version only moves so caches refresh.

## 1.9.101 - 2026-12-12

### Performance
- Wallpaper images come in three WebP sizes (360, 720 and 1080 px wide). Grid cards use `srcset` with 360/720 (`sizes` about half the screen), the full-screen viewer uses 720/1080 (`sizes` 92vw), so a phone downloads the size it shows instead of one file for everything. The full image (JPEG, up to 1080 x 1920) is kept for saving, sharing and setting the wallpaper.
- Admin 2.18.0: publishing writes `<id>/thumb-<stamp>-w360.webp`, `-w720.webp` and `-w1080.webp`. The `-w360.webp` address is stored as the thumbnail and is the marker the app looks for; the two bigger names are derived from it. File names carry the publish stamp, so a file never changes under the same address (the upload already sends `max-age=31536000`). A browser that cannot write WebP (Safari) still gets the old 360 px JPEG thumbnail.
- Old wallpapers: the first publish after this update counts every wallpaper that still has a `.jpg` thumbnail as changed and converts it (old files are deleted from storage). Wallpapers with an old thumbnail keep working in the app until then.
- Static export (`content.js` + `media/`) gets the same three sizes (`media/<id>/thumb-w360.webp` ...) and `build-catalog.py` writes `thumbs/<name>-w360|w720|w1080.webp`.
- Service worker: image cache limit 250 -> 400 files (three sizes per wallpaper).

### Fixed
- The full-screen viewer showed the 360 px thumbnail stretched to the screen when the catalog came from the cloud. It now uses the 720/1080 sizes (or the full image when there is no thumbnail).
- Saving and sharing built their picture from the thumbnail (`art(w)`), so a downloaded wallpaper could be a stretched 360 px image. `wallFile()` and `prepShare()` now read the full image, with CORS so the canvas can be exported.

### Not changed
- No SQL to run: the storage bucket already allows `image/webp` and the thumbnail keeps the `thumb` media role.
- AVIF is not produced: browsers cannot write AVIF from a canvas, so it needs a server-side step (see docs/STEP8-performance.md, 8.9).
- 24-hour and dual wallpapers still show their full images in the grid (only the primary image gets sizes).
- Tests: `quality/tests/image-variants.test.js` (13 cases, runs the real helper code from app.js).

## 1.9.100 - 2026-12-12

### Performance
- The Yektanet ad network script no longer starts with the first ad slot. It starts after the first interaction (tap, key, scroll; begun when the browser is idle so the tap is not slowed) or, for a visitor who only looks, 3.5 s after the page's load event. Slots stay collapsed until their creative loads (v1.9.16), so nothing shifts. Only the start is delayed; slot, size and refresh rules are unchanged.
- `again()` no longer starts a second run while the gate is closed; the one pending run scans every slot then on the page.

### Monitoring
- RUM rows now carry the app version and `ads` on/off, and a new metric `ADS` (ms until the ad script finished). Migration `supabase/migrations/011_rum_ads.sql` (run it before publishing this version; older clients keep working), admin function `rum_ads_impact(days)` and query D2 in `supabase/checks/monitoring-queries.sql` compare releases.
- Tests: `quality/tests/ads-defer.test.js` (runs the real gate code), two new cases in `analytics-rum.test.js`.

## 1.9.99 - 2026-12-12

### UX
- Image placeholders: every wallpaper image (grid cards, rails, collection tiles, viewer) shows the same shimmer as the first-paint skeleton until it has loaded, then fades in. The animation stops as soon as the image loads or fails, and follows prefers-reduced-motion.
- The first-paint skeleton (v1.9.95) is unchanged.

## 1.9.98 - 2026-12-11

### Security
- Wallpaper titles in `aria-label` attributes and text, and image URLs built by `art()`, are escaped before they reach the HTML (app.js).
- Regression tests: `tests/xss-guard.test.mjs`.

## 1.9.97 - 2026-12-11

### Security
- Content-Security-Policy on every page, written at build time (`tools/csp-build.mjs`): hashes for inline scripts, no `unsafe-inline` or `unsafe-eval` in script-src. The build fails on inline `on*=` handlers.
- Ad code is no longer run as inline script; only the Yektanet script address is loaded.
- `content.js` is read with JSON.parse instead of `new Function` (app and service worker).
- Admin: inline `onclick` replaced by a delegated listener.

### Performance
- JavaScript is minified in the Pages build (`tools/minify-dist.mjs`); names are not changed.

## 1.9.95 - 2026-12-11

### UX
- Skeleton loading on first paint: the empty view now shows the same skeleton as the retry state until the first render (aria-busy is cleared by render).

## 1.9.94 - 2026-12-11

### Other
- Baseline for the release process. Earlier history is in README.txt.
