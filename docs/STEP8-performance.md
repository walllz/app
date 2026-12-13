# Step 8 — Speed and performance

Version: arch-step8 v0.8.2 (steps 8.1 to 8.3 and 8.6 of 8.10 done)

This package holds the architecture, API, CI and tooling. It does **not** hold the app's pages, images, fonts or `sw.js`, so most items below cannot be confirmed from here. "Unknown" means: I could not see the file that decides it. Each step ends with a request for the app zip where that is needed.

## Status

| # | Item | Status | Basis |
|---|---|---|---|
| 1 | Core Web Vitals targets (LCP ≤ 2.5 s, INP ≤ 200 ms, CLS ≤ 0.1) | **Done in 8.1** | `config/perf-budget.mjs`, `tools/check-vitals.mjs`, 9 tests |
| 2 | AVIF / WebP images | **Done: WebP in 8.9 (v1.9.101), AVIF + original download in v1.9.164** | admin writes WebP and, through a vendored WebAssembly encoder (`vendor/avif/`), AVIF; the app asks for AVIF only when the browser decodes it and the wallpaper has the `-av-` marker; download saves the original file |
| 3 | Responsive images (`srcset`) | **Done in 8.9 (v1.9.101)** for grid and viewer images | `imgAttrs()` in `app.js`; other images (category covers, rails) still use the 360 px thumbnail |
| 4 | Lazy loading of images | Detector ready (8.2); result unknown | also flags a lazy first image (hurts LCP) |
| 5 | CDN for images and static files | Partly | site is on GitHub Pages; API answers carry `s-maxage` (step 3); `check-delivery` reports CDN headers per URL, but headers alone cannot prove a CDN |
| 6 | Minified CSS and JS | JS: **Done in 8.6** (whitespace and comments removed in `dist/`). CSS: **done in app v1.9.148** (`styles.css` has been a separate file since 1.9.147; `dist/` copy is minified, about 11% smaller) | `tools/minify-dist.mjs`, step in `pages.yml`; identifiers are not renamed |
| 7 | Remove unused code | Not done | 8.2 only flags files over a size limit; real coverage is step 8.8 |
| 8 | Code splitting, dynamic imports | **Started in 1.9.103**: Me page, FAQ and auto-change sheet load from `chunks/me.js` with `import()` (about 3.4% less JS on first load). Viewer, Wallzz+ and notifications still in `app.js` | `src/` is still not the running app; the split is done inside the classic `app.js` with one chunk |
| 9 | Preload of critical resources | Detector ready (8.2); result unknown | fix is step 8.5 |
| 10 | Font optimization | Detector ready (8.2); result unknown | checks `font-display`; fix is step 8.5 |
| 11 | Cache-Control and immutable assets | API: done. Static files: **not done**; checker ready (8.3) | GitHub Pages sets its own short cache and cannot send `immutable`; needs hashed file names or a CDN in front (step 8.7) |
| 12 | Fewer third-party scripts | Detector ready (8.2); result unknown | lists every foreign host; the ad network is one known third party |
| 13 | HTTP/2 or HTTP/3 | Checker ready (8.3); your site not yet measured | HTTP/2 is read from the TLS handshake; HTTP/3 is only reported when the server advertises it |
| 14 | Lighthouse and PageSpeed Insights | Partly | Lighthouse CI was delivered earlier in the app repo (not in this package, so its thresholds are unverified); PageSpeed is not automated |

## Order of the remaining steps (simplest first)

| Step | Content | Needs the app zip |
|---|---|---|
| 8.1 | Targets and the vitals checker (**this delivery**) | no |
| 8.2 | **Done** (this delivery). Static audit of the built site: images (format, `width`/`height`, `loading`, `srcset`), render-blocking scripts, `preload`, `font-display`, third-party hosts, file sizes | yes (or `dist/`) |
| 8.3 | **Done** (this delivery). Delivery checker: protocol, `Cache-Control`, compression, for any URL | no |
| 8.4 | Third-party scripts: reduce and defer | yes |
| 8.5 | Font optimization and preload of critical resources | yes |
| 8.6 | **Done** (this delivery). JS minified in the Pages build; CSS still inline | yes |
| 8.7 | Cache: hashed file names and the CDN rules for `immutable` | yes |
| 8.8 | Unused code removal | yes |
| 8.9 | **Done in app v1.9.101** (WebP pipeline and `srcset`); **AVIF added in v1.9.164** (see CHANGELOG) | yes |
| 8.10 | Code splitting and dynamic imports | **Phase 1 done in 1.9.103** (`chunks/me.js`). Next chunks, largest gain first: viewer (only if its gesture state moves with it), Wallzz+ celebration (about 6 KB raw), notifications. Needs a browser run on a phone before each one |

