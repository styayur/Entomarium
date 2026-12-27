import {test,expect} from '@playwright/test';

test('early wing alternatives change ancestry, keep the chosen orders and expose citations',async({page})=>{
  await page.goto('./#/phylogeny');
  await expect(page.locator('.evo-mrca')).toContainText('Palaeoptera');
  await page.selectOption('[name=hypothesis]','Metapterygota');
  await expect(page.locator('.evo-mrca')).toContainText('Pterygota');
  await page.selectOption('[name=A]','Coleoptera');
  await expect(page.locator('.evo-mrca')).toContainText('Metapterygota');
  await page.locator('.evo-note summary').last().click();
  await expect(page.locator('.evo-note a').first()).toHaveAttribute('href',/^https:/);
  await page.locator('.evo-search input').fill('Holometabola');
  await page.locator('[data-branch=Holometabola]').click();
  await expect(page.locator('.evo-note h2')).toContainText('Holometabola');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBeTruthy();
  await page.locator('.evo-links a[href*="practice"]').click();
  await expect(page.locator('[name=branch]')).toHaveValue('Holometabola');
  await page.locator('.session-start').click();
  await expect(page.locator('.learn-prompt')).toContainText('Metapterygota');
  await expect(page.locator('.learn-choice')).toHaveCount(2);
});

test('the release API and network expose separate evidence for evolutionary branches',async({page})=>{
  const model=await (await page.request.get('./api/v1/phylogeny.json')).json();
  expect(model.hypotheses.map((h:{id:string})=>h.id)).toContain('Chiastomyaria');
  await page.goto('./#/study?media=med%3A777984524&node=evidence%3Aclade%3AHolometabola');
  await expect(page.locator('.net-title')).toContainText('Holometabola');
  await page.locator('[data-network] a[href*="branch=Holometabola"]').click();
  await expect(page.locator('.evo-note h2')).toContainText('Holometabola');
  await page.selectOption('.evolution header select','wings');
  await expect(page.locator('.evo-case a[href*="trait=haltere"]')).toBeVisible();
});
