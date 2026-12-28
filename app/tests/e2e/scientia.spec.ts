import {test,expect} from '@playwright/test';
import {resolve} from 'node:path';
test('inspect every adult contrast and follow paired evidence',async({page},info)=>{
  await page.goto('./#/key');
  const panel=page.locator('details.scientia');
  await panel.locator(':scope > summary').click();
  await panel.getByText('Compare adult structures',{exact:true}).click();
  const choices=panel.getByLabel('Comparison pair');
  await expect(choices.locator('option')).toHaveCount(16);
  for(let index=15;index>=0;index--){
    await choices.selectOption({index});
    await expect(panel.locator('figure')).toHaveCount(2);
    await expect(panel.locator('table')).toBeVisible();
  }
  await panel.locator('figure img').evaluateAll(async imgs=>Promise.all(imgs.map(i=>(i as HTMLImageElement).decode())));
  expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1);
  await panel.locator('table').scrollIntoViewIfNeeded();
  await page.screenshot({path:info.outputPath('pair.png')});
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
  await panel.locator('input[type=file]').setInputFiles(resolve('public/assets/thumbs/med_777984524.webp'));
  await expect(panel.locator('figure')).toHaveCount(6);
  const origin=new URL(page.url()).origin;
  // Chromium reports the local blob URL for the decoder as a request too.
  expect(requests.slice(start).filter(r=>!r.startsWith('GET '+origin+'/')&&!r.startsWith('GET blob:'+origin+'/'))).toEqual([]);
  expect(requests.slice(start).some(r=>r.includes('visual.bin'))).toBe(true);
  await panel.getByLabel('Subject').selectOption('single');
  await panel.getByLabel('Stage',{exact:false}).first().selectOption('adult');
  await panel.getByText('Record visible structures',{exact:false}).click();
  await panel.getByLabel('Forewing structure').selectOption('wing:covers');
  await panel.getByLabel('Mouthparts').selectOption('mouth:chew');
  await expect(panel.locator('[role=status]').last()).toContainText('Conflict');
  await panel.getByLabel('Forewing structure').selectOption('');
  await panel.getByLabel('Mouthparts').selectOption('');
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
  aw