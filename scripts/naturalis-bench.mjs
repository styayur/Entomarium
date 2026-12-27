// Local microbenchmark. Synthetic repeats are confined to timing, never catalogue counts.
import { readFileSync } from 'node:fs';
import { performance } from 'node:perf_hooks';
import { gzipSync } from 'node:zlib';
const data = file=>JSON.parse(readFileSync(new URL('../app/public/data/'+file+'.json',import.meta.url)));
const media=data('media'), atlas=data('atlas'), taxonomy=data('taxonomy');
const taxon=new Map(taxonomy.nodes.map(r=>[r.id,r]));
const names=new Map(data('taxa').map(t=>[t.taxon_id,t.name_evidence?.map(n=>n.zh)??[]]));
const text=m=>[...names.get(m.taxon_id),m.species,m.family,m.common_zh,m.common_en,m.order,m.order_zh,
  ...taxon.get(m.taxon_id).synonyms].join(' ').toLowerCase();
const queries=['a','cephrenes','pamphila','瓢','dragonfly','蟋','vanessa','zygentoma','hemiptera','unknown'];
function measure(n){
  const rows=Array.from({length:n},(_,i)=>i<media.length?media[i]:
    {...media[i%media.length],media_id:'synthetic:'+i});
  const start=performance.now(), index=new Map(rows.map(m=>[m.media_id,text(m)]));
  const init=performance.now()-start;
  function run(convert){
    const times=[];
    let counts;
    for(let i=0;i<7;i++){
      const then=performance.now();
      counts=queries.map(q=>rows.filter(m=>convert(m).includes(q)).length);
      times.push(performance.now()-then);
    }
    return {medianMs:times.sort((a,b)=>a-b)[3],counts};
  }
  const scan=run(text), cached=run(m=>index.get(m.media_id));
  if(JSON.stringify(scan.counts)!==JSON.stringify(cached.counts))throw Error('search mismatch');
  return {n,uniqueKeys:index.size,synthetic:Math.max(0,n-media.length),initMs:init,scan,cached};
}
const photos=media.filter(m=>taxonomy.imageObservations?.[m.media_id]?.view!=='trace'&&m.life_stage && m.annotation_source && ['cc0','cc-by'].includes(m.observation_license)
  && m.identification_confidence==='research_grade' && taxon.get(m.taxon_id).rank==='species');
const species=new Map();
for(const m of photos){
  const stages=species.get(m.taxon_id)??new Set();
  stages.add(m.life_stage);species.set(m.taxon_id,stages);
}
const geo=data('geography');
const jsonld=readFileSync(new URL('../app/public/api/v1/occurrences.jsonld',import.meta.url));
const matrix=atlas.key.map(q=>({trait:q.trait_id,positive:1,negative:0,unknown:atlas.key.length-1}));
const p=1/atlas.key.length;
const binaryEntropy=-p*Math.log2(p)-(1-p)*Math.log2(1-p);
console.log(JSON.stringify({node:process.version,queries,search:[measure(media.length),measure(3000),measure(10000)],
  eligibility:{photos:photos.length,observations:new Set(photos.map(m=>m.source_record_id)).size,species:species.size,
    multipleStages:[...species.values()].filter(s=>s.size>1).length,lifeHistories:data('ecology').ontogeny.cycles.length},
  matrix,entropyIfExclusive:binaryEntropy,geography:{records:geo.observations.length,coordinates:geo.observations.filter(o=>'latitude' in o||'longitude' in o).length,
    rawJSONLD:jsonld.length,gzipJSONLD:gzipSync(jsonld).length}},null,2));
