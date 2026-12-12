## 1.9.143 - 2026-12-12

### Splash & navigation polish
- Added the **Wallzz** app name immediately below the splash logo.
- Moved the app version below the real loading progress bar; the label follows the selected Persian / English app language.
- On mobile, the selected bottom-navigation item's label now appears beside its icon. Unselected items remain icon-only, and desktop side navigation keeps its existing labels.
- No database or API changes.

## 1.9.141 - 2026-12-12

### Personalized recommendations
- Added a dedicated **For You / برای تو** tab with a lazy-loaded recommendation engine.
- Recommendations use signals already available on the device/account: selected categories, custom interest phrases, favorites, downloads and recent views. No new tracking endpoint, table, or external AI service is introduced.
- Ranking combines category affinity, creator and wallpaper-type affinity, shared tags/categories, existing popularity and freshness, then balances categories to avoid a repetitive first screen.
- Already-favorited and downloaded wallpapers are excluded from recommendations; recently viewed wallpapers may still appear with a novelty penalty.
- New users receive a popular-content cold start and a shortcut to choose interests. Persian and English reason labels are supported.
- Added unit and integration coverage for personalization, cold start, diversity, privacy assumptions, lazy loading and malformed input.

### Scope and limitations
- Similarity is metadata-based (categories, tags, creator and wallpaper type); there is no image-embedding or visual-color similarity model in this release.
- The current recommendation view uses the catalog available to the app and completes the paged catalog when required, so the first entry can involve additional catalog requests on large libraries.
- Recommendations are deterministic and local; there is no cross-user collaborative filtering or model training.

## 1.9.140 - 2026-12-12

### Advanced search
- Added Persian / Arabic normalization for Yeh, Kaf, Alef variants, diacritics, ZWNJ and Persian / Arabic digits.
- Search now covers every wallpaper tag, title, creator and category, with relevance scoring and newest / popular sorting.
- Added category and creator filters while preserving the existing wallpaper-type tabs; category labels follow the selected language when translations exist.
- Added a Supabase `wallpaper_search()` RPC with bounded 48-result pages, per-type counts, and a GIN-backed title/tag search vector. Search results no longer force the app to download the entire catalog when the new migration is installed.
- Kept a lazy-loaded local search engine for static deployments, offline catalogs and older Supabase projects without migration 016.
- Added `supabase/migrations/016_advanced_search.sql`; apply it to Supabase to enable server-side paged search.

### Search limitations
- Dominant-color filtering is not exposed yet: current wallpaper records do not store a reliable dominant-color field. Inferring it from category artwork would be inaccurate; color metadata needs to be added to the media-ingestion/admin workflow first.

# Changelog

## 1.9.142 - 2026-12-12

### Analytics & product health
- Admin > Analytics: privacy-preserving product dashboard for aggregate opens, wallpaper views, downloads, search, likes, shares, installs and For You feed interactions. Counts are events, not unique visitors.
- Added daily event trends, route/device breakdowns, whole-site Core Web Vitals percentiles, route/device RUM details, ad-on/off comparisons by app version, and grouped client-error totals.
- Added migration `017_product_analytics.sql`: allow-listed `recommend_view` / `recommend_open` events and `for_you` route; admin-only `analytics_timeseries()` and `rum_overview()` RPCs.
- App and RUM telemetry now recognize SPA routes including Search and For You, so analytics are not all attributed to Home after hash navigation.
- No account ID, session ID, wallpaper ID, search term, IP address or referrer is added to analytics. Retention and unique users are deliberately not inferred from aggregate-only data.

### Tests
- Added analytics contract and privacy regression checks.

## 1.9.139 - 2026-12-12

- Extracted rarely used features into versioned ES modules: sharing UI/image preparation, profile-avatar processing, install guidance/diagnostics, wallpaper hand-off, and the Wallzz+ celebration.
- Added cached best-effort Service Worker installation for optional feature chunks. These files are not part of the critical shell, so their absence cannot prevent the app shell from installing.
- Added lazy-module regression checks and updated the release version references.
- Preserved existing UI strings, action names, platform branches, and fallback behaviour; no database migration is required.

