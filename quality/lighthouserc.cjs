/* Wallzz - Lighthouse CI (quality step 1)
   Two ways to run:
     local / CI build :  LHCI_TARGET unset  -> tests the built folder dist/ with a throw-away static server
     live site        :  LHCI_TARGET=live   -> tests LHCI_URL (default https://wallzz.ir)
   LHCI_PRESET=desktop switches from the default mobile emulation (slow 4G + 4x CPU) to desktop.
   LHCI_EXTRA=/w/<id>/,/c/<slug>/  adds generated SEO pages to the test list (the workflow fills it in).

   The numbers below are STARTING thresholds taken from ARCHITECTURE.md (LCP < 3 s for the shell, JS budget).
   They are warnings, so the first runs never block a deploy. After 2-3 green runs, tighten them (see quality/README-fa.md). */
const live = process.env.LHCI_TARGET === 'live';
const base = (process.env.LHCI_URL || 'https://wallzz.ir').replace(/\/+$/, '');
const extra = (process.env.LHCI_EXTRA || '').split(',').map(s => s.trim()).filter(Boolean);
const paths = ['/index.html', '/privacy.html', '/terms.html'].concat(extra);

module.exports = {
  ci: {
    collect: Object.assign(
      live
        ? { url: ['/'].concat(extra).map(p => base + p) }
        : { staticDistDir: './dist', url: paths },
      {
        numberOfRuns: 3,
        settings: Object.assign(
          { chromeFlags: '--no-sandbox' },
          process.env.LHCI_PRESET === 'desktop' ? { preset: 'desktop' } : {}
        )
      }
    ),
    assert: {
      assertions: {
        /* hard rules: things that are already true today and must never break */
        'is-on-https': ['error', { minScore: 1 }],
        'viewport': ['error', { minScore: 1 }],
        'document-title': ['error', { minScore: 1 }],
        'meta-description': ['error', { minScore: 1 }],
        'html-has-lang': ['error', { minScore: 1 }],
        'html-lang-valid': ['error', { minScore: 1 }],
        /* category scores (warn until the baseline is known) */
        'categories:performance': ['warn', { minScore: 0.7 }],
        'categories:accessibility': ['warn', { minScore: 0.9 }],
        'categories:best-practices': ['warn', { minScore: 0.9 }],
        'categories:seo': ['warn', { minScore: 0.9 }],
        /* Core Web Vitals (lab) */
        'largest-contentful-paint': ['warn', { maxNumericValue: 3000, aggregationMethod: 'median-run' }],
        'cumulative-layout-shift': ['warn', { maxNumericValue: 0.1, aggregationMethod: 'median-run' }],
        'total-blocking-time': ['warn', { maxNumericValue: 300, aggregationMethod: 'median-run' }],
        'first-contentful-paint': ['warn', { maxNumericValue: 2000, aggregationMethod: 'median-run' }],
        /* size budgets, bytes as transferred (the local test server does not compress, so these are raw sizes) */
        'resource-summary:script:size': ['warn', { maxNumericValue: 350000 }],
        'resource-summary:document:size': ['warn', { maxNumericValue: 220000 }],
        'resource-summary:font:size': ['warn', { maxNumericValue: 120000 }],
        'resource-summary:third-party:count': ['warn', { maxNumericValue: 10 }],
        'errors-in-console': ['warn', { maxLength: 0 }],
        /* the local test server has no gzip / HTTP2 / cache headers, so these would only be false alarms there */
        'uses-text-compression': live ? 'warn' : 'off',
        'uses-long-cache-ttl': live ? 'warn' : 'off',
        'uses-http2': live ? 'warn' : 'off'
      }
    },
    upload: { target: 'filesystem', outputDir: '.lighthouseci' }
  }
};
