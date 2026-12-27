import { expect, test, type Page } from '@playwright/test';

const old = {
  answered: 3, correct: 2, streak: 0, bestStreak: 2,
  byOrder: { Lepidoptera: { answered: 3, correct: 2 } },
  quizAnswers: { 'q:o777993806': { correct: false, chosen: 'Coleoptera', ts: 12345 } },
};

async function legacyPage(page: Page) {
  await page.goto('./assets/favicon.svg');
  await page.evaluate(progress => {
    localStorage.setItem('ema.progress', JSON.stringify(progress));
    localStorage.setItem('ema.favorites', '["med:777993806"]');
    localStorage.setItem('ema.i18n', 'en');
  }, old);
  await page.goto('./#/progress');
  await expect(page.locator('[data-total="attempts"]')).toHaveText('2 / 3');
}

test('restores legacy progress and favorites to the active store and across reloads', async ({ page }) => {
  await legacyPage(page);
  expect(await page.evaluate(() => localStorage.getItem('ema.progress'))).toBe(JSON.stringify(old));
  await expect(page.locator('.study-chart')).toContainText('Lepidoptera');
  const exportWait = page.waitForEvent('download');
  await page.locator('[data-study="export"]').click();
  const download = await exportWait;
  const chunks: Buffer[] = [];
  for await (const chunk of await download.createReadStream()) chunks.push(chunk);
  const buffer = Buffer.concat(chunks);
  expect(JSON.parse(buffer.toString()).progress).toEqual(old);
  page.once('dialog', dialog => dialog.dismiss());
  await page.locator('[data-study="clear"]').click();
  await expect(page.locator('[data-total="attempts"]')).toHaveText('2 / 3');
  page.once('dialog', dialog => dialog.accept());
  await page.locator('[data-study="clear"]').click();
  await expect(page.locator('[data-total="attempts"]')).toHaveText('0 / 0');
  await expect(page.locator('.study-notice')).toBeFocused();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('ema.favorites')!))).toEqual([]);
  const chooser = page.waitForEvent('filechooser');
  await page.locator('[data-study="import"]').click();
  page.once('dialog', dialog => dialog.accept());
  await (await chooser).setFiles({ name: 'study.json', mimeType: 'application/json', buffer });
  await expect(page.locator('.study-notice')).toContainText('restored');
  await expect(page.locator('[data-total="attempts"]')).toHaveText('2 / 3');
  await page.evaluate(() => { location.hash = '#/collection'; });
  await page.locator('.coll-toolbar button').click();
  await expect(page.locator('.tile')).toHaveCount(1);
  await expect(page.locator('.tile')).toContainText('Vanessa cardui');
  await page.evaluate(() => { location.hash = '#/progress'; });
  await expect(page.locator('[data-total="attempts"]')).toHaveText('2 / 3');
  await page.reload();
  await expect(page.locator('[data-total="attempts"]')).toHaveText('2 / 3');
});

test('rejects an unsafe file without touching legacy keys and fits a narrow screen', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await legacyPage(page);
  const buffer = Buffer.from(JSON.stringify({ progress: old, favorites: ['__proto__'] }));
  await page.locator('.study-backup input').setInputFiles({ name: 'bad.json', mimeType: 'application/json', buffer });
  await expect(page.locator('.study-notice')).toContainText('Invalid backup');
  expect(await page.evaluate(() => localStorage.getItem('ema.progress'))).toBe(JSON.stringify(old));
  expect(await page.evaluate(() => localStorage.getItem('ema.favorites'))).toBe('["med:777993806"]');
  await page.locator('.study-row select').selectOption('trait');
  await expect(page.locator('.study-chart')).toContainText('No attempts');
  await expect(page.locator('.study-actions a').nth(1)).toHaveAttribute('href', '#/practice?kind=review');
  await expect(page.locator('.study-actions a').nth(2)).toHaveAttribute('href', '#/practice?kind=transfer');
  for (const mode of ['zh-CN', 'both', 'en']) {
    await page.locator('button[data-lang="' + mode + '"]').click();
    await expect(page.locator('.study-ledger h1')).toContainText(mode === 'en' ? 'Study journal' : '学习记录');
    await page.locator('.study-method summary').focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('.study-method')).toHaveAttribute('open', '');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
});

test('a visible unanswered image is excluded from future transfer checks', async ({ page }) => {
  await page.goto('./#/taxonomy');
  const img = page.locator('.quizcard img').first();
  await expect(img).toBeVisible();
  const photo = await img.evaluate((i: HTMLImageElement) => i.src.match(/med_(\d+)/)?.[1]);
  expect(photo).toBeTruthy();
  await expect.poll(() => page.evaluate(() =>
    JSON.parse(localStorage.getItem('ema.learning') ?? '{}').mediaIds ?? [])).toContain('med:' + photo);
  await page.evaluate(() => { location.hash = '#/progress'; });
  await expect(page.locator('[data-total="attempts"]')).toHaveText('0 / 0');
  await expect(page.locator('[data-total="seen"]')).not.toHaveText('0');
});

test('blocked browser storage still permits answering and exporting a session', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      configurable: true,
      get() { throw new DOMException('Storage disabled', 'SecurityError'); },
    });
  });
  await page.goto('./#/taxonomy');
  await page.locator('.quizcard .opt').first().click();
  await expect(page.locator('.feedback')).toBeVisible();
  await page.evaluate(() => { location.hash = '#/progress'; });
  await expect(page.locator('.study-alert')).toBeVisible();
  await expect(page.locator('[data-total="attempts"]')).toHaveText(/^[01] \/ 1$/);
  const wait = page.waitForEvent('download');
  await page.locator('[data-study="export"]').click();
  expect((await wait).suggestedFilename()).toMatch(/^entomarium-.*\.json$/);
  page.once('dialog', dialog => dialog.accept());
  await page.locator('[data-study="clear"]').click();
  await expect(page.locator('.study-notice')).toContainText('Could not save');
  await expect(page.locator('[data-total="attempts"]')).toHaveText(/^[01] \/ 1$/);
});


test('restored scores and favorites agree across taxonomy, detail and device', async ({ page }) => {
  await legacyPage(page);
  await page.goto('./#/taxonomy');
  const catalogue = await (await page.request.get('./data/manifest.json')).json();
  await expect(page.locator('.stats b')).toHaveText(['3','67%','0',String(catalogue.counts.orders)]);
  await expect(page.locator('.stat .faint')).toHaveText('/2');
  await page.goto('./#/about');
  await expect(page.locator('.about-grid').last()).toContainText('3,');
  await page.goto('./#/collection');
  await page.locator('input[type=search]').fill('Lepidoptera');
  await page.locator('.tile').first().click();
  await expect(page.locator('.detail-prog .score')).toHaveText('2/3');
});