## 1.9.138 - 2026-12-12

### Admin security hardening
- Escaped wallpaper, notification, category, author and collection identifiers when rendering them into HTML attributes.
- Added an HTTPS / same-origin blob URL allow-list for admin media previews and uploads; unsafe schemes are ignored.
- Kept custom ad snippets inside the existing sandboxed preview iframe; external preview scripts now require HTTPS and the frame sends no referrer.
- Preserved the admin page's CSP build placeholder so the deployment pipeline can continue generating its per-page hashed policy; the generated policy already includes `base-uri`, `object-src` and `form-action` restrictions.
- Separated admin Supabase sessions from public-app sessions: admin credentials are stored in tab-scoped `sessionStorage`, while the PWA keeps its existing persistent session behavior. If browser storage is blocked, the client now degrades safely to an in-memory no-storage mode rather than crashing. Admins must sign in again after this update; closing the tab ends the admin session.
- Admin cloud Pull and Publish now require a successful `is_admin()` check before starting. This also prevents a signed-in non-admin session from pulling RLS-filtered empty data over local content; database RLS remains the actual authorization boundary.
- The Cloudflare Worker now sends `Cache-Control: no-store`, `Pragma: no-cache` and `X-Robots-Tag: noindex` for `/admin` and `/admin.html`; the page also declares `Referrer-Policy: no-referrer` as a browser-side fallback.

### Notes
- This is targeted hardening, not a claim that the admin panel has undergone a full external penetration test. The ad-code preview intentionally executes user-provided snippets in a sandboxed opaque-origin iframe.

## 1.9.137 - 2026-12-12

### Performance: metadata-first, paged wallpaper catalog
- Added `catalog_meta_json()` so the app can load category, author, collection, notification and settings metadata without transferring every wallpaper record.
- Expanded `wallpaper_page()` to return the same wallpaper fields as the full catalog, including tags, categories, all like windows and media variants.
- Cloud startup now loads metadata plus the first 48 wallpapers; the Home feed requests subsequent pages when the user reaches the end of the currently loaded items.
- Search, type-filtered feeds, popular lists, and detail routes that require a complete local index fetch the remaining pages on demand.
- Kept compatibility with existing Supabase projects: when migration 015 is not installed, the app falls back to the existing `catalog_json()` RPC.
- Retained local offline caching of the last successfully loaded catalog pages. Static catalog and content.js deployments are unchanged.
- Added retry handling for failed page requests and updated What's New / service-worker asset versions.

### Database deployment
- Apply `supabase/migrations/015_paged_catalog.sql` to Supabase before expecting the optimized path. Existing installations remain functional before that migration, but continue using the legacy full-catalog RPC.

## 1.9.136 - 2026-12-12

### Stability and release checks
- Renumbered `012_rl_peek.sql` to `014_rl_peek.sql`: `012_perf_dashboard.sql` already uses migration version 012, and duplicate versions can prevent Supabase CLI from resolving the migration chain. The SQL remains idempotent; current setup guidance and tests now reference 014.
- Added a test that rejects duplicate migration version prefixes.
- Added the What's New release notes through 1.9.136 and wired the full quality-test suite into CI, including the current-release What's New check.
- Bumped the app and service-worker version to 1.9.136 so clients fetch the corrected release assets.

### Known operational check
- Before applying migrations to a real Supabase project, inspect `supabase migration list` and reconcile its recorded history. This source archive cannot establish which of the former version-012 SQL files, if either, has already been applied remotely.

## 1.9.135 - 2026-12-12

### App: navigation and headers
- The header glass now fades in progressively while scrolling, with a soft lower mask so the header content remains clear.
- On mobile, only the selected bottom-navigation item displays its text label; the other items retain their accessible labels.
- The like button disables text selection and the iOS callout while it is being held.

## 1.9.134 - 2026-12-12