## 8.1 How to use

Real users (the RUM table, exported as JSON lines):
```
{"metric":"LCP","value":1800,"route":"home"}
node tools/check-vitals.mjs --samples vitals.jsonl [--by-route] [--warn-only]
```
Lighthouse (three runs or more, `--output=json`):
```
node tools/check-vitals.mjs --lighthouse run1.json run2.json run3.json
```
Judged at the 75th percentile for field data and the median for lab runs. Exit code 1 if a metric is above its "good" limit, 2 on bad input.

## 8.1 Limits

1. The sample format is mine. I have not seen what `rum.js` writes or what `rum_track` stores; the export has to be mapped to `metric`/`value`/`route`.
2. Lab runs have no INP. Total Blocking Time is shown instead and is marked `TBT~INP`; it is a stand-in, not the same measure.
3. Nothing here runs in CI yet. Add `npm run perf:vitals -- --lighthouse ...` to a workflow once the Lighthouse step produces JSON files.

## 8.2 How to use

```
npm run perf:audit -- --dir dist                      # report
npm run perf:audit -- --dir dist --own wallzz.ir,walllz.github.io --max-warnings 20   # fail above 20 warnings
npm run perf:audit -- --dir dist --json               # every finding
```
`dist` is the folder `pages.yml` uploads (or the app folder itself). Output is grouped by the checklist item; `warn` is something to fix, `info` is something to look at.

| Rule | Item | Severity |
|---|---|---|
| `img-size` | `<img>` without `width` and `height` (layout shift) | warn |
| `img-lazy`, `lcp-lazy` | no `loading="lazy"`; or the first image is lazy (delays LCP) | warn |
| `img-srcset`, `img-format`, `image-legacy` | no `srcset`; not webp/avif; png/jpg with no modern sibling file | info |
| `image-size` | image file over 100 KB | warn |
| `script-blocking` | script in `<head>` without `defer`, `async` or `type=module` | warn |
| `third-party`, `no-preconnect` | foreign hosts; no `preconnect` for them | info |
| `no-preload` | no `<link rel="preload">` | info |
| `font-display` | `@font-face` or Google Fonts link without `font-display` / `display=swap` | warn |
| `file-size` | JS over 150 KB or CSS over 60 KB (raw) | warn |
| `not-minified` | file of 2 KB or more with many short lines | warn |

## 8.2 Limits

1. Static only: no browser runs. Anything a script adds after load (ad slots, images created later) is not seen; `<img>` strings inside `.js` files are read as templates.
2. Heuristics, with some false alarms: `not-minified` is a line-length guess, `third-party` also lists hosts that only appear in text links, and the first `<img>` of a page is assumed to be the main image.
3. Not run on the real app. The only run so far is on fixtures built in the tests and on this package folder (no crash). Send the app zip or a `dist/` and the next message will contain the real list.
4. Limits are in `config/perf-budget.mjs` and are my defaults, not measured against your app.

## 8.3 How to use

```
npm run perf:delivery -- https://wallzz.ir/ https://wallzz.ir/app.js https://wallzz.ir/style.css https://wallzz.ir/img/x.webp
npm run perf:delivery -- --file urls.txt --json
```
Give it one page, one script, one stylesheet, one image and one API URL: each kind has its own cache rule. Exit code 1 on a warning (0 with `--warn-only`), 2 when a URL cannot be read.

| Rule | Meaning | Severity |
|---|---|---|
| `http-version` | the handshake settled on HTTP/1.1, not h2 | warn |
| `compression` | text over 1 KB sent without gzip/br/zstd | warn |
| `vary` | compressed answer without `Vary: Accept-Encoding` | warn |
| `cache-missing` | no `Cache-Control` (not for API URLs) | warn |
| `html-cache-long` | page cached over 600 s without `must-revalidate`/`no-cache` | warn |
| `asset-immutable` | hashed file name but not `max-age=31536000, immutable` | warn |
| `redirect-chain`, `status` | more than one redirect; answer 4xx/5xx | warn |
| `asset-short-cache`, `no-validator`, `http3`, `cdn`, `no-cdn-signal` | notes | info |

## 8.3 Results

- 11 tests, three of them against real local servers over TLS (self-signed): an HTTP/2 server with gzip, an HTTP/1.1-only server, and a redirect chain. HTTP/2 detection, decoded size and the exit codes were checked on them.
- Run once on `https://github.com/`: HTTP/2, gzip, correct cache header read.
- A bug found while writing the CLI test: spawning the tool synchronously froze the test servers in the same process; the test is asynchronous now (a test problem, not a tool problem).

## 8.3 Limits

