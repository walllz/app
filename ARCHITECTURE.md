# Wallzz architecture: atomic data, pages, and app

## 1. What the code does today (verified in the package)

- **One document.** `index.html` (about 396 KB) holds the whole app. Its inline script is about 215 KB and is parsed on every visit, including on weak phones.
- **Hash-only routing.** Screens are chosen in JavaScript from `location.hash` (`#w-<id>`, `#col-<n>-<title>`, `#popular`, `#me`). A search engine sees one URL, one title and one description. Every wallpaper, category and author is invisible to crawlers.
- **Sitemap and canonical.** `sitemap.xml` lists only `/`. The canonical tag is `/` on every view.
- **No content links.** Apart from the Terms and Privacy pages, there are no `<a href>` links to content, so crawlers have nothing to follow.
- **Monolithic data read.** `catalog_json()` returns the entire catalog (every wallpaper, collection, notification, ad and plan) in one RPC. Every cold start downloads all of it, and the cost grows with the library.
- **Heavy grid images.** The grid uses `m.thumb || m.main`. When a thumbnail is missing, the full-resolution image is loaded into the grid. Since v1.9.101 the admin creates three WebP sizes (360/720/1080) and the app uses `srcset`; wallpapers published before that keep their single `.jpg` thumbnail until the next publish converts them.
- **Render-blocking third parties.** Ad scripts from another origin load on the same page. (Vazirmatn is now self-hosted from `fonts/`, v1.9.73.)

## 2. Target: one source of truth, several views

```
        Supabase (Postgres + Storage)  ← single source; RLS; writes only from admin
          │  tables · wallpaper_page() · wallpaper_by_slug() · sitemap_entries() · catalog_json()
          │
          ├─► Build (tools/build-pages.py, stdlib only)  → static HTML, no JS
          │      /w/<id>/  /c/<slug>/[page/n/]  /a/<slug>/  /collection/<slug>/
          │      sitemap.xml (with image entries)  search/index.json
          │
          └─► App (index.html, PWA)  → reads paged RPCs, caches, works offline
                 unchanged routes today; each static page links into it with /#w-<id>
```

### Atomicity rules

| Layer | Rule |
|---|---|
| Database | One entity per read function. Wallpaper, page of wallpapers, and sitemap each have a fixed JSON shape. Writes stay in the admin under RLS. |
| Media | One file per role (`main`, `thumb`, …) at a fixed URL. Replacing an image is a new object plus a row update, never an in-place overwrite, so caches are never stale. |
| Build | Each page depends on one wallpaper, one category or one author. Generated folders are wiped and rebuilt as a whole. The output is a complete folder, so a deploy is all-or-nothing. |
| UI | Each page is a self-contained HTML file. The app is a separate shell. Neither depends on the other at load time. |
| Loading | Each request fetches one screen's data. Nothing downloads the whole library to show one page. |

## 3. What is delivered in this package

1. **`tools/build-pages.py`** generates the static pages. It has no dependencies. Run it locally with `python3 tools/build-pages.py`, or against the live database with `--from-supabase --out dist`.
   - One page per wallpaper with a breadcrumb, `ImageObject` JSON-LD, related wallpapers, a link into the app (`/#w-<id>`), and a plain download link.
   - Category, author and collection pages, paginated at 48 items per page. Each page has an `ItemList` JSON-LD block.
   - Empty categories and authors are not published, so there are no thin pages.
   - Relative media paths are made absolute, so images load correctly from nested pages.
   - Output has no JavaScript and about 6 KB per page before images.
   - `sitemap.xml` includes image entries. `search/index.json` is a compact list of `[id, title, category, author]` for on-demand search.
   - Tested on a synthetic catalog: 139 pages generated, all tags balanced, pagination verified (130 items → 3 pages), relative images resolved, empty items skipped.
2. **`supabase/migrations/002_seo_and_paging.sql`** adds:
   - `wallpaper_by_slug(p_slug)`: one wallpaper for a detail view or deep link.
   - `wallpaper_page(p_category, p_limit, p_offset)`: one page of results, most liked first, capped at 100 per call.
   - `sitemap_entries()`: the source for the sitemap.
   - An index for the published-wallpaper ordering.
3. **`.github/workflows/pages.yml`**: hourly build from Supabase and deploy to GitHub Pages.
4. **This document.**

**Not verified:** the SQL has not been run against a live Supabase project, and the build has not been run on real media. The zip's `data/catalog.json` has no wallpapers yet, so the first real build needs the Supabase content or an exported `content.js`.

## 4. Crawling and indexing

- `robots.txt` already allows everything except admin files. Keep it that way. The static pages are public and should be indexed.
- Each page has a self-referencing canonical URL, a unique title and description, Open Graph and Twitter tags, and `max-image-preview:large`.
- Image sitemap entries give image search a direct path to each wallpaper's full image.
- Sitemaps are limited to 50,000 URLs. The builder warns when the limit is exceeded, and a sitemap index should then be added.
- Next step: add `<link rel="prev|next">` to paginated pages and render the category list into `index.html` as a `<noscript>` block so crawlers can reach categories without running JavaScript.

