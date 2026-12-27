import { defineConfig, devices } from '@playwright/test';

// e2e runs against a LOCAL static preview of the built SPA + bundled dataset.
// It never calls the external iNaturalist/Wikimedia APIs (spec: no unlimited
// live-API requests in tests). The data under app/public/data is the release corpus.
const BASE = '/Entomarium/';
const PORT = Number(process.env.PW_PORT) || 4173;
// When PW_BASE_URL is set (e.g. the live GitHub Pages URL), the suite runs against that
// deployed site and no local preview server is started. Otherwise it previews a prebuilt dist.
const REMOTE = process.env.PW_BASE_URL || '';

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : undefined,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  timeout: 60_000,
  expect: { timeout: 15_000 },
  use: {
    baseURL: REMOTE || `http://127.0.0.1:${PORT}${BASE}`,
    trace: 'on-first-retry',
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
    { name: 'webkit', use: { ...devices['iPhone 13'] } },
  ],
  webServer: REMOTE
    ? undefined
    : {
        command: 'npx vite preview --host 127.0.0.1 --port ' + PORT + ' --strictPort',
        url: `http://127.0.0.1:${PORT}${BASE}`,
        reuseExistingServer: !process.env.CI,
        timeout: 180_000,
        stdout: 'pipe',
        stderr: 'pipe',
      },
});
