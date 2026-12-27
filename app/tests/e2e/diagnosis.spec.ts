import { test, expect } from '@playwright/test';

test('the next visible feature compares cited states across supported forms',async({page})=>{
  await page.setViewportSize({width:375,height:760});
  await page.goto('./#/key');
  const panel=page.locator('.matrix-panel');
  await panel.locator(':scope > summary').click();
  for(const [axis,state] of [['stage','adult'],['surface','scales'],['mouth','sponge']])
    await panel.locator('[data-axis="'+axis+'"]').selectOption(state);
  const comparison=panel.locator('.matrix-contrast');
  await expect(comparison.locator('section')).toHaveCount(2);
  await expect(comparison).toContainText('Diptera');
  await expect(comparison).toContainText('Lepidoptera');
  await expect(comparison.locator('section').first().locator('a').first()).toHaveAttribute('href',/^https:/);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1);
  await panel.locator('.matrix-output button').first().click();
  await expect(panel.locator('[data-axis=pairs]')).toBeFocused();
  await panel.locator('[data-axis=pairs]').selectOption('?');
  await expect(comparison).toHaveCount(0);
});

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
  await expect(field('wing')).toBeHidden();
  await field('prolegs').selectOption('present');
  await expect(panel.locator('.matrix-reading')).toContainText('Lepidoptera');
  await expect(panel.locator('.matrix-reading a').first()).toHaveAttribute('href',/^https:/);
  await field('stage').selectOption('adult');
  await expect(panel.locator('.matrix-reading')).toHaveCount(0);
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
  await supported.locator('summary').click();
  await supported.locator('[href$="pair=beetle_vs_bug"]').click();
  await expect(page.locator('.pair-card')).toHaveCount(1);
  await expect(page.locator('.pair-card a[href^="#/morphology"]')).toHaveAttribute('href',/&with=/);
  await expect(page.locator('.pair-basis')).toBeVisible();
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

test('European measurements preserve uncertainty, stage and source boundaries',async({page})=>{
  await page.goto('./#/key');
  const panel=page.locator('.matrix-panel');
  await panel.locator(':scope > summary').click();
  const details=panel.locator('details').filter({hasText:'OdonTraits Europe'});
  await details.locator('summary').click();
  const size=details.locator('input').first();
  await size.fill('55');
  await expect(details.getByRole('link',{name:'Pantala flavescens'})).toBeVisible();
  await expect(details.getByRole('link',{name:'Aeshna mixta'})).toHaveCount(0);
  await details.locator('input').last().fill('1');
  await expect(details.getByRole('link',{name:'Aeshna mixta'})).toBeVisible();
  await details.locator('select').selectOption('exuvia_mm');
  await size.fill('33');
  await expect(details.getByRole('link',{name:'Pantala flavescens'})).toHaveCount(0);
  await expect(details.getByRole('link',{name:'Aeshna mixta'})).toBeVisible();
  await expect(panel.locator('.matrix-output details')).toHaveCount(0);
});
