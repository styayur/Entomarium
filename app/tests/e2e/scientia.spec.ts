import {test,expect} from '@playwright/test';
import {resolve} from 'node:path';
test('inspect every adult contrast and follow paired evidence',async({page},info)=>{
  await page.goto('./#/key');
  const panel=page.locator('details.scientia');
  await panel.locator(':scope > summary').click();
  await panel.getByText('Compare adult structures').click();
  const choices=panel.getByLabel('Comparison pair');
  await expect(choices.locator('option')).toHaveCount(16);
  for(let index=15;index>=0;index--){
    await choices.selectOption({index});
    await expect(panel.locator('figure')).toHaveCount(2);
    await expect(panel.locator('table')).toBeVisible();
  }
  await panel.locator('figure img').evaluateAll(async imgs=>Promise.all(imgs.map(i=>(i as HTMLImageElement).decode())));
  expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1);
  await panel.locator('table').screenshot({path:info.outputPath('pair.png')});
  await panel.getByText('Open marked details side by side').click();
  await expect(page).toHaveURL(/withTrait=hemelytra/);
});

test('local photo, scoped identification and reversible refusal',async({page},info)=>{
  const requests:string[]=[];
  page.on('request',r=>requests.push(r.method()+' '+r.url()));
  await page.goto('./#/key');
  const panel=page.locator('details.scientia');
  await panel.locator(':scope > summary').click();
  const start=requests.length;
  await panel.locator('input[type=file][accept*="image"]').setInputFiles(resolve('public/assets/thumbs/med_777984524.webp'));
  await expect(panel.locator('figure')).toHaveCount(6);
  const origin=new URL(page.url()).origin;
  // Chromium reports the local blob URL for the decoder as a request too.
  expect(requests.slice(start).filter(r=>!r.startsWith('GET '+origin+'/')&&!r.startsWith('GET blob:'+origin+'/'))).toEqual([]);
  expect(requests.slice(start).some(r=>r.includes('visual.bin'))).toBe(true);
  await panel.getByLabel('Subject').selectOption('single');
  await panel.getByLabel('Stage',{exact:false}).first().selectOption('adult');
  await panel.getByText('Record visible structures',{exact:false}).click();
  await panel.getByLabel('Forewing structure').selectOption('wing:covers');
  const mouth=panel.getByLabel('Mouthparts').filter({has:page.locator('option[value="mouth:chew"]')});
  await mouth.selectOption('mouth:chew');
  await expect(panel.locator('[role=status]').last()).toContainText('Conflict');
  await panel.getByLabel('Forewing structure').selectOption('');
  await mouth.selectOption('');
  await panel.getByLabel('Wing surface').selectOption('surface:scales');
  await panel.getByLabel('Developed flight wings').selectOption('pairs:two');
  await expect(panel.locator('[role=status]').last()).toContainText('Lepidoptera');
  await panel.getByText('Record visible structures',{exact:false}).click();
  await expect(panel.locator('section')).toContainText('Lepidoptera');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1);
  await page.evaluate(()=>scrollTo(0,0));
  await page.screenshot({path:info.outputPath('visual-search.png'),fullPage:true});
  await panel.getByLabel('Subject').selectOption('other');
  await expect(panel.locator('figure')).toHaveCount(0);
  await expect(panel.locator('[role=status]').last()).toContainText('paused');
  await panel.getByRole('button',{name:/Clear observations/}).click();
  await expect(panel.locator('canvas')).toBeHidden();
  await expect(panel.locator('.matrix-history button')).toHaveCount(0);
});
test('anatomy traversal and attributed, zoomable Commons plates',async({page},info)=>{
  await page.goto('./#/morphology');
  const graph=page.locator('.ontology-panel');
  await graph.locator('summary').click();
  await graph.locator('input').fill('AISM:0000059');
  await expect(graph.locator('h4')).toContainText('pronotum',{ignoreCase:true});
  await expect(graph).toContainText('related-term');
  await graph.locator('summary').click();
  const plates=page.locator('.plates');
  await plates.locator('summary').click();
  const detail=plates.locator('.plate-detail').first();
  await detail.click();
  await expect(detail).toHaveAttribute('aria-pressed','true');
  await expect(plates.getByText('CC BY 4.0')).toHaveCount(13);
  await expect(plates.getByText('NHMUK015054527')).toHaveCount(3);
  const windows=await plates.locator('.plate-detail:not(.whole) img').evaluateAll(images=>
    images.every(img=>!!(img as HTMLImageElement).style.top&&!!(img as HTMLImageElement).style.left));
  expect(windows).toBe(true);
  await detail.locator('img').evaluate((img:HTMLImageElement)=>img.decode());
  await page.evaluate(()=>scrollTo(0,0));
  await page.screenshot({path:info.outputPath('plates.png'),fullPage:true});
});

test('compare adult family evidence, recheck conflicts and clear the record',async({page},info)=>{
  await page.goto('./#/key');
  const panel=page.locator('details.scientia');
  await panel.locator(':scope > summary').press('Enter');
  await panel.getByLabel('Subject').selectOption('single');
  await panel.getByLabel('Stage').first().selectOption('adult');
  await panel.getByText('Compare family traits',{exact:false}).click();
  const search=panel.getByLabel('Find a family or structure');
  await search.fill('Alydidae');
  await panel.getByText('Measurements or ranges').click();
  await panel.getByRole('textbox',{name:/Antennomeres$/}).fill('4');
  await panel.getByRole('textbox',{name:/Pronotum .*head width$/}).fill('1.8–1.9');
  await search.focus();
  const row=panel.locator('#family-Alydidae');
  await expect(row.locator('summary')).toContainText('2/4');
  await row.locator('summary').click();
  await row.getByLabel('Ocelli present').selectOption('confirmed');
  await expect(row.locator('summary')).toContainText('3/4');
  await expect(panel.locator('[role=status]').last()).toContainText('Insufficient');
  await row.scrollIntoViewIfNeeded();
  await page.screenshot({path:info.outputPath('family-check.png')});
  await row.getByLabel('Ocelli present').selectOption('contradiction');
  await expect(panel.locator('[role=status]').last()).toContainText('Conflicting');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1);
  await panel.getByRole('button',{name:/Clear observations/}).click();
  await panel.getByLabel('Stage').first().selectOption('adult');
  await expect(search).toHaveValue('');
  await expect(row.locator('summary')).toContainText('0/4');
});

test('requires an explicit specimen grouping and discards mixed observation files',async({page})=>{
  await page.goto('./#/key');
  const panel=page.locator('details.scientia');
  await panel.locator(':scope > summary').click();
  const upload=panel.locator('input[accept*="image"]');
  const confirm=panel.getByRole('button',{name:/Confirm different views/});
  await upload.setInputFiles(['','-1'].map(x=>resolve('public/plates/nhm-3993977794'+x+'.webp')));
  await expect(panel.locator('figure')).toHaveCount(0);
  await confirm.click();
  await expect(panel.locator('figure')).toHaveCount(6);
  await expect(panel.locator('canvas')).toHaveCount(2);
  await upload.setInputFiles(['777984524','777993806'].map(x=>resolve('public/assets/thumbs/med_'+x+'.webp')));
  await confirm.click();
  await expect(panel.locator('[role=status]').first()).toContainText('different gallery observations');
  await expect(panel.locator('figure')).toHaveCount(0);
});
