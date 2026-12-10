/* Wallzz browser tests. Run locally:
     cd quality/e2e && npm install && npx playwright install --with-deps && npm test
   Against a deployed site instead of the local folder:  WZ_BASE=https://wallzz.ir/ npm test
   The local server serves the repository root (the app files), so no build is needed. */
import { defineConfig, devices } from '@playwright/test';

const PORT = 8080;
const REMOTE = process.env.WZ_BASE;
const BASE = REMOTE || `http://localhost:${PORT}/`;

export default defineConfig({
  testDir: './tests',
  timeout: 60_000,
  expect: { timeout: 15_000 },
  retries: process.env.CI ? 1 : 0,
  reporter: [['list'], ['html', { open: 'never', outputFolder: 'playwright-report' }]],
  use: {
    baseURL: BASE,
    serviceWorkers: 'allow',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure'
  },
  webServer: REMOTE ? undefined : {
    command: `python3 -m http.server ${PORT} --directory ../..`,
    url: BASE,
    reuseExistingServer: !process.env.CI,
    timeout: 30_000
  },
  projects: [
    { name: 'desktop-chrome',  use: { ...devices['Desktop Chrome'] } },
    { name: 'desktop-firefox', use: { ...devices['Desktop Firefox'] } },
    { name: 'desktop-safari',  use: { ...devices['Desktop Safari'] } },   // WebKit engine
    { name: 'android-chrome',  use: { ...devices['Pixel 7'] } },
    { name: 'iphone-safari',   use: { ...devices['iPhone 13'] } }         // WebKit engine, touch
  ]
});
