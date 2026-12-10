/* Quality step 7 - cross-browser smoke test. The same test runs in every project of playwright.config.mjs:
   desktop Chrome, Firefox, Safari (WebKit), Android Chrome and iPhone Safari (WebKit).
   It checks what must work everywhere, and only reports (never fails) what is known to differ per browser. */
import { test, expect } from '@playwright/test';

const ALLOWED_HOSTS = [/^localhost$/, /^127\.0\.0\.1$/, /\.supabase\.co$/];   // everything else is a third party

test.beforeEach(async ({ page }) => {
  await page.route(/supabase\.co/, route => route.fulfill({ status: 503, body: 'down' }));
});

test('the app loads with no uncaught JavaScript error', async ({ page }) => {
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto('index.html');
  await expect(page.locator('#nav')).toBeAttached();
  await expect(page.locator('#splash')).toBeHidden({ timeout: 15_000 });
  expect(errors).toEqual([]);
});

test('the main tabs and deep links open without errors', async ({ page }) => {
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  for (const hash of ['#popular', '#categories', '#favs', '#me', '#notifs']) {
    await page.goto('index.html' + hash);
    await expect(page.locator('#nav')).toBeAttached();
  }
  expect(errors).toEqual([]);
});

test('no request leaves for a third-party host (privacy promise in privacy.html)', async ({ page }) => {
  const hosts = new Set();
  page.on('request', r => {
    try { hosts.add(new URL(r.url()).hostname); } catch (e) {}
  });
  await page.goto('index.html');
  await expect(page.locator('#nav')).toBeAttached();
  await page.waitForTimeout(2000);
  const foreign = [...hosts].filter(h => !ALLOWED_HOSTS.some(rx => rx.test(h)));
  expect(foreign, 'unexpected third-party hosts').toEqual([]);
});

test('navigation is reachable on this device size', async ({ page }, testInfo) => {
  await page.goto('index.html');
  await expect(page.locator('#nav')).toBeVisible();
  const box = await page.locator('#nav').boundingBox();
  const vp = page.viewportSize();
  expect(box.width).toBeGreaterThan(0);
  expect(box.x + box.width).toBeLessThanOrEqual(vp.width + 1);               // nothing pushed off screen
  testInfo.annotations.push({ type: 'viewport', description: `${vp.width}x${vp.height}` });
});

test('browser capabilities the app uses (report only, the app must degrade without them)', async ({ page }, testInfo) => {
  await page.goto('index.html');
  const caps = await page.evaluate(() => ({
    serviceWorker: 'serviceWorker' in navigator,
    indexedDB: 'indexedDB' in window,
    notifications: 'Notification' in window,
    pushManager: 'PushManager' in window,
    vibration: 'vibrate' in navigator,
    backgroundSync: !!(window.SyncManager),
    performanceObserver: 'PerformanceObserver' in window,
    dir: document.documentElement.dir || '(none)'
  }));
  testInfo.annotations.push({ type: 'capabilities', description: JSON.stringify(caps) });
  // known differences: iOS Safari has no Vibration, no Background Sync, no Push outside the installed app
  expect(caps.serviceWorker, 'service workers are needed for offline and install').toBe(true);
});
