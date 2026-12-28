import { test, expect } from '@playwright/test';

test('no console errors, failed requests, or 4xx/5xx same-origin responses across all modes', async ({ page, baseURL }) => {
  const origin = new URL(baseURL!).origin;
  const isLocal = (u: string) => { try { return new URL(u).origin === origin; } catch { return false; } };
  const ignorable = (u: string) => u.endsWith('/favicon.ico'); // browser auto-request, we ship an SVG icon

  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];
  const failed: string[] = [];
  const badStatus: string[] = [];
  page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); });
  page.on('pageerror', (e) => pageErrors.push(String(e)));
  page.on('requestfailed', (r) => { if (isLocal(r.url()) && !ignorable(r.url())) failed.push(r.url() + ' — ' + (r.failure()?.errorText || '')); });
  page.on('response', (res) => { if (isLocal(res.url()) && !ignorable(res.url()) && res.status() >= 400) badStatus.push(res.url() + ' — ' + res.status()); });

  await page.goto('./');
  await expect(page.locator('.quizcard').first()).toBeVisible({ timeout: 15_000 });
  for (const r of ['taxonomy', 'morphology', 'comparison', 'key', 'tree', 'family', 'practice', 'progress', 'collection', 'ecology', 'study', 'about', 'home']) {
    await page.evaluate((h) => { location.hash = '#/' + h; }, r);
    await page.waitForTimeout(300);
    // Finish decoding each visible specimen before navigating away. Cancelling
    // an active image fetch could hide a real transfer error on a slow link.
    await page.locator('main img').evaluateAll(images => Promise.all(images
      .filter(img=>img.getBoundingClientRect().top < innerHeight && img.getBoundingClientRect().bottom>0)
      .map(async img=>{
        const photo=img as HTMLImageElement;
        // A closed details panel can retain a layout rectangle. Force the
        // selected images to load even if native lazy loading defers them.
        photo.loading='eager';
        try{await photo.decode();}
        catch{throw Error('Image decode failed '+location.hash+' '+photo.src);}
      })));
  }

  expect(pageErrors, 'pageerror:\n' + pageErrors.join('\n')).toEqual([]);
  expect(consoleErrors, 'console.error:\n' + consoleErrors.join('\n')).toEqual([]);
  expect(failed, 'requestfailed:\n' + failed.join('\n')).toEqual([]);
  expect(badStatus, '4xx/5xx:\n' + badStatus.join('\n')).toEqual([]);
});

test('basic a11y: named controls, alt text, aria-current/pressed, safe external links', async ({ page }) => {
  await page.goto('./');
  await page.evaluate(() => { location.hash = '#/taxonomy'; });
  const card = page.locator('.quizcard').first();
  await expect(card).toBeVisible({ timeout: 15_000 });

  await expect(card.locator('img.specimen')).toHaveAttribute('alt', /.+/);
  await expect(page.locator('.lang-seg button[aria-pressed]')).not.toHaveCount(0);
  await expect(page.locator('.nav button[data-route="taxonomy"]')).toHaveAttribute('aria-current', 'true');

  await card.locator('.opt').first().click();
  await expect(card.locator('.credit')).toBeVisible();
  const links = card.locator('.credit a[target="_blank"]');
  const n = await links.count();
  expect(n).toBeGreaterThan(0);
  for (let i = 0; i < n; i++) {
    expect(await links.nth(i).getAttribute('href') || '').toMatch(/^https:\/\//);
    expect(await links.nth(i).getAttribute('rel') || '').toMatch(/noopener/);
  }
});
