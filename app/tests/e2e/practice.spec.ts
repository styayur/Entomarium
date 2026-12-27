import { expect, test } from '@playwright/test';
import type { Media } from '../../src/core/types';

test('an incorrect order is reviewed and a new observation cannot reuse the photo', async ({page})=>{
  await page.goto('./#/practice');
  const items: Media[]=await (await page.request.get('./data/media.json')).json();
  function itemsFind(src:string){return items.find(i=>src.includes('med_'+i.source_photo_id+'.webp'))!;}
  const get=async()=>itemsFind(await page.locator('.learn-view img').first().getAttribute('src')??'');
  await expect(page.locator('.learn-choice')).toHaveCount(4);
  const first=await get();
  const incorrect=page.locator('.learn-choice').filter({hasNotText:first.order}).first();
  await incorrect.click();
  await expect(page.locator('.learn-feedback h3')).toHaveAttribute('data-correct','false');
  await expect(page.locator('.learn-correct')).toContainText(first.order);
  await expect(page.locator('.learn-reason a[href*="morphology"]')).toBeVisible();
  await page.locator('.learn-tabs a[href*="review"]').click();
  await expect(page.locator('.learn-choice')).toHaveCount(4);
  expect((await get()).source_record_id).toEqual(first.source_record_id);
  await page.locator('[data-choice="'+first.order+'"]').click();
  await expect(page.locator('.learn-feedback h3')).toHaveAttribute('data-correct','true');
  await page.goto('./#/practice?kind=transfer&media='+encodeURIComponent(first.media_id));
  await expect(page.locator('.learn-tabs a[href*="transfer"]')).toHaveAttribute('aria-current','page');
  await expect(page.locator('.learn-feedback h3')).toHaveCount(0);
  await expect(page.locator('.learn-view img').first()).toBeVisible();
  const transfer=await get();
  expect(transfer.source_record_id).not.toEqual(first.source_record_id);
  const bank=await (await page.request.get('./data/practice.json')).json() as {items:{split:string;mediaIds:string[]}[]};
  expect(bank.items.some(q=>q.split==='test'&&q.mediaIds.includes(transfer.media_id))).toBeTruthy();
  await page.locator('.learn-head a[href="#/progress"]').click();
  await expect(page.locator('[data-total="attempts"]')).toHaveText('1 / 2');
});

test('blind key conceals identity, lets the learner revise and reports an unresolved path', async ({page})=>{
  await page.goto('./#/practice?mode=blind');
  await expect(page.locator('.learn-view img')).toHaveAttribute('alt',/Unidentified/);
  await expect(page.locator('.learn-stage')).not.toContainText('iNaturalist');
  await page.locator('[data-branch=yes]').click();
  await page.locator('.learn-back').click();
  for(let i=0;i<4;i++) await page.locator('[data-branch=unknown]').click();
  await expect(page.locator('.learn-options [data-choice]')).toHaveCount(4);
  await page.locator('.learn-unknown').click();
  await expect(page.locator('.learn-feedback h3')).toContainText('Unresolved');
  await expect(page.locator('.learn-feedback a[href^="https://"]').first()).toBeAttached();
  await page.locator('.learn-next').click();
  await expect(page.locator('[data-branch=yes]')).toBeEnabled();
});

test('reasoning, discovery and two-photo comparison reveal evidence after one selection',async({page})=>{
  await page.goto('./#/practice?mode=discovery');
  for(const mode of ['discovery','reasoning','differential']){
    if(mode!=='discovery')await page.locator('[data-mode="'+mode+'"]').click();
    const pair=mode==='differential';
    await expect(page.locator('.learn-view')).toHaveCount(pair?2:1);
    if(!pair) await expect(page.locator('.learn-view .lens-pin')).toBeVisible();
    if(mode==='discovery') await expect(page.locator('.learn-view .lens-status')).not.toHaveText('100%');
    await page.locator('.learn-choice').first().click();
    await expect(page.locator('.learn-reason')).toHaveCount(pair?2:1);
    await expect(page.locator('.learn-options button').first()).toBeDisabled();
    await expect(page.locator('.learn-feedback .wb-credit')).toHaveCount(pair?2:1);
    await expect(page.locator('.learn-feedback>details').last().locator('a').first()).toHaveAttribute('href',/^https:/);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
  }
});
