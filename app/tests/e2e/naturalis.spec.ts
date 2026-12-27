import { expect, test } from '@playwright/test';

test('free character order preserves hidden evidence and supports revision',async({page})=>{
  await page.goto('./#/key?media=med%3A777984524');
  await page.locator('.key-picker').selectOption({index:3});
  const first=await page.locator('.key-q').innerText();
  await page.locator('[data-answer=hidden]').click();
  await expect(page.locator('.key-unresolved a')).toHaveCount(12);
  await page.locator('.key-picker').selectOption({index:4});
  await page.locator('[data-answer=no]').click();
  await expect(page.locator('.key-unresolved a')).toHaveCount(11);
  await page.locator('.key-back').click();
  await page.locator('.key-back').click();
  await expect(page.locator('.key-q')).toHaveText(first);
  await expect(page.locator('.key-unresolved a')).toHaveCount(12);
});

test('independent stage records link to the sampled region without changing the taxon',async({page})=>{
  await page.goto('./#/ontogeny?observations=inat%3A292160');
  await expect(page.locator('.cycle-view')).toHaveCount(2);
  await expect(page.locator('.cycle-view img').first()).toHaveAttribute('alt',/Nyctemera amicus/);
  await expect(page.locator('.cycle-view a[href*="api.inaturalist.org"]').first()).toHaveAttribute('href',/observations\/\d+/);
  await page.locator('.cycle-path a[href*="ecology"]').click();
  await expect(page).toHaveURL(/ecology.*292160/);
  await page.locator('.region:enabled').first().click();
  await expect(page.locator('.region-detail a').first()).toHaveText('Nyctemera amicus');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBeTruthy();
});

test('collection resolves a recorded synonym and links the correct specimen',async({page})=>{
  await page.goto('./#/collection');
  await page.locator('.coll-toolbar input').fill('Pamphila augiades');
  await expect(page.locator('.tile img').first()).toHaveAttribute('alt','Cephrenes augiades');
});

test('view selector follows a real wing mark and a partly obscured ventral view',async({page})=>{
  await page.goto('./#/morphology');
  await page.locator('.wb-views').selectOption('med:777971136|vein');
  await expect(page).toHaveURL(/trait=vein/);
  await expect(page.locator('.wb-detail h4')).toBeVisible();
  await page.locator('.wb-views').selectOption('med:770239543|');
  await expect(page.locator('.wb-photo img').first()).toHaveAttribute('src',/770239543/);
  await expect(page.locator('.workbench a[href*="#/key?"]')).toHaveCount(0);
});
