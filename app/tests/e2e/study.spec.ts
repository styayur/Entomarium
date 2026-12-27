import { test, expect } from '@playwright/test';
const study=(id:string)=>'./#/study?media=med%3A'+id;

test('the species account and its field exercise follow the selected album',async({page})=>{
  await page.goto(study('777922097'));
  await expect(page.locator('.study-path')).toContainText('Harmonia');
  await expect(page.locator('.study-eco')).toHaveAttribute('href','#/ecology?taxon=inat%3A48484&media=med%3A777922097');
  await expect(page.locator('.study-cite').first()).toHaveAttribute('href',/^https:\/\//);
  await expect(page.locator('.study-field')).toHaveAttribute('href',/^#\/ecology\?game=.+&item=.+/);
  await page.locator('.wb-shot[aria-pressed=false]').first().click();
  const next=new URLSearchParams(new URL(page.url()).hash.split('?')[1]).get('media')!;
  expect(next).not.toBe('med:777922097');
  await expect(page.locator('[data-network]')).toHaveAttribute('data-network',next);
  await expect(page.locator('.study-eco')).toHaveAttribute('href','#/ecology?taxon=inat%3A48484&media='+encodeURIComponent(next));
  await page.locator('.study-eco').click();
  await expect(page.locator('.eco-study a[href^="#/study"]')).toHaveAttribute('href','#/study?media='+encodeURIComponent(next));
});

test('the workbench respects identification, stage, withdrawal and training limits',async({page})=>{
  await page.goto(study('760325872'));
  await expect(page.locator('[data-network]')).toBeVisible();
  await expect(page.locator('.study-eco,.wb-shot,.study-cite')).toHaveCount(0);
  await page.goto(study('777260432'));
  await expect(page.locator('.study-path')).toBeVisible();
  await expect(page.locator('.study-key,.wb-key[href]')).toHaveCount(0);
  await page.goto(study('777939133'));
  await expect(page.getByRole('alert')).toBeVisible();
  await expect(page.locator('.workbench')).toHaveCount(0);
  await page.goto('./#/practice?media=med%3A777984524');
  await expect(page.locator('.learn-stage a[href="#/practice"]')).toBeVisible();
  await expect(page.locator('.learn-choice')).toHaveCount(0);
  await page.goto(study('777978839'));
  const task=page.locator('.study-train a[href*="mode=recognition"]');
  await expect(task).toHaveAttribute('href','#/practice?mode=recognition&media=med%3A777978839');
  await task.click();
  await expect(page.locator('.learn-choice').first()).toBeVisible();
});

test('linked evidence remains available offline and fits a narrow layout',async({page,context})=>{
  await page.goto('./');
  await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true));
  await context.setOffline(true);
  await page.goto('./#/study');
  await page.reload();
  await expect(page.locator('[data-network]')).toBeVisible();
  await page.setViewportSize({width:320,height:740});
  await page.locator('[data-lang=en]').click();
  await expect(page.locator('.study-network h2')).toHaveText('Linked evidence');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(321);
  await expect(page.locator('.wb-pane .viewer-stage img').first()).toHaveJSProperty('complete',true);
  await page.locator('.wb-pane .viewer-stage img').first().evaluate((img:HTMLImageElement)=>img.decode());
});

test('paired study compares two different reviewed exemplars and keeps its primary identity',async({page})=>{
  await page.goto(study('777911290'));
  const link=page.locator('.study-pair');
  await expect(link).toHaveAttribute('href',/^#\/study\?media=med%3A777911290&with=med%3A[0-9]+$/);
  await link.click();
  await expect(page.locator('.wb-pane')).toHaveCount(2);
  await expect(page.locator('[data-network]')).toHaveAttribute('data-network','med:777911290');
  await expect(page.locator('.wb-pane').last().locator('.wb-meta')).not.toContainText('Agrotis ipsilon');
});
