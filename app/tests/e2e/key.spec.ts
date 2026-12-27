import { expect, test } from '@playwright/test';

test('key keeps evidence, unknowns and backtracking separate', async ({page})=>{
  await page.goto('./#/key');
  await expect(page.locator('.key-q')).toBeVisible();
  const length=await page.locator('.key-unresolved a').count();
  expect(length).toBeGreaterThanOrEqual(12);
  const q=await page.locator('.key-q').textContent();
  await page.locator('.key-details summary').click();
  await expect(page.locator('.key-details a').first()).toHaveAttribute('href',/^https:/);
  await page.locator('[data-answer=hidden]').click();
  await expect(page.locator('.key-unresolved a')).toHaveCount(length);
  await page.locator('[data-answer=yes]').click();
  await expect(page.locator('.key-supported a')).toHaveCount(1);
  await page.locator('.key-back').click();
  await expect(page.locator('.key-supported')).toHaveCount(0);
  await page.locator('.key-back').click();
  await expect(page.locator('.key-q')).toHaveText(q!);
  for(let i=0;i<length;i++) await page.locator('[data-answer=no]').click();
  await expect(page.locator('.key-q')).toContainText('Insufficient evidence');
  await expect(page.locator('.key-result a')).toHaveCount(0);
});
test('collection reaches every photo, opens workbench and preserves photo on reload',async ({page})=>{
  test.setTimeout(120_000);
  await page.goto('./#/collection');
  const count=(await (await page.request.get('./data/media.json')).json()).length;
  for(let i=60;i<count;i+=60) await page.locator('.grid-end button').click();
  await expect(page.locator('.tile')).toHaveCount(count);
  const end = page.locator('.tile').last();
  await end.scrollIntoViewIfNeeded();
  await expect.poll(()=>end.locator('img').evaluate((i:HTMLImageElement)=>i.naturalWidth)).toBeGreaterThan(0);
  await end.click();
  await page.locator('.detail-info a[href^="#/morphology"]:not([href*="&with="])').click();
  await expect(page.locator('.wb-meta')).toBeVisible();
  const name=await page.locator('.wb-meta h3').textContent();
  await page.locator('.wb-photo img').first().evaluate((i:HTMLImageElement)=>i.decode());
  await page.reload();
  await expect(page.locator('.wb-meta h3')).toHaveText(name!);
});

test('hard exclusions apply to deep links and community names remain distinct', async ({page})=>{
  await page.goto('./#/key?media=med%3A777826162');
  await expect(page.locator('.key-stage')).toContainText('does not apply');
  await expect(page.locator('[data-answer]')).toHaveCount(0);
  const media = (await (await page.request.get('./data/media.json')).json()) as {media_id:string;taxon_id:string}[];
  const bee = media.find(m=>m.taxon_id==='inat:47219')!;
  await page.goto('./#/morphology?media='+encodeURIComponent(bee.media_id));
  const meta=page.locator('.wb-meta');
  await expect(meta).toContainText('Unverified community name');
  await meta.locator('summary').click();
  await expect(meta.locator('a').first()).toHaveAttribute('href',/^https:/);
  await expect(meta).toContainText('西方蜜蜂');
});
