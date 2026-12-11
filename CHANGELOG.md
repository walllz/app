# Changelog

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
