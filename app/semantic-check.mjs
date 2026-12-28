// Use an already downloaded, digest-locked model. No access to third-party hosts.
import {chromium,firefox,webkit,expect} from '@playwright/test';
import {resolve} from 'node:path';
import {writeFileSync} from 'node:fs';
const [url,model,log]=process.argv.slice(2);
if(new URL(url).hostname!=='127.0.0.1')throw Error('Local preview only');
const result={};
for(const [engine,type] of Object.entries({chromium,firefox,webkit})){
  const browser=await type.launch();
  const p=await browser.newPage({locale:'en'});
  const row=result[engine]={version:browser.version(),wallMs:[],requests:[],errors:[]};
  const remote=[];
  p.on('request',req=>{
    const u=new URL(req.url());
    if(u.origin!==new URL(url).origin||req.method()!=='GET')remote.push(u.hostname);
    if(/semantic|wasm/.test(u.pathname))row.requests.push(u.pathname);
  });
  p.on('pageerror',e=>row.errors.push(e.message));
  p.on('console',e=>{if(e.type()==='error')row.errors.push(e.text().slice(0,200));});
  try{
    await p.goto(url+'#/key');
    await p.waitForFunction(()=>!!navigator.serviceWorker.controller);
    const panel=p.locator('.scientia');
    const input=panel.locator('input[accept=".onnx"]'),photo=panel.locator('input[accept*="image"]');
    const status=panel.locator('[role=status]').first();
    async function open(){
      await panel.locator(':scope > summary').click();
      await panel.getByText(/Optional DINOv2/).click();
    }
    await open();
    expect(row.requests).toEqual([]);
    const subject=resolve('public/assets/thumbs/med_777984524.webp');
    await input.setInputFiles({name:'invalid.onnx',mimeType:'application/octet-stream',buffer:Buffer.alloc(24451943)});
    await photo.setInputFiles(subject);
    await expect(status).toContainText('Semantic search failed');
    expect(row.requests).toEqual([]);
    row.invalidRefused=true;
    for(const mode of ['cold','warm','offline']){
      if(mode==='offline'){
        await p.context().setOffline(true);
        await p.reload();
        await open();
      }
      await panel.getByRole('button',{name:/Clear observations/}).click();
      await expect(panel.locator('figure')).toHaveCount(0);
      await input.setInputFiles(resolve(model));
      const start=performance.now();
      await photo.setInputFiles(subject);
      await expect(status).toContainText(/DINOv2 Small|Semantic search failed/,{timeout:70000});
      await expect(status).toContainText('DINOv2 Small');
      await expect(panel.locator('figure')).toHaveCount(6);
      await panel.locator('figure img').evaluateAll(imgs=>Promise.all(imgs.map(img=>img.decode())));
      row.wallMs.push(performance.now()-start);
      if(mode==='warm'){
        const save=panel.locator('.save-comparison');
        await save.click();
        await expect(save.locator('+ p')).toHaveText(/Cache verified/,{timeout:30000});
      }
    }
    expect(remote).toEqual([]);
    expect(row.errors).toEqual([]);
    row.offline=true;
  }catch(e){row.errors.push(String(e).slice(0,500));process.exitCode=1;}
  finally{writeFileSync(log,JSON.stringify(result,null,2)+'\n');await browser.close();}
  console.log(engine,row.wallMs,row.errors);
}
