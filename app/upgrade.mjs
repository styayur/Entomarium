// Exercise an actual upgrade with two independently built dist directories.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve, sep, extname } from 'node:path';
import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { populatePrevious, verifyPreserved } from './upgrade-state.mjs';

const previous = resolve(process.argv[2]);
const current = resolve('dist');
const base = '/Entomarium/';
let root = previous;
const types={'.html':'text/html','.json':'application/json','.js':'text/javascript',
  '.css':'text/css','.svg':'image/svg+xml','.webmanifest':'application/manifest+json','.webp':'image/webp'};
const server = createServer(async (request,response)=>{
  const pathname=new URL(request.url,'http://localhost').pathname;
  const file = resolve(root, pathname.slice(base.length)||'index.html');
  if (!pathname.startsWith(base)||!file.startsWith(root+sep)) {response.writeHead(404).end();return;}
  try {
    const contents = await readFile(file);
    response.writeHead(200,{'Content-Type':types[extname(file)]||'application/octet-stream',
      'Cache-Control':'no-cache','Vary':'Origin'}).end(contents);
  } catch { response.writeHead(404).end(); }
});
await new Promise(done=>server.listen(0,'127.0.0.1',done));
const browser=await chromium.launch();
try {
  const page=await browser.newPage();
  const url='http://127.0.0.1:'+server.address().port+base;
  const version=async path=>JSON.parse(await readFile(resolve(path,'data/manifest.json'))).version;
  const oldVersion=await version(previous), newVersion=await version(current);
  assert.notEqual(oldVersion,newVersion);
  await page.goto(url);
  await page.waitForFunction(v=>document.querySelector('.kicker')?.textContent.includes(v),oldVersion);
  await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true));
  await page.reload({waitUntil:'networkidle'});
  await page.locator('.quizcard .opt').first().click();
  await page.locator('.feedback').waitFor();
  const progress=()=>page.evaluate(()=>localStorage.getItem('ema.progress'));
  assert.equal(JSON.parse(await progress()).answered,1);
  const stored=['0.9.0','0.15.0'].includes(oldVersion)?await populatePrevious(page,url):null;
  const original=await progress();
  assert.equal(JSON.parse(original).answered,stored?2:1);
  root=current;
  await page.evaluate(async()=>{
    const registration=await navigator.serviceWorker.ready;
    const activated=new Promise(done=>navigator.serviceWorker.addEventListener('controllerchange',()=>done(true),{once:true}));
    await registration.update();
    return activated;
  });
  // The first worker did not reload on controllerchange. Later versions do.
  if (oldVersion === '0.1.0') await page.reload({waitUntil:'networkidle'});
  await page.waitForFunction(v=>document.querySelector('.kicker')?.textContent.includes(v),newVersion);
  await page.waitForLoadState('networkidle');
  assert.equal(await progress(),original);
  if(stored)await verifyPreserved(page,stored);
  const keys=await page.evaluate(()=>caches.keys());
  assert(keys.every(k=>!k.startsWith('entomarium-v'+oldVersion)));
  await page.context().setOffline(true);
  await page.reload();
  await page.waitForFunction(()=>document.querySelector('.quizcard img')?.naturalWidth>0);
  assert.equal(await progress(),original);
  if(stored)await verifyPreserved(page,stored);
  console.log(JSON.stringify({oldVersion,newVersion,keys,progressPreserved:true,offlineReload:true,
    compared:stored?Object.keys(stored):['progress']}));
} finally {
  await browser.close();
  server.close();
}
