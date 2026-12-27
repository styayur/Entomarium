import { test, expect } from '@playwright/test';
import type { Taxonomy } from '../../src/core/types';

test('family couplets bind inspected media, preserve unknowns and stop at order', async ({page})=>{
  const tree = await (await page.request.get('./data/taxonomy.json')).json() as Taxonomy;
  await page.goto('./#/key');
  await page.locator('.key-family').click();
  await expect(page.locator('.family-menu a')).toHaveCount(tree.families.length);
  const key = tree.families.find(f=>f.order==='Odonata')!;
  await page.locator('.family-menu a[href$=Odonata]').click();
  await expect(page.locator('.family-limit')).toContainText(key.limit.en);
  for(const arm of ['left','right'] as const) {
    const pane=page.locator('.family-choice section').nth(arm==='left'?0:1);
    await expect(pane.locator('img')).toHaveAttribute('src',new RegExp(key[arm].media_id.replace(':','_')));
    await expect(pane.locator('p').filter({hasText:key[arm].features.en})).toBeVisible();
    await pane.locator('[data-arm]').click();
    await expect(page.locator('.family-actions')).toBeHidden();
    await expect(page.locator('.family-choice')).toBeHidden();
    const outcome=page.locator('.family-outcome');
    await expect(outcome.locator('a')).toContainText(key[arm].family);
    await expect(outcome).toContainText('Other families remain possible');
    await outcome.locator('button').click();
  }
  for(const b of await page.locator('.family-actions button').all()) {
    await b.click();
    await expect(page.locator('.family-outcome strong')).toHaveText('Odonata');
    await expect(page.locator('.family-outcome a')).toHaveCount(0);
    await page.locator('.family-outcome button').click();
  }
  await page.goto('./#/family?order=Mantodea');
  await expect(page.locator('.family-limit')).toContainText('No verified');
  await expect(page.locator('[data-arm]')).toHaveCount(0);
});
