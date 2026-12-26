import { test, expect } from '@playwright/test';

test('taxonomy: answering reveals verdict, correct option and explanation', async ({ page }) => {
  await page.goto('./');
  await page.evaluate(() => { location.hash = '#/taxonomy'; });
  const card = page.locator('.quizcard').first();
  await expect(card).toBeVisible({ timeout: 15_000 });

  const before = await card.locator('.opt--answer').count();
  expect(before).toBe(0); // not graded yet

  await card.locator('.opt').first().click();

  await expect(card.locator('.feedback')).toBeVisible();
  await expect(card.locator('.verdict')).toBeVisible();
  // the correct option is always highlighted after submit
  await expect(card.locator('.opt--answer')).toHaveCount(1);
  // explanation + source/licence provenance are shown
  await expect(card.locator('.explain')).toBeVisible();
  await expect(card.locator('.credit')).toBeVisible();
});

test('taxonomy: favourite toggle persists on the card', async ({ page }) => {
  await page.goto('./');
  await page.evaluate(() => { location.hash = '#/taxonomy'; });
  const card = page.locator('.quizcard').first();
  await expect(card).toBeVisible({ timeout: 15_000 });
  await card.locator('.opt').first().click();
  const fav = card.locator('.chip--fav');
  const t0 = (await fav.textContent()) || '';
  await fav.click();
  await expect(fav).not.toHaveText(t0, { timeout: 3_000 });
});

test('language switch updates the chrome', async ({ page }) => {
  await page.goto('./');
  const taxNav = page.locator('.nav button[data-route="taxonomy"]');
  await page.locator('.lang-seg button[data-lang="en"]').click();
  await expect(page.locator('.lang-seg button[data-lang="en"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(taxNav).toHaveText('Taxonomy');
  await page.reload();
  // persisted choice survives reload
  await expect(page.locator('.lang-seg button[data-lang="en"]')).toHaveAttribute('aria-pressed', 'true');
});

test('collection search filters the specimen grid', async ({ page }) => {
  await page.goto('./');
  await page.evaluate(() => { location.hash = '#/collection'; });
  const box = page.locator('main input[type="search"]').first();
  await expect(box).toBeVisible({ timeout: 10_000 });

  await box.fill('zzq-no-such-specimen-zz');
  await expect(page.locator('.tile-cap')).toHaveCount(0, { timeout: 3_000 });

  await box.fill('');
  await expect(page.locator('.tile-cap').first()).toBeVisible({ timeout: 5_000 });
});