### App: image and navigation styling
- Renamed the no-transition image class to `nti` and the navigation-pill class to `npt`, avoiding a collision with the `nt` day/night layer styling.

## 1.9.133 - 2026-12-12

### App: offline notice
- The offline banner now slides away after four seconds and appears again on the next loss of connection. Users can still dismiss it manually.

## 1.9.132 - 2026-12-12

### App: add a favourite to a collection
- Holding the like button in the wallpaper viewer opens the same collection picker as the add-to-collection action. Movement or an early release cancels the hold, and the ending tap is swallowed to avoid toggling the like twice.

## 1.9.130 - 2026-12-12

### App: scrolling headers
- The header glass effect follows scroll position and is recalculated when pages change, preventing a header from keeping the previous page's scroll state.

## 1.9.129 - 2026-12-12

### Performance dashboard data
- RUM now records operating-system category and device-performance tier.
- Added image and page trend metrics: image load/decode time, measurable cache-hit rate, images loaded before scrolling, and visible card count. Trend metrics are stored without a web-vitals rating.
- The RUM batch limit increased from 10 to 20 rows.

## 1.9.128 - 2026-12-12

### Release fix
- The `?v=` tags in index.html (app.js, errlog.js, analytics.js, rum.js) still pointed to 1.9.118 in earlier builds, so the page loaded a version tag the service worker did not precache. They now match VER and APP_VER.

## 1.9.127 - 2026-12-12

### Service worker: byte-based image cache
- Images are limited by bytes, not by file count. Each stored image has a row (bytes, class, last use) in an index in walls-known.
- Classes: thumbnails (-w360) are kept longest; -w720 previews next; -w1080 previews are dropped first. Inside a class the least recently used goes first (LRU).
- Budget: 20% of the origin quota, between 40 and 300 MB; cut to 30% of free space when free space is under 300 MB (navigator.storage.estimate()).
- Full-size single files (download / wallpaper source) above 4 MB are no longer stored; they are fetched from the network.
- Entries not used for 45 days are removed on activate.

## 1.9.126 - 2026-12-12

### App: adaptive prefetch in the viewer
- The device is put in one of three tiers once, from `navigator.deviceMemory`, `hardwareConcurrency`, `connection.saveData` and `connection.effectiveType` (`PF` in app.js).
- strong: as before (two neighbours each way, all day/night/lock/home variants, decoded ahead).
- medium: only the next wallpaper, main file only.
- weak, Save-Data or 2G/3G: nothing ahead; the current image loads on demand, and at most 4 prefetched images are kept (decode is skipped).

## 1.9.125 - 2026-12-12

### App: navigation bar
- The floating navigation bar is a little wider: 20 px from each screen side instead of 28 px, and at most 410 px wide instead of 380 px.

## 1.9.124 - 2026-12-12

### App: favourites
- The pencil (edit collection) button is no longer shown on the "All" tab; it appears only when a collection is selected.

## 1.9.123 - 2026-12-12

### App: subscription status card
- Every state of the card (active, ending soon, expired, lifetime) now has the same fixed height as the expired card (212 px). Content is laid out in a column inside it: header on top, the plan row + progress bar + days-left line centred, and on the expired card the text then the renew button at the bottom (text is limited to 3 lines).

## 1.9.122 - 2026-12-12

### App: subscription card
- "Subscription start" and "Next renewal" (or "Subscription end") moved off the card face into the sheet the card's button opens (account management). The card keeps the plan row, the progress bar and the days-left line.
- The sheet's one-line summary no longer repeats the end date, since the rows now show it.

## 1.9.121 - 2026-12-12

### App: headers
- Page headers (`.ph`, `.cph`, `.srb`) have no background, blur or edge line while the page is at the top.
- Once the page is scrolled (more than 6 px) the glass fades in under them (0.25 s). `html.hs` is set by a small passive scroll listener at the end of app.js.

## 1.9.120 - 2026-12-12

