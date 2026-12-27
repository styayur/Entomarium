import { test, expect } from '@playwright/test';

test('multi-access evidence, conflicts and stage stop are reversible',async({page})=>{
  await page.goto('./#/key');
  const panel=page.locator('.matrix-panel');
  await panel.locator(':scope > summary').focus();
  await page.keyboard.press('Enter');
  const field=(key:string)=>panel.locator('[data-axis="'+key+'"]');
  await field('wing').selectOption('covers');
  await expect(panel.locator('.matrix-output details')).toHaveCount(0);
  await field('stage').selectOption('adult');
  const supported=panel.locator('.matrix-output details').filter({hasText:'Coleoptera'});
  const excluded=panel.locator('.matrix-output details').filter({hasText:'Orthoptera'});
  await expect(supported.locator('summary')).toContainText(/Support|支持/);
  await expect(excluded.locator('summary')).toContainText(/Conflict|冲突/);
  await excluded.locator('summary').click();
  await expect(excluded.locator('a').first()).toHaveAttribute('href',/^https:/);
  await field('stage').selectOption('immature');
  await expect(panel.locator('.matrix-output details')).toHaveCount(0);
  await expect(panel.locator('.matrix-output a')).toHaveAttribute('href',/^#\/ontogeny/);
  await field('stage').selectOption('adult');
  await field('wing').selectOption('?');
  await expect(panel.locator('.matrix-output details')).toHaveCount(0);
  await panel.locator('.matrix-history button').last().click();
  await expect(field('wing')).toHaveValue('covers');
  await expect(supported.locator('summary')).toContainText(/Support|支持/);
  await field('wing').selectOption('');
  await expect(field('wing')).toHaveValue('');
  await panel.locator('.matrix-history button').last().click();
  await expect(field('wing')).toHaveValue('covers');
  await panel.locator('.diagnosis-context summary').click();
  await panel.locator('.diagnosis-context select').first().selectOption('97391');
  await expect(panel.locator('.matrix-context-results a').last()).toHaveAttribute('href',/continent=97391/);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1);
});

test('evidence tasks cite the mark and persist after a reload',async({page})=>{
  await page.goto('./#/practice?kind=custom&topic=evidence');
  await page.locator('[data-lang=en]').click();
  await expect(page.locator('[name=topic]')).toHaveValue('evidence');
  await page.locator('.session-start').click();
  await expect(page.locator('.learn-prompt')).toContainText('Evaluate the evidence');
  await page.locator('.learn-options button').first().click();
  await expect(page.locator('.learn-feedback')).toContainText('verified mark');
  await page.goto('./#/progress');
  await page.reload();
  await expect(page.getByText('Evidence review',{exact:true})).toBeVisible();
});
