// Use a disposable anonymous Chromium profile across two actual deployments.
import assert from 'node:assert/strict';
import { populatePrevious, verifyPreserved } from './upgrade-state.mjs';
import { chromium } from '@playwright/test';
import { existsSync } from 'node:fs';
const [url,profile,oldVersion,newVersion,signal]=process.argv.slice(2);
if(!signal || existsSync(profile) || existsSync(signal)) throw Error('Provide URL, fresh profile, old/new versions and fresh signal path');
const context=await chromium.launchPersistentContext(profile,{headless:true});
const page=await context.newPage();
page.setDefaultTimeout(60000);
const progress=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('ema.progress')||'{}').answered);
const keys=()=>page.evaluate(()=>caches.keys());
try {
  await page.goto(url);
  await page.waitForFunction(v=>document.querySelector('.kicker')?.textContent.includes(v),oldVersion);
  await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true));
  await page.reload({waitUntil:'networkidle'});
  await page.locator('.quizcard .opt').first().click();
  await page.locator('.feedback').waitFor();
  assert.equal(await progress(),1);
  const stored=oldVersion==='0.9.0'?await populatePrevious(page,url):null;
  const answered=stored?2:1;
  assert.equal(await progress(),answered);
  const before=await keys();
  console.log(JSON.stringify({stage:'ready',url,oldVersion,before}));
  while (!existsSync(signal)) await new Promise(done=>setTimeout(done,3000));
  await page.evaluate(async()=>{await (await navigator.serviceWorker.ready).update()});
  await page.waitForFunction(async v=>(await caches.keys()).some(k=>k.startsWith('entomarium-v'+v+'-')) &&
    !!navigator.serviceWorker.controller, newVersion);
  await page.waitForFunction(async prev=>!(await caches.keys()).some(k=>prev.includes(k)),before);
  if (oldVersion === '0.1.0') await page.reload({waitUntil:'networkidle'});
  await page.waitForFunction(v=>document.querySelector('.kicker')?.textContent.includes(v),newVersion);
  await page.waitForLoadState('networkidle');
  if(stored)await verifyPreserved(page,stored);
  assert.equal(await progress(),answered);
  await context.setOffline(true);
  await page.reload();
  await page.waitForFunction(()=>document.querySelector('.quizcard img')?.naturalWidth>0);
  assert.equal(await progress(),answered);
  if(stored)await verifyPreserved(page,stored);
  console.log(JSON.stringify({url,oldVersion,newVersion,before,after:await keys(),answered,offline:true,checked:new Date(),
    compared:stored?Object.keys(stored):['progress']}));
} finally {await context.close()}