### App: blur-up only for a real first download
- An image is blurred while it arrives (blur-up) only when it really has to be downloaded.
- Every image address that has loaded once is remembered (`SEEN`, kept in localStorage across launches, newest 2000). Such an image, one already in memory, one that arrives within ~90 ms (cache) and viewer preloads (`warm`) are shown at once and sharp (class `nt` = no transition), never blurred again.
- Broken images are shown at once too.

## 1.9.119 - 2026-12-12

### App: splash
- All splash texts removed (app name, version, status line); only the logo and the progress bar remain.
- The progress bar fill now uses the Walls+ soft gradient (`--wpg`) with the same slow shimmer (`pgr`) as the Walls+ rings and pills.
- `SP.set` in app.js is unchanged; it simply skips the status label when the element is absent.

## 1.9.118 - 2026-12-12

### App: image loading policy
- One place decides how every card image loads (`IMGP` in app.js):
  1. Main image (the first image drawn on a page): `loading="eager"` + `fetchpriority="high"`.
  2. Other images of the first screen: `loading="lazy"` + `decoding="async"`. The first screen is 2 columns x 4 rows on a phone, 4 x 4 on tablets and 5 x 4 on wide screens.
  3. Images below the first screen (card grids): no request yet. They carry `data-src` / `data-srcset` (`data-poster` for video cards).
  4. Next scroll: an observer fills them in when they come within one screen. Visible ones load at once; the others load at most 6 at a time, nearest first (limited preload).
  5. Everything further away is not requested at all.
- Horizontal strips and small thumbnails (category cards, collection rows, recent activity, favourites) are `loading="lazy"` + `decoding="async"` and keep their `src`; the browser's lazy loading handles them. Several of them had no `loading` attribute and were fetched at once.
- The viewer is unchanged (it keeps `warm()`, which preloads at most the 4 nearest neighbours).
- Placeholders, the blur-in and the splash progress ignore an image that has no `src` yet, so a deferred image keeps its shimmer until it really loads.
- New test `quality/tests/image-policy.test.js`; `image-variants.test.js` follows the new template.

## 1.9.117 - 2026-12-12

### App: "what's new" after an update
- `APP_VER` in index.html was stuck at 1.9.113, so the sheet never matched a release. It now follows `VER`.
- The sheet opens after the splash is gone and lists every release since the last one the user saw.
- Release notes for 1.9.114 to 1.9.117 added; test `quality/tests/whatsnew.test.js`.
- README.txt rewritten for the current setup; the old text is in `docs/README-history-v1.txt`.

## 1.9.116 - 2026-12-12

### App: notifications
- The page has two tabs, All and Unread, with counts. The type chips were removed.
- Mark-all-read is an icon button without text.

## 1.9.115 - 2026-12-12

### App: splash and image fade-in
- The splash shows a progress bar and a status line fed by the real steps: update check, catalog, images of the first screen. Minimum 1.6 s, at most 6.5 s.
- Images start blurred and sharpen when decoded (the old fade ran while the image was still hidden). Cached images appear at once.

## 1.9.114 - 2026-12-12

### App: share links
- Wallpaper links are `https://wallzz.ir/w/<id>/`; collection links are `/collection/<slug>/` (a collection without a slug keeps the old hash link).
- Admin "Copy link" copies the same address.

## 1.9.113 - 2026-12-12

### Admin 2.23.0 - image quality check (admin only)
- Each wallpaper's editor shows a quality box: the source file's resolution, tier (4K / QHD / FHD / HD / Low), size, a score from 0 to 100, and the overall (lowest) score.
- Score: resolution 70 (4K) / 60 (QHD) / 52 (FHD) / 35 (HD) / up to 15 below HD; file weight 20 (penalises very strong compression, below 0.05 MB per megapixel, and very large files, above 15 MB per megapixel); phone shape 10 (portrait near 9:19.5 scores most; landscape gets 0 with a note). Videos are scored on resolution and shape.
- The source size is recorded when a file is added (bulk, review form, single file, or replaced in the editor). Wallpapers added before this version are scored from the stored copy and marked "Not recorded".
- The admin stores the app copy at most 1080×1920 (`fit()`), so a 4K source is shown in the app at FHD. The box shows both the source and the app copy.
- A title containing "4K" is flagged when the source is not 4K.
- The score is shown in the editor only. It is not published to the app or the cloud.

