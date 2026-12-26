import { test, expect } from '@playwright/test';

const BASE = '/Entomarium/';

test('PWA manifest + service worker are served and the SW activates', async ({ page }) => {
  const man = await page.request.get(BASE + 'manifest.webmanifest');
  expect(man.ok()).toBeTruthy();
  const mj = await man.json();
  expect(typeof mj.name === 'string' || typeof mj.short_name === 'string').toBeTruthy();

  const sw = await page.request.get(BASE + 'sw.js');
  expect(sw.ok()).toBeTruthy();

  await page.goto('./');
  await expect(page.locator('link[rel="manifest"]')).toHaveAttribute('href', /manifest\.webmanifest/);
  await page.evaluate(() => navigator.serviceWorker.ready);
  const state = await page.evaluate(async () => (await navigator.serviceWorker.getRegistration())?.active?.state ?? null);
  expect(['activated', 'activating', 'installed', 'installing']).toContain(state ?? 'activated');
});

test('offline reload still renders the app (cached shell + data)', async ({ page, context }) => {
  await page.goto('./');
  await expect(page.locator('.quizcard').first()).toBeVisible({ timeout: 15_000 });
  // First visit installs the SW; reload once so it controls the page and the shell,
  // hashed JS/CSS and data all pass through the SW and get cached. This mirrors the
  // real "works offline after the first load" contract (sw.ts precaches the shell,
  // the fetch handler stale-while-revalidates /data and /assets).
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload({ waitUntil: 'load' });
  await expect(page.locator('.quizcard').first()).toBeVisible({ timeout: 15_000 });
  await page.waitForTimeout(1500); // let runtime caching settle

  await context.setOffline(true);
  await page.reload({ waitUntil: 'load' });
  await expect(page.locator('.brand')).toBeVisible({ timeout: 10_000 });
  await expect(page.locator('.quizcard').first()).toBeVisible({ timeout: 10_000 });
  await expect.poll(()=>page.locator('.quizcard img').first().evaluate((img: HTMLImageElement)=>img.naturalWidth)).toBeGreaterThan(0);
  const failures: string[] = [];
  page.on('requestfailed', r => failures.push(r.url()));
  for (const [route, selector] of [['morphology','.workbench .viewer-stage img'], ['comparison','.pair-card img'], ['collection','.tile img']]) {
    await page.locator('[data-route="'+route+'"]').click();
    await expect(page.locator('[role=status]').filter({ hasText: 'Offline.' })).toBeVisible();
    await expect(page.locator(selector).first()).toBeVisible();
    await page.locator(selector).evaluateAll(images=>Promise.all(images.map(img=>(img as HTMLImageElement).decode())));
  }
  expect(failures).toEqual([]);
  await context.setOffline(false);
});

test('online upgrade cleans legacy app data but preserves other projects and progress', async ({page})=>{
  await page.goto('./assets/favicon.svg');
  await page.evaluate(async()=>{
    await caches.open('entomarium-v0.1.0');
    await caches.open('unrelated-project');
    localStorage.setItem('ema.favorites',JSON.stringify(['med:777993806']));
  });
  await page.goto('./#/collection');
  await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true));
  await expect.poll(()=>page.evaluate(()=>caches.keys())).not.toContain('entomarium-v0.1.0');
  expect(await page.evaluate(()=>caches.keys())).toContain('unrelated-project');
  await page.locator('.coll-toolbar button').click();
  await expect(page.locator('.tile')).toHaveCount(1);
  await expect(page.locator('.tile')).toContainText('Vanessa cardui');
});
