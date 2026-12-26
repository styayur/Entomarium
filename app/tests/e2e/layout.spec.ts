import { test, expect } from '@playwright/test';
import type { Page } from '@playwright/test';

// P2 layout acceptance: the SPA must remain usable at a phone viewport and a
// desktop viewport — shell reachable, all modes present, and no page-level
// horizontal overflow (a scrollable inner nav strip is allowed; the document
// itself must not overflow its viewport).

function noHorizontalOverflow(page: Page) {
  return page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 2);
}

test.describe('mobile viewport 390x844', () => {
  test.use({ viewport: { width: 390, height: 844 } });
  test('shell + all modes reachable, no horizontal overflow', async ({ page }) => {
    await page.goto('./');
    await expect(page.locator('.brand')).toBeVisible();
    await expect(page.locator('.quizcard').first()).toBeVisible({ timeout: 15_000 });
    for (const r of ['taxonomy', 'morphology', 'comparison', 'key', 'tree', 'collection', 'about']) {
      await expect(page.locator(`.nav button[data-route="${r}"]`)).toBeAttached();
    }
    expect(await noHorizontalOverflow(page)).toBe(true);
  });
});

test.describe('desktop viewport 1280x800', () => {
  test.use({ viewport: { width: 1280, height: 800 } });
  test('layout stable, no horizontal overflow', async ({ page }) => {
    await page.goto('./');
    await expect(page.locator('.brand')).toBeVisible();
    await expect(page.locator('.quizcard').first()).toBeVisible({ timeout: 15_000 });
    expect(await noHorizontalOverflow(page)).toBe(true);
    expect(await page.locator('nav.nav').evaluate(e=>e.scrollWidth<=e.clientWidth+1)).toBe(true);
    // navigating modes keeps the page non-overflowing
    await page.evaluate(() => { location.hash = '#/collection'; });
    await expect(page.locator('.section-title').first()).toBeVisible({ timeout: 10_000 });
    expect(await noHorizontalOverflow(page)).toBe(true);
  });
});
