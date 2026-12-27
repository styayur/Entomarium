// Capture local QA only. Photographs retain the licences in ATTRIBUTIONS.json.
import {chromium,expect} from '@playwright/test';
import {preview} from 'vite';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';

const dir=process.argv[2];
// Optional local axe-core distribution. Never fetch or inject code into the deployed site.
const axe=process.argv[3] && readFileSync(process.argv[3],'utf8');
if(!dir)throw Error('Supply an empty evidence directory');
mkdirSync(dir,{recursive:false});
const server=await preview({preview:{host:'127.0.0.1',port:5317,strictPort:true}});
const browser=await chromium.launch();
const results=[],errors=[];
try{
  const page=await browser.newPage({viewport:{width:1280,height:900},locale:'zh-CN'});
  page.setDefaultTimeout(8000);
  page.on('pageerror',err=>errors.push(err.message));
  const go=path=>page.goto('http://127.0.0.1:5317/Entomarium/#/'+path);
  const at=s=>page.locator(s).first();
  const click=s=>at(s).click();
  const snap=async name=>{
    await page.evaluate(async()=>{await Promise.all([...document.images].map(i=>i.decode().catch(()=>{})));});
    const path=name+'.png';
    const bytes=await page.screenshot({path:dir+'/'+path,fullPage:true});
    const ax=await page.locator('body').ariaSnapshot();
    const labels=await page.evaluate(()=>({
      imagesWithoutAlt:document.querySelectorAll('img:not([alt])').length,
      unnamedControls:[...document.querySelectorAll('input,textarea,select,button')].filter(e=>
        e.getClientRects().length&&!e.labels?.length&&!e.innerText?.trim()&&
        !e.getAttribute('aria-label')&&!e.getAttribute('aria-labelledby')&&!e.title).length,
    }));
    results.push({path,hash:new URL(page.url()).hash,sha256:createHash('sha256').update(bytes).digest('hex'),
      labels,axLines:ax.split('\n').length,
      photos:await page.evaluate(()=>[...document.images].map(i=>i.currentSrc.split('/').at(-1)).filter(Boolean)),
      overflow:await page.evaluate(()=>Math.max(0,document.documentElement.scrollWidth-innerWidth))});
    if(axe){
      await page.evaluate(axe);
      results.at(-1).axe=await page.evaluate(async()=>{
        const res=await window.axe.run(document,{runOnly:{type:'tag',
          values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}});
        const audit = res.incomplete.flatMap(r=>r.nodes.map(n=>{
          const el=document.querySelector(n.target[0]);
          if(!el)return {selector:n.target[0],reason:'missing'};
          const style=getComputedStyle(el);
          let src=el,back,images=[];
          while(src){
            const st=getComputedStyle(src);
            if(st.backgroundImage!=='none')images.push(src.className);
            back=st.backgroundColor;
            if(back.startsWith('rgb('))break;
            src=src.parentElement;
          }
          const lum=rgb=>rgb.match(/[\d.]+/g).slice(0,3).reduce((sum,ch,i)=>{
            const n=Number(ch)/255;return sum+[.2126,.7152,.0722][i]*(n<=.04045?n/12.92:((n+.055)/1.055)**2.4);
          },0);
          const fg=lum(style.color),bg=lum(back);
          return {selector:n.target[0],reason:r.id,foreground:style.color,background:back,images,
            ratio:Math.round(100*(Math.max(fg,bg)+.05)/(Math.min(fg,bg)+.05))/100,
            text:el.innerText?.slice(0,55),underline:style.textDecorationLine,display:style.display};
        }));
        return {audit,version:res.testEngine.version,passes:res.passes.length,
          incomplete:res.incomplete.map(r=>r.id),
          samples:res.incomplete.map(r=>({id:r.id,count:r.nodes.length,
            examples:r.nodes.slice(0,3).map(n=>[n.target,n.failureSummary])})),
          violations:res.violations.map(r=>({id:r.id,impact:r.impact,url:r.helpUrl,
            targets:r.nodes.map(n=>[n.target,n.failureSummary])}))};
      });
    }
    console.log(name,results.at(-1).hash);
  };
  await go('study?media=med%3A777984524');
  await click('[data-lang="zh-CN"]');
  await click('.study-key');
  await at('.key-picker').selectOption('key.scales');
  await click('[data-answer=yes]');
  await expect(at('.key-supported')).toContainText('Lepidoptera');
  await snap('01-key');
  await go('key');
  await at('.matrix-panel > summary').focus();
  await page.keyboard.press('Enter');
  const axis=key=>at('[data-axis="'+key+'"]');
  await axis('wing').selectOption('covers');
  await axis('stage').selectOption('adult');
  const conflict=page.locator('.matrix-output details').filter({hasText:'Orthoptera'});
  await conflict.locator('summary').click();
  await expect(conflict.locator('summary')).toContainText('冲突');
  await snap('10-matrix');
  await axis('stage').selectOption('immature');
  await expect(at('.matrix-status')).toContainText('无法可靠鉴定');
  await snap('11-stop');
  await axis('stage').selectOption('adult');
  await axis('wing').selectOption('');
  await axis('surface').selectOption('scales');
  await axis('mouth').selectOption('sponge');
  await expect(page.locator('.matrix-contrast section')).toHaveCount(2);
  await snap('13-contrast');
  await click('.matrix-output button');
  await expect(axis('pairs')).toBeFocused();
  await go('practice?kind=custom&topic=evidence');
  await click('.session-start');
  await click('.learn-options button');
  await expect(at('.learn-feedback')).toContainText('核过的结构');
  await snap('12-evidence-exercise');
  await go('progress');
  page.once('dialog',d=>d.accept());
  await click('[data-study=clear]');
  await expect(at('[data-total=attempts]')).toHaveText('0 / 0');
  await go('morphology?media=med%3A777984524');
  await click('.lens-pin');
  await click('.wb-detail summary');
  await expect(at('.wb-detail a')).toHaveAttribute('href',/^https:/);
  await snap('02-evidence');
  await go('ontogeny?taxon=inat:48484');
  await click('[data-stage=larva]');
  await at('.learn-head + p + .learn-head select').selectOption('life.harmonia.pupa');
  await expect(page.locator('.cycle-view')).toHaveCount(2);
  await snap('03-cycle');
  await go('ecology?taxon=inat:207583');
  await click('.region:enabled');
  await expect(at('.region-detail')).toContainText('Miomantis caffra');
  await snap('04-distribution');
  await click('.eco-related');
  await expect(at('.eco-study')).toContainText('Orthodera novaezealandiae');
  await go('phylogeny');
  await at('.evo-search input').fill('Holometabola');
  await click('[data-branch=Holometabola]');
  await expect(at('.evo-note h2')).toContainText('Holometabola');
  await snap('05-phylogeny');
  await click('.evo-links a[href*="practice"]');
  await click('.session-start');
  await expect(at('.learn-prompt')).toBeVisible();
  await snap('06-practice');
  await go('practice');
  const media=await (await page.request.get('http://127.0.0.1:5317/Entomarium/data/media.json')).json();
  await expect(at('.learn-choice')).toBeVisible();
  const src=await at('.learn-view img').getAttribute('src');
  const photo=media.find(m=>src.includes('med_'+m.source_photo_id+'.webp'));
  await click('.learn-choice:not([data-choice="'+photo.order+'"])');
  await expect(at('.learn-feedback h3')).toHaveAttribute('data-correct','false');
  await snap('07-feedback');
  await click('.learn-tabs a[href*="review"]');
  await click('[data-choice="'+photo.order+'"]');
  await expect(at('.learn-feedback h3')).toHaveAttribute('data-correct','true');
  await go('progress');
  const download=page.waitForEvent('download');
  await click('[data-study=export]');
  const file=await (await download).path();
  page.on('dialog',d=>d.accept());
  await click('[data-study=clear]');
  await expect(at('[data-total=attempts]')).toHaveText('0 / 0');
  const chooser=page.waitForEvent('filechooser');
  await click('[data-study=import]');
  await (await chooser).setFiles(file);
  await expect(at('[data-total=attempts]')).toHaveText('1 / 2');
  await page.reload();
  await expect(at('[data-total=attempts]')).toHaveText('1 / 2');
  await snap('08-restored');
  await page.setViewportSize({width:390,height:844});
  await go('ontogeny?observations=inat%3A292160');
  await expect(page.locator('.cycle-view')).toHaveCount(2);
  await snap('09-mobile');
  expect(errors).toEqual([]);
  expect(results.every(r=>r.overflow<=1)).toBeTruthy();
  if(axe)expect(results.flatMap(r=>r.axe.violations)).toEqual([]);
}catch(e){errors.push(String(e));throw e;}
finally{
  writeFileSync(dir+'/walk.json',JSON.stringify({browser:browser.version(),results,errors},null,2));
  await browser.close();await server.close();
}