## 5. Search

- Search should not need a server round-trip. `search/index.json` is only downloaded when the user opens search. It is roughly 60 bytes per wallpaper, so 5,000 wallpapers come to about 300 KB uncompressed and much less with gzip.
- Persian text needs normalization before matching: Arabic `ي`/`ك` to Persian `ی`/`ک`, remove ZWNJ (U+200C), and fold digits (`۰`–`۹` and `٠`–`٩`) to ASCII. Apply the same normalization to the query and the index.
- For large libraries, switch to Postgres full-text search with a Persian configuration and a `search_wallpapers()` RPC. Keep the JSON index as the offline fallback.

## 6. Loading and performance targets (budgets, not measurements yet)

Targets for a mid-range Android phone on a 4G connection:

| Page | HTML | JavaScript | Images above the fold | LCP target |
|---|---|---|---|---|
| Wallpaper detail | < 15 KB | 0 | 1 full image, `fetchpriority=high` | < 2.5 s |
| Category / author / collection | < 40 KB | 0 | up to 48 thumbnails, lazy | < 2.5 s |
| App shell (`/`) | shell only | split into cached `app.js`, `defer` | thumbnails, lazy | < 3 s |

Rules for weak devices, applied to the generated pages:
- Grid thumbnails only. Full images appear only on the detail page.
- `width`/`height` and `aspect-ratio` on all images, so the layout does not shift (CLS = 0).
- `loading="lazy"` and `decoding="async"` on every image except the one above the fold.
- No autoplay video, no `backdrop-filter`, no web fonts. The page uses the system font stack.
- Each listing is capped at 48 cards per page.

## 7. Phases

**Phase 1 (done):** static pages, sitemap, paged SQL reads, and the deploy workflow. The app is unchanged.

**Phase 2 (app):**
1. ~~Move the inline script into `app.js` with `defer`, and cache it through the service worker.~~ Done in v1.9.73 (`app.js?v=<version>`, precached by `sw.js`).
2. Replace `catalog_json()` in the app with `wallpaper_page()` for the lists and `wallpaper_by_slug()` for detail. Keep `catalog_json()` as the offline fallback.
3. ~~Self-host Vazirmatn as a subset with `font-display: swap`.~~ Done in v1.9.73 (`fonts/`, Arabic and Latin subsets for weights 400/600/700, `unicode-range`, preloaded Arabic 400).
4. Load ad scripts after the first interaction.

**Phase 3 (media):**
1. ~~The admin generates three sizes per upload.~~ Done in v1.9.101: WebP at 360, 720 and 1080 px wide next to the full image (kept for download and for setting the wallpaper).
2. ~~Set `media` roles accordingly.~~ Done without a schema change: the `thumb` address ends in `-w360.webp` and the app derives `-w720` and `-w1080` from it.
3. If the Supabase plan supports image transformations, use them instead of pre-generated sizes. Check the plan before relying on this.

**Phase 4 (deploy), implemented:** `.github/workflows/pages.yml` runs hourly and on manual dispatch. It assembles the full site into `dist/` (app files only, without `tools/`, `supabase/` or this document), generates the SEO pages from Supabase with `--from-supabase`, checks that the key files and the sitemap exist, and deploys with GitHub Pages. If the build fails, the deploy does not run and the previous site stays live.

Addresses: the primary address is `https://wallzz.ir` (the builder runs with `--base https://wallzz.ir --cname wallzz.ir`, which also writes the `CNAME` file for GitHub Pages). For the `walllz.github.io/app` address, use `--base https://walllz.github.io/app`; the builder then prefixes every internal link and the sitemap with `/app`. Use only one of the two as the canonical address, otherwise search engines see duplicate sites.

Setup needed once: in the repository settings, set Pages source to "GitHub Actions" and the custom domain to `wallzz.ir`, then enable HTTPS. Supabase must allow public reads of the catalog RPCs, which the current schema already does. In Supabase → Authentication → URL Configuration, set Site URL to `https://wallzz.ir` and add `https://wallzz.ir/**` to Redirect URLs, or Google sign-in will fail on the new domain. Keep the old address there too while the transition runs.

## 8. Risks and open questions

- **GitHub Pages is static.** Pages can only be pre-rendered, so content freshness depends on how often the build runs. The hourly schedule above sets the maximum delay.
- **Two sources of truth during the transition.** `data/catalog.json`, `content.js` and Supabase can disagree. The builder should read Supabase once it is the live source.
- **Egress.** Every image on a static page is served by Storage, so traffic from crawlers and search counts against the Supabase plan. Pre-generated thumbnails (Phase 3) matter for this as well as for speed.
- **Canonical duplication.** `/w/<id>/` and `/#w-<id>` show the same wallpaper. Canonical tags point to the static page, so search engines index one version.
- **Persian slugs.** Collection slugs come from the cloud (`slug`) or fall back to `col-<n>`, which is stable but not descriptive. Wallpaper IDs are ASCII. Keep slugs ASCII to avoid percent-encoded URLs.
- **Video wallpapers.** Static pages show the poster image only. The video is not indexed.