1. **Not run on your site.** From the build environment `wallzz.ir` and `walllz.github.io` do not resolve (network is restricted), so the real answer of your hosting is unmeasured. Run the command yourself and send me the output.
2. HTTP/3 cannot be probed from Node. A site that offers it without `Alt-Svc` shows as h2.
3. "CDN" is a guess from headers (`age`, `via`, `x-cache`, `cf-cache-status`…); a missing header does not prove there is no CDN.
4. Only the final URL after redirects is judged, and only one request is made per URL (a first, cold request; cache hit rates are not measured).
5. Plain (non-TLS) addresses are refused except with `--allow-http` (for local tests).

## 8.6 How it works

- The Pages workflow installs esbuild 0.25.0 into a temporary folder, then runs `node tools/minify-dist.mjs dist`.
- Only `*.js` and (since app v1.9.148) `*.css` files in `dist/` are rewritten. Whitespace and comments are removed; names are not renamed and nothing is bundled, so globals shared between `app.js`, `sw.js`, `rum.js` and the others still work.
- Every minified file is checked with `node --check`; a failure stops the deploy.
- The repository source and `package.json` are unchanged.

## 8.6 Results (simulated Pages build of the app zip)

- JS: 280,623 B to 245,982 B (-12.3%). `app.js` 238,069 B to 216,586 B.
- `audit-assets` no longer reports `not-minified`.
- Test suite: 156 pass, 0 fail.

## 8.6 Limits

1. Gain is modest because identifiers are kept on purpose. Renaming them would need a bundler and a test pass in a browser.
2. CSS is inline in `index.html`, so it is not touched by this step.
3. Not yet measured on the live site.

## 8.9 How it works (app v1.9.101, admin 2.18.0)

- Per wallpaper the admin uploads `<id>/thumb-<stamp>-w360.webp`, `-w720.webp` and `-w1080.webp` (WebP quality 78 / 82 / 82). The stamp changes on every publish, so a stored file never changes under the same address.
- The `-w360.webp` address is saved as the `thumb` media role. The app only builds a `srcset` when the thumbnail address ends in `-w360.webp`; any other thumbnail is used as it is. That is why no SQL change was needed.
- Grid: `srcset` 360w, 720w, `sizes="(min-width:720px) 25vw, 46vw"`. Viewer: 720w, 1080w, `sizes="92vw"`.
- The first publish after the update converts old `.jpg` thumbnails (they show as changed once) and deletes the old files.
- Static path: `tools/build-catalog.py` writes `thumbs/<name>-w360|w720|w1080.webp`; the admin's zip export writes `media/<id>/thumb-w360|w720|w1080.webp`.

## 8.9 Limits

1. Not run in a browser here: the WebP encoding in the admin (`canvas.toBlob('image/webp')`) is untested in a real browser. The helper code of the app and the structure of the admin code are covered by `quality/tests/image-variants.test.js`; the sizes written by `build-catalog.py` were checked with Pillow. Publish one wallpaper first and open the three addresses.
2. AVIF: (superseded in v1.9.164, see 8.9b) not produced. Chrome, Safari and Firefox cannot encode AVIF from a canvas. Options: a build step with Pillow 11+ / sharp, or Supabase image transformation (check that the plan includes it before relying on it).
3. `Cache-Control: immutable`: the upload sends `max-age=31536000`. Whether Supabase Storage adds `immutable` was not verified; run `npm run perf:delivery -- <image address>` on a published file. The hashed-name rule is met because the name carries the stamp.
4. The site's own files (`app.js?v=`, fonts) are still served by GitHub Pages with its short cache (step 8.7, not done).
5. Not covered: 24-hour and dual wallpapers (full images in the grid), category covers, rails and mosaic (360 px thumbnail).

### 8.9b AVIF, WebP and the original (v1.9.164, admin 2.24.0)
- Files per wallpaper: `thumb-<stamp>-av-w{360,720,1080}.webp` + `.avif`, and the original (`main-<stamp>.jpg|png|webp|avif`). Wallpapers published earlier keep `thumb-<stamp>-w360.webp` (no marker) and stay WebP-only until the admin button *Add AVIF to existing wallpapers* is used.
- Selection happens in `vUrl()` (services/image-loader.js), so `src`, `srcset`, `warm()` and the viewer placeholder always agree. No `<picture>` wrapper is used: the grid CSS and the loading code rely on `img` being a direct child of its card.
- The earlier note that AVIF "needs a server-side step" no longer applies: the encoder runs in the admin browser (single-thread WASM; the multi-thread build needs COOP/COEP, which GitHub Pages cannot send). Encoding takes a few seconds per wallpaper (three sizes).
- Social/Open Graph images stay JPEG/PNG/WebP; link-preview crawlers do not read AVIF.
