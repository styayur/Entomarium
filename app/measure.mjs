// Chromium lab sample. Each run uses a fresh profile and an actual click + search.
// The max Event Timing duration is a small-sample INP proxy, never field data.
import { chromium } from '@playwright/test';
import { writeFile } from 'node:fs/promises';
import { platform, release, cpus } from 'node:os';

const [url, file] = process.argv.slice(2);
if (!url || !file) throw Error('node measure.mjs <preview or production URL> <report.json>');
const browser = await chromium.launch();
const report = { lab: true, url, browser: browser.version(), os: platform() + ' ' + release(),
  cpu: cpus()[0].model, viewport: process.env.MEASURE_MOBILE === '1' ? { width: 390, height: 844 } : { width: 1280, height: 800 }, network: 'unthrottled',
  samples: [] };
try {
  for (let run=0; run<3; run++) {
    const page = await browser.newPage({viewport:report.viewport});
    await page.addInitScript(() => {
      window.metrics = { lcp: null, cls: 0, maxInteraction: null };
      let start=0, last=0, score=0;
      for (const type of ['largest-contentful-paint','layout-shift','event']) {
        new PerformanceObserver(list => {
          for (const e of list.getEntries()) {
            if (type === 'largest-contentful-paint') window.metrics.lcp = e.startTime;
            if (type === 'layout-shift' && !e.hadRecentInput) {
              if (e.startTime-last>1000 || e.startTime-start>5000) { start=e.startTime; score=0; }
              last=e.startTime;
              score+=e.value;
              window.metrics.cls=Math.max(window.metrics.cls,score);
            }
            if (e.interactionId) window.metrics.maxInteraction=Math.max(window.metrics.maxInteraction??0,e.duration);
          }
        }).observe({type,buffered:true,durationThreshold:16});
      }
    });
    await page.goto(url);
    await page.locator('.quizcard img').first().evaluate(img=>img.decode());
    const ready=await page.evaluate(()=>performance.now());
    await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true));
    await page.waitForLoadState('networkidle');
    const initial=await page.evaluate(()=>{
      const entries=performance.getEntriesByType('resource');
      return { version: document.querySelector('.kicker')?.textContent,
        navigationLoad:performance.getEntriesByType('navigation')[0].loadEventEnd,
        transfer:entries.reduce((a,e)=>a+e.transferSize,performance.getEntriesByType('navigation')[0].transferSize),
        jsDecoded:entries.filter(e=>e.name.endsWith('.js')).reduce((a,e)=>a+e.decodedBodySize,0) };
    });
    await page.locator('[data-route="collection"]').click();
    await page.locator('.tile').first().waitFor();
    const search = await page.locator('input[type=search]').first().evaluate(async input=>{
      const values=[];
      for(const q of ['Apis','Lepidoptera','']) {
        const t=performance.now();
        input.value=q; input.dispatchEvent(new Event('input',{bubbles:true}));
        await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
        values.push({q,ms:performance.now()-t,tiles:document.querySelectorAll('.tile').length});
      }
      return values;
    });
    await page.waitForTimeout(700);
    const final = await page.evaluate(async()=>{
      let offlineBytes=0;
      for(const name of await caches.keys()) {
        const cache=await caches.open(name);
        for(const response of await cache.matchAll()) offlineBytes+=(await response.blob()).size;
      }
      return {...window.metrics,heap:performance.memory?.usedJSHeapSize,offlineBytes};
    });
    if (!run) await page.screenshot({path:file+'.png'});
    const started=await page.evaluate(()=>performance.now());
    let batches=0;
    const more=page.locator('.grid-end button');
    while(await more.count()){
      await more.click();
      if(++batches>100)throw Error('collection did not finish');
    }
    const last=page.locator('.tile img').last();
    await last.scrollIntoViewIfNeeded();
    await page.waitForFunction(()=>document.querySelector('.tile:last-of-type img')?.getAttribute('src') ||
      Array.from(document.querySelectorAll('.tile img')).at(-1)?.getAttribute('src'));
    await last.evaluate(img=>img.decode());
    const browse=await page.evaluate(start=>({
      elapsed:performance.now()-start,tiles:document.querySelectorAll('.tile').length,
      loaded:document.querySelectorAll('.tile img[src]').length,heap:performance.memory?.usedJSHeapSize,
    }),started);
    if(!browse.tiles||browse.tiles!==await page.evaluate(async()=>(
        await (await fetch('./data/manifest.json')).json()).counts.media))throw Error('Incomplete catalogue');
    report.samples.push({...initial,ready,search,...final,browse:{...browse,batches}});
    await page.context().close();
  }
  console.log(report);
  await writeFile(file,JSON.stringify(report,null,2)+'\n');
  if(report.samples.some(s=>s.lcp===null || s.lcp>2500 || s.cls>0.1 || s.maxInteraction>200)) process.exitCode=1;
} finally { await browser.close(); }
