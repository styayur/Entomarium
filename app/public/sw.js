/* One atomic shell per build. Never evict another Pages project's cache. */
const VERSION = 'entomarium-v0.20.0-dev.1-__BUNDLE__';
const SCOPE = self.registration.scope;
const DATA = ['manifest','taxa','media','orders','morphology','atlas','quizzes','taxonomy','practice','ecology','geography'];
const absolute = path => new URL(path, SCOPE).href;
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(VERSION);
    const html = await (await fetch(absolute('index.html'), {cache:'reload'})).text();
    const bundles = Array.from(html.matchAll(/(?:src|href)="([^"]+\.(?:js|css))"/g), m=>absolute(m[1]));
    if (!bundles.length || bundles.some(url=>!url.startsWith(SCOPE))) throw Error('Incomplete shell');
    const required = ['index.html', 'manifest.webmanifest', 'assets/favicon.svg','onnx-notices.txt',
      'api/v1/graph.json','api/v1/phylogeny.json', ...DATA.map(n=>'data/'+n+'.json'), ...bundles];
    await cache.addAll(required.map(p => new Request(absolute(p),{cache:'reload'})));
    const manifest = await (await cache.match(absolute('data/manifest.json'))).json();
    if (!VERSION.startsWith('entomarium-v'+manifest.version+'-')) throw Error('Wrong data version');
    const requiredHashes = DATA.slice(1).map(name=>['data/'+name+'.json',manifest.checksums[name+'.json']]);
    for (const file of ['graph.json','phylogeny.json']) requiredHashes.push(['api/v1/'+file,manifest.api.checksums[file]]);
    for (const [file,expected] of requiredHashes) {
      const bytes = await (await cache.match(absolute(file))).arrayBuffer();
      const hash = await crypto.subtle.digest('SHA-256', bytes);
      const hex = Array.from(new Uint8Array(hash), b=>b.toString(16).padStart(2,'0')).join('');
      if (hex !== expected) throw Error('Data changed during install: '+file);
    }
    const rows = async name => (await cache.match(absolute('data/'+name+'.json'))).json();
    const [photos,atlas,quizzes] = await Promise.all(['media','atlas','quizzes'].map(rows));
    const eligible = new Set(quizzes.filter(q=>q.mode==='taxonomy').flatMap(q=>q.media_ids));
    const marked = new Set(atlas.hotspots.map(h=>h.media_id));
    const sampler = photos.filter(m=>eligible.has(m.media_id) && marked.has(m.media_id)).slice(0,2);
    const pair = quizzes.find(q=>q.mode==='comparison')?.confusable_group;
    const group = new Set(quizzes.filter(q=>q.mode==='comparison' && q.confusable_group===pair).flatMap(q=>q.media_ids));
    for (const side of ['left','right']) {
      const m = photos.find(m=>group.has(m.media_id) && m.pair_side===side);
      if (!m) throw Error('Missing offline comparison');
      sampler.push(m);
    }
    await cache.addAll(sampler.flatMap(m=>[absolute(m.files.full_webp),absolute(m.files.thumb_webp)]));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async()=>{
    for(const key of await caches.keys()) {
      if(key.startsWith('entomarium-v') && key!==VERSION) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});
// A gallery scroll can start dozens of requests. Return the network response
// immediately, then commit clones in order without listing the cache per photo.
let writes = Promise.resolve();
let runtime;
async function savePhoto(cache, req, response) {
  if (!runtime) {
    const photos=(await cache.keys()).filter(r=>r.url.endsWith('.webp')).slice(8);
    runtime = new Set(photos.map(r=>r.url));
  }
  await cache.put(req, response);
  runtime.add(req.url);
  while(runtime.size > 92) {
    const old=runtime.values().next().value;
    await cache.delete(old);
    runtime.delete(old);
  }
}
self.addEventListener('fetch', event=>{
  const req=event.request;
  if(req.method!=='GET' || !req.url.startsWith(SCOPE)) return;
  const target=req.mode==='navigate' && req.url!==absolute('onnx-notices.txt') ? absolute('index.html') : req;
  const result=(async()=>{
    const cache=await caches.open(VERSION);
    const stored=await cache.match(target, {ignoreVary:true});
    if(stored) return {response:stored};
    const response=await fetch(req);
    if(response.ok && (req.url===absolute('visual.bin') || req.url===absolute('semantic.bin') ||
        /^assets\/(?:semantic\.worker|ort-wasm-simd-threaded)-[a-zA-Z0-9_-]+\.(?:js|wasm)$/.test(req.url.slice(SCOPE.length)) ||
        /^assets\/knowledge-[a-zA-Z0-9_-]+\.json$/.test(req.url.slice(SCOPE.length)))) {
      const copy=response.clone();
      return {response,pending:cache.put(req,copy).catch(()=>{})};
    }
    if(response.ok && req.url.endsWith('.webp')) {
      const copy=response.clone();
      writes=writes.then(()=>savePhoto(cache,req,copy)).catch(()=>{ runtime=undefined; });
      return {response, pending:writes};
    }
    return {response};
  })();
  event.respondWith(result.then(r=>r.response));
  event.waitUntil(result.then(r=>r.pending,()=>{}));
});
