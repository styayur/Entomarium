import { defineConfig } from 'vitest/config';
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';

// GitHub Pages project site path. Override with VITE_BASE=/ for a domain root.
const base = process.env.VITE_BASE || '/Entomarium/';
let output = 'dist';

export default defineConfig({
  base,
  define: { 'import.meta.env.VITE_RELEASE_VERSION': JSON.stringify(JSON.parse(readFileSync('package.json','utf8')).version) },
  plugins: [{
    name: 'version-offline-shell',
    apply: 'build',
    configResolved(config) { output=resolve(config.root,config.build.outDir); },
    transformIndexHtml() {
      // Only reviewed, annotated photographs are eligible. Inline numeric IDs
      // let the browser start a single responsive image while the app downloads.
      const load = (name:string)=>JSON.parse(readFileSync('public/data/'+name+'.json','utf8'));
      const annotated = new Set(load('atlas').hotspots.map((h:{media_id:string})=>h.media_id));
      const eligible = new Set(load('quizzes').filter((q:{mode:string})=>q.mode==='taxonomy')
        .map((q:{media_ids:string[]})=>q.media_ids[0]));
      type View = {media_id:string;image:{width:number;height:number}};
      const shots = load('media').filter((m:View)=>eligible.has(m.media_id)&&annotated.has(m.media_id))
        .map((m:View)=>[Number(m.media_id.slice(4)),m.image.width,m.image.height]);
      const data = ['manifest',...Object.keys(load('manifest').checksums).filter(name=>!['practice.json','ecology.json','geography.json'].includes(name)).map(name=>name.slice(0,-5))];
      const js = `if(navigator.onLine && (!location.hash || location.hash==='#/home')){
        const pool=${JSON.stringify(shots)};
        if(pool.length) {
          const [id,w,h]=pool[Math.floor(Math.random()*pool.length)];
          document.documentElement.dataset.first='med:'+id;
          const img=new Image(), tail='med_'+id+'.webp';
          img.fetchPriority='high';
          img.sizes='(max-width: 650px) 88vw, 520px';
          if (w>420) img.srcset='./assets/thumbs/'+tail+' '+Math.round(420*w/Math.max(w,h))+'w, ./assets/full/'+tail+' '+w+'w';
          img.src='./assets/thumbs/'+tail;
        }
      }`;
      return [
        {tag:'script',children:js},
        ...data.map(name=>({tag:'link',attrs:{rel:'preload',as:'fetch',crossorigin:'anonymous',href:'./data/'+name+'.json'}})),
      ];
    },
    closeBundle() {
      const digest = createHash('sha256').update(readFileSync(resolve(output,'index.html')))
        .update(readFileSync(resolve(output,'data/manifest.json'))).digest('hex').slice(0,16);
      writeFileSync(resolve(output,'sw.js'), readFileSync('public/sw.js','utf8').replace('__BUNDLE__',digest));
    },
  }],
  publicDir: 'public',
  worker: {format:'es'},
  build: {
    outDir: 'dist',
    assetsInlineLimit: 2048,
    chunkSizeWarningLimit: 900,
    target: 'es2022',
  },
  server: { port: 5173, host: '127.0.0.1' },
  preview: { port: 4173, host: '127.0.0.1' },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['tests/setup.ts'],
    include: ['tests/unit/**/*.test.ts', 'src/**/*.test.ts'],
  },
});
