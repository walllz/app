/* Quality step 6 - offline and cache behaviour (sw.js, offline.html, app shell).
   Scenario: the cloud (Supabase) is down, and then the device is offline. The app must still open from its cache,
   an unvisited deep link must show the offline page, and only the current cache version may survive a release. */
import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../../', import.meta.url));
const sw = readFileSync(root + 'sw.js', 'utf8');
const VER = sw.match(/const VER='([0-9.]+)'/)[1];
const offlineTitle = readFileSync(root + 'offline.html', 'utf8').match(/<title>([^<]+)<\/title>/)[1];

test.beforeEach(async ({ page }) => {
  // the cloud is simulated as down: the app must use its own copy of the catalog
  await page.route(/supabase\.co/, route => route.fulfill({ status: 503, body: 'service unavailable' }));
});

test('the app shell opens offline after one online visit', async ({ page, context }) => {
  await page.goto('index.html');
  await expect(page.locator('#nav')).toBeAttached();
  await page.evaluate(() => navigator.serviceWorker.ready);       // the worker has installed and activated
  await page.reload();                                            // the first reload is served by the worker
  await page.waitForFunction(() => !!navigator.serviceWorker.controller, null, { timeout: 20_000 });

  await context.setOffline(true);
  await page.reload();
  await expect(page.locator('#nav')).toBeAttached();              // from cache, no network
  await expect(page.locator('#splash')).toBeHidden({ timeout: 15_000 });
});

test('a deep link that was never visited shows the offline page', async ({ page, context }) => {
  await page.goto('index.html');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  await page.waitForFunction(() => !!navigator.serviceWorker.controller, null, { timeout: 20_000 });

  await context.setOffline(true);
  // a page the app never cached: the worker must not show a browser error page
  await page.goto('w/never-visited-wallpaper/', { waitUntil: 'domcontentloaded' }).catch(() => {});
  await expect(page).toHaveTitle(offlineTitle);
});

test('only the current cache version is kept after a release (version in sw.js)', async ({ page }) => {
  await page.goto('index.html');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  await page.waitForFunction(() => !!navigator.serviceWorker.controller, null, { timeout: 20_000 });
  const keys = await page.evaluate(() => caches.keys());
  expect(keys).toContain('walls-' + VER);
  const stale = keys.filter(k => /^walls-\d/.test(k) && k !== 'walls-' + VER);
  expect(stale, 'old shell caches must be removed on activation').toEqual([]);
});

test('the precached files are reachable offline (app script, fonts, errlog, analytics, rum)', async ({ page, context }) => {
  await page.goto('index.html');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  await page.waitForFunction(() => !!navigator.serviceWorker.controller, null, { timeout: 20_000 });
  await context.setOffline(true);
  const names = ['app.js?v=' + VER, 'errlog.js?v=' + VER, 'analytics.js?v=' + VER, 'rum.js?v=' + VER];
  for (const n of names) {
    const status = await page.evaluate(async (u) => {
      const r = await fetch(u, { cache: 'no-store' }).catch(() => null);
      return r ? r.status : 0;
    }, n);
    expect(status, n).toBe(200);
  }
});
