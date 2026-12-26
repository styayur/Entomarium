/* One atomic shell per build. Never evict another Pages project's cache. */
const VERSION = 'entomarium-v0.4.0-__BUNDLE__';
const SCOPE = self.registration.scope;
const DATA = ['manifest','taxa','media','orders','morphology','atlas','quizzes','taxonomy','practice'];
const absolute = path => new URL(path, SCOPE).href;
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(VERSION);
    const html = await (await fetch(absolute('index.html'), {cache:'reload'})).text();
    const bundles = Array.from(html.matchAll(/(?:src|href)="([^"]+\.(?:js|css))"/g), m=>absolute(m[1]));
    if (!bundles.length || bundles.some(url=>!url.startsWith(SCOPE))) throw Error('Incomplete shell');
    const required = ['index.html', 'manifest.webmanifest', 'assets/favicon.svg',
      ...DATA.map(n=>'data/'+n+'.json'), ...bundles];
    await cache.addAll(required.map(p => new Request(absolute(p),{cache:'reload'})));
    const manifest = await (await cache.match(absolute('data/manifest.json'))).json();
    if (!VERSION.startsWith('entomarium-v'+manifest.version+'-')) throw Error('Wrong data version');
    for (const name of DATA.slice(1)) {
      const file = name + '.json';
      const bytes = await (await cache.match(absolute('data/'+file))).arrayBuffer();
      const hash = await crypto.subtle.digest('SHA-256', bytes);
      const hex = Array.from(new Uint8Array(hash), b=>b.toString(16).padStart(2,'0')).join('');
      if (hex !== manifest.checksums[file]) throw Error('Data changed during install: '+file);
    }
    const rows = async name => (await cache.match(absolute('data/'+name+'.json'))).json();
    const [photos,atlas,quizzes] = await Promise.all(['media','atlas','quizzes','taxonomy','practice'].map(rows));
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
self.addEventListener('fetch', event=>{
  const req=event.request;
  if(req.method!=='GET' || !req.url.startsWith(SCOPE)) return;
  event.respondWith((async()=>{
    const cache=await caches.open(VERSION);
    const target=req.mode==='navigate' ? absolute('index.html') : req;
    // The precache requests omit Origin. Module and stylesheet requests
    // can include it. This cache only serves public static files in SCOPE.
    const stored=await cache.match(target, {ignoreVary:true});
    if(stored) return stored;
    const response=await fetch(req);
    if(response.ok && req.url.endsWith('.webp')) {
      try {
        await cache.put(req,response.clone());
        // Bound runtime photographs separately, keeping the offline sampler.
        const photos=(await cache.keys()).filter(r=>r.url.endsWith('.webp')).slice(8);
        for(const old of photos.slice(0,-92)) await cache.delete(old);
      } catch { /* A full cache must not block online viewing. */ }
    }
    return response;
  })());
});