### Content
- No content changes: `content.js`, `admin-backup.json` and `data/` are unchanged.

## 1.9.112 - 2026-12-12

### Admin 2.22.0 - names of added images
- Bulk upload: "Short automatic names" is ticked by default (the checkbox was off, so the short name was only the fallback). Untick it to use the file names as display names.
- Review form (several dropped files): the display name is empty by default and gets the short automatic name unless you type one.
- The original file name is stored for every wallpaper added from bulk upload, the review form or a single dropped file. Bulk uploads of a lock + home or day + night pair store both names.
- The editor shows "Original file name" (editable). "Use as display name" copies it into the display name, without the extension.
- The original name is kept in the admin only; it is not published to the app or the cloud.

### Content
- No content changes: `content.js`, `admin-backup.json` and `data/` are unchanged.

## 1.9.111 - 2026-12-12

### App: ads inside card grids
- A full-width ad inside a card grid (home, categories, popular, search, creator and downloads lists) no longer splits a row. It is placed after a complete row of cards, and the cards continue below it.
- `planAds()` decides the position; `arrangeGrids()` applies it after each render and on resize (a MutationObserver and a resize listener). A banner near the end of a list moves back to the last full row.
- Inside a grid the banner has no extra vertical margin; the grid's row gap spaces it.
- Tests: `tests/grid-ads.test.mjs` (added to `npm test`).

### Content
- No content changes: `content.js`, `admin-backup.json` and `data/` are unchanged.

## 1.9.110 - 2026-12-12

### App: image loading
- Images that are already in memory or in the browser / service-worker cache appear at once, without a blank frame or fade.
- Images that arrive from the network fade in smoothly when they load (0.45 s). Broken images are shown as well, so nothing stays hidden.
- Reduced-motion settings disable the fade. Implemented with an `.ld` class set by a load listener and a MutationObserver in `app.js`, and CSS in `index.html`.

### Content
- No content changes: `content.js`, `admin-backup.json` and `data/` are unchanged.

## 1.9.109 - 2026-12-12

### App
- Plain (image) wallpapers no longer show the live phone-screen mock-up (the 8-square icon grid and bottom bar) on their cards or in the viewer. Only dual, 24-hour, video and battery wallpapers keep their live previews.

### Admin 2.21.0
- Type can be chosen when adding and when editing: the single-wallpaper form already had it; now the multi-file review form (drop several files on the list) has a Type per file (an image can be Image, 24-hour, Dual or Battery; a video stays Video), and the Bulk upload dialog has a Type selector (Auto-detect keeps the name-based pairing).
- A 24-hour or dual wallpaper added from a single file gets its first image; the second one is added in the editor, and the wallpaper shows the usual missing-file mark until then.

### Content
- No content changes: `content.js`, `admin-backup.json` and `data/` are unchanged.

## 1.9.108 - 2026-12-12

### App: what's new
- After an update, the first start of the new version shows a "What's new" sheet with the changes listed in `WHATS` in `app.js`. It appears once per version. A first install only records the version and shows nothing.
- The sheet waits while a tour, a sheet or a detail page is open, so it is shown on the next quiet moment.
- English strings for the sheet are in the `RAW` dictionary of `index.html`.
- To announce a future release, add an entry for its version to `WHATS` (one line per change, user-facing wording).

### Content
- No content changes: `content.js`, `admin-backup.json` and `data/` are unchanged.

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
- Migration originally introduced as `supabase/migrations/012_rl_peek.sql` (now `014_rl_peek.sql`; renumbered later because version 012 was already used): `rl_peek()` and an explicit service-role grant on `rl_hit()`.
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
