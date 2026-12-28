// Run from app/ with a clean preview of the frozen build. Only collection images enter screenshots.
import {chromium,firefox,webkit,expect} from '@playwright/test';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
const [url,dir,axePath]=process.argv.slice(2);
if(!dir||new URL(url).hostname!=='127.0.0.1')throw Error('Use a local preview');
mkdirSync(dir,{recursive:true});
const result={};
for(const [engine,browserType] of Object.entries({chromium,firefox,webkit})){
  const browser=await browserType.launch();
  const mobile=engine==='webkit';
  const p=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1366,height:940},locale:'zh-CN'});
  const row=result[engine]={version:browser.version(),mobile,wallMs:[],images:[],errors:[],axe:[]};
  p.on('pageerror',e=>row.errors.push(e.message));
  const save=()=>writeFileSync(dir+'/browser.json',JSON.stringify(result,null,2)+'\n');
  async function snap(name){
    await p.evaluate(()=>document.fonts.ready);
    const path=engine+'-'+name+'.png';
    const bytes=await p.screenshot({path:dir+'/'+path,animations:'disabled'});
    row.images.push({path,sha256:createHash('sha256').update(bytes).digest('hex'),
      overflow:await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth)});
    if(axePath&&engine==='chromium'){
      await p.addScriptTag({content:readFileSync(axePath,'utf8')});
      const info=await p.evaluate(async()=>{
        const report=await window.axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}});
        return {version:window.axe.version,violations:report.violations.map(v=>[v.id,v.nodes.map(n=>n.target)]),
          incomplete:report.incomplete.map(v=>v.id)};
      });
      row.axe.push({name,...info});
    }
    save();
  }
  try{
    await p.goto(url+'#/key');
    await p.locator('[data-lang="zh-CN"]').click({timeout:3000}).catch(()=>{});
    const panel=p.locator('.scientia');
    const summary=panel.locator(':scope > summary');
    await summary.press('Enter');
    row.keyboardOpened=await panel.evaluate(d=>d.open);
    if(!row.keyboardOpened)await summary.click();
    await expect(panel.locator('input[type=file][accept*="image"]')).toBeVisible();
    await p.waitForFunction(()=>!!navigator.serviceWorker.controller);
    const file=panel.locator('input[type=file][accept*="image"]');
    const upload=async()=>{
      await panel.getByRole('button',{name:/Clear observations|清空观察/}).click();
      await expect(panel.locator('figure')).toHaveCount(0);
      const start=performance.now();
      await file.setInputFiles(resolve('public/assets/thumbs/med_777984524.webp'));
      await expect(panel.locator('figure')).toHaveCount(6);
      await panel.locator('figure img').evaluateAll(imgs=>Promise.all(imgs.map(i=>i.decode())));
      row.wallMs.push(performance.now()-start);
    };
    await upload();
    await panel.locator('figure').first().evaluate(n=>scrollBy(0,n.getBoundingClientRect().top-158));
    await snap('gallery');
    row.jsHeap=await p.evaluate(()=>performance.memory?.usedJSHeapSize??null);
    for(let i=0;i<4;i++)await upload();
    const cache=panel.locator('.save-comparison');
    await cache.click();
    await expect(cache.locator('+ p')).toHaveText(/已校验缓存|Cache verified/,{timeout:30000});
    await panel.locator('details').last().locator('summary').click();
    await panel.locator('table').evaluate(n=>scrollBy(0,n.getBoundingClientRect().top-360));
    await snap('matrix');
    await p.goto(url+'#/morphology');
    const graph=p.locator('.ontology-panel');
    await graph.locator('summary').click();
    await graph.locator('input').fill('AISM:0000059');
    await expect(graph.locator('h4')).toContainText('AISM:0000059');
    await graph.evaluate(n=>scrollBy(0,n.getBoundingClientRect().top-140));
    await snap('ontology');
    await graph.locator('summary').click();
    const plates=p.locator('.plates');
    await plates.locator('summary').click();
    const photos=plates.locator('figure img');
    await photos.last().scrollIntoViewIfNeeded();
    await photos.last().evaluate(i=>i.decode());
    await plates.locator('h3').evaluate(n=>scrollBy(0,n.getBoundingClientRect().top-148));
    await snap('specimens');
    await p.context().setOffline(true);
    await p.goto(url+'#/key');await p.reload();
    if(!await panel.evaluate(d=>d.open))await summary.click();
    await file.setInputFiles(resolve('public/assets/thumbs/med_777984524.webp'));
    await expect(panel.locator('figure')).toHaveCount(6);
    await panel.locator('figure img').evaluateAll(imgs=>Promise.all(imgs.map(i=>i.decode())));
    row.offlineLookup=true;
  }catch(e){row.errors.push(String(e).slice(0,600));process.exitCode=1;}
  finally{save();await browser.close();}
  console.log(engine,row.wallMs,row.errors,row.axe.map(v=>v.violations));
}
