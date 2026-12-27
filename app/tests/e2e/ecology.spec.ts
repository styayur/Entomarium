import { expect, test } from '@playwright/test';

test('ecology separates sampling from distribution and keeps filters on refresh',async ({page})=>{
  await page.goto('./#/ecology');
  const rows=page.locator('.eco-row');
  const sightings=(await (await page.request.get('./data/geography.json')).json()).observations as {observation:number; continent:number|null;taxon_id:string}[];
  const facts=(await (await page.request.get('./data/ecology.json')).json()).facts as {taxon_id:string}[];
  const taxa=new Set([...facts,...sightings].map(x=>x.taxon_id));
  expect(taxa.size).toBeGreaterThanOrEqual(252);
  expect(sightings.length).toBeGreaterThanOrEqual(314);
  await expect(rows).toHaveCount(taxa.size);
  await expect(page.locator('.eco-distribution h3')).toHaveText(new RegExp('· '+sightings.length+'$'));
  await expect(page.locator('.eco-bars div')).toHaveCount(6);
  await expect(page.locator('.eco-months li')).toHaveCount(12);
  const withheld=sightings.filter(x=>x.continent===null).length;
  if(withheld)await expect(page.locator('.eco-unknown')).toContainText(String(withheld));
  else await expect(page.locator('.eco-unknown')).toHaveCount(0);
  await page.locator('.eco-distribution summary').click();
  const links=page.locator('.eco-distribution li a[href*="inaturalist.org/observations/"]');
  await expect(links).toHaveCount(sightings.length);
  expect((await links.evaluateAll(els=>els.map(a=>Number(a.getAttribute('href')?.split('/').pop())))).sort())
    .toEqual(sightings.map(x=>x.observation).sort());
  await expect(page.locator('.eco-distribution li a[href*="creativecommons.org"]')).toHaveCount(sightings.length);
  for(const id of ['97391','97389','97392']){
    await page.locator('[data-filter=continent]').selectOption(id);
    const preview=page.locator('.eco-preview a[data-observation]');
    const photo=Number(await preview.getAttribute('data-observation'));
    expect(sightings.find(x=>x.observation===photo)?.continent).toBe(Number(id));
    await expect(page.locator('.eco-distribution h3')).toHaveText(new RegExp('· '+sightings.filter(x=>x.continent===Number(id)).length+'$'));
  }
  await page.locator('[data-filter=continent]').selectOption('');
  await page.locator('[data-filter=habitat]').selectOption('water');
  await expect(rows.first()).toBeVisible();
  const ids=await rows.evaluateAll(els=>els.map(e=>e.getAttribute('data-taxon')));
  expect(ids).toContain('inat:52486');
  expect(ids).not.toContain('inat:121237');
  await page.reload();
  await expect(page.locator('[data-filter=habitat]')).toHaveValue('water');
  await expect(rows).toHaveCount(ids.length);
  await page.locator('.eco-filters input').fill('zzzz-no-record');
  await expect(rows).toHaveCount(0);
  await expect(page.locator('.eco-bars')).toHaveCount(0);
});

test('cross-checked species views follow their prey, reference and image',async ({page})=>{
  await page.goto('./#/ecology?taxon=inat%3A211192');
  await expect(page.locator('.eco-study h2')).toHaveText('Micromus tasmaniae');
  const prey=page.locator('[data-fact=micromus-eriosoma]');
  await prey.locator('summary').click();
  await expect(prey.locator('details a').first()).toHaveAttribute('href',/^https:/);
  await prey.locator('a.eco-related').click();
  await expect(page.locator('.eco-study h2')).toHaveText('Eriosoma lanigerum');
  await page.locator('.eco-study a[href*="morphology?media="]').click();
  await expect(page.locator('.wb-meta h3')).toHaveText('Eriosoma lanigerum');
  await page.locator('.wb-eco').click();
  await expect(page.locator('.eco-study h2')).toHaveText('Eriosoma lanigerum');
  await page.locator('[data-lang=en]').click();
  await expect(page.locator('.eco-study .muted').first()).toContainText('illustrates the species');
});

test('published range and stage sequences survive offline without inventing coordinates',async ({page,context})=>{
  await page.goto('./#/ecology?taxon=inat%3A48484');
  await expect(page.locator('.eco-cycle')).toContainText('Pupa');
  await expect(page.locator('.eco-range').first()).toBeVisible();
  await page.evaluate(()=>navigator.serviceWorker.ready);
  await context.setOffline(true);
  await page.reload();
  await expect(page.locator('.eco-cycle')).toContainText('Pupa');
  await expect(page.locator('.eco-range')).not.toHaveCount(0);
  await expect(page.locator('.eco-study h2')).toHaveText('Harmonia axyridis');
  await page.goto('./#/ecology?taxon=inat%3A9999999999');
  await expect(page.locator('.ecology')).toContainText('No matching species record');
  await expect(page.locator('.eco-fact')).toHaveCount(0);
});

