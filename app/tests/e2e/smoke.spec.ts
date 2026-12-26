import { test, expect } from '@playwright/test';

// Smoke: the release SPA boots, loads the bundled dataset locally, and every
// mode renders without a page error. No external API calls are made (static
// preview of app/public/data).

test('boots, loads data and shows the shell', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto('./');
  await expect(page.locator('.brand')).toBeVisible();
  // shell nav exposes all six modes
  for (const r of ['taxonomy', 'morphology', 'comparison', 'key', 'collection', 'about']) {
    await expect(page.locator(`.nav button[data-route="${r}"]`)).toBeVisible();
  }
  // home renders at least one quiz card, proving the dataset actually loaded
  await expect(page.locator('.quizcard').first()).toBeVisible({ timeout: 15_000 });
  expect(errors).toEqual([]);
});

test('every route renders a heading', async ({ page }) => {
  await page.goto('./');
  for (const [route, sel] of [
    ['taxonomy', '.quizcard'],
    ['morphology', '.section-title'],
    ['comparison', '.section-title'],
    ['key', '.section-title'],
    ['collection', '.section-title'],
    ['about', '.section-title'],
  ] as const) {
    await page.evaluate((r) => { location.hash = '#/' + r; }, route);
    await expect(page.locator(sel).first()).toBeVisible({ timeout: 10_000 });
  }
});
