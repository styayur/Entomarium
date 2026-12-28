// Development experiment only. One query per indexed species with another encounter.
// The query and all images from its observation are removed from the search space.
import {readFileSync} from 'node:fs';
import {dimensions,similarity} from '../app/src/core/vision.ts';
const read=f=>JSON.parse(readFileSync(f));
const ids=read('data/morphology/visual-index.json').keys;
const bytes=readFileSync('app/public/visual.bin');
const media=new Map(read('app/public/data/media.json').map(m=>[m.media_id,m]));
const gallery=ids.map((id,i)=>({...media.get(id),v:bytes.subarray(i*dimensions,(i+1)*dimensions)}));
const groups=Object.values(Object.groupBy(gallery,m=>m.taxon_id));
const queries=groups.filter(g=>new Set(g.map(m=>m.source_record_id)).size>1).map(g=>g[0]);
const ranks=['order','family','species'];
const runs={};
for(const mode of ['colour','gradient','combined']){
  const counts=Object.fromEntries(ranks.map(r=>[r,[0,0,0]]));
  const start=performance.now();
  const vectors=gallery.map(m=>{
    const v=Uint8Array.from(m.v);
    if(mode==='colour')v.fill(0,64);
    if(mode==='gradient')v.fill(0,0,64);
    return v;
  });
  for(const q of queries){
    const byRank=ranks.map(()=>new Map());
    const query=vectors[gallery.indexOf(q)];
    for(const [i,m] of gallery.entries()){
      if(q.source_record_id===m.source_record_id)continue;
      const score=similarity(query,vectors[i]);
      for(const [j,rank] of ranks.entries()){
        if(m[rank])byRank[j].set(m[rank],Math.max(byRank[j].get(m[rank])??0,score));
      }
    }
    for(const [j,rank] of ranks.entries()){
      const ref=byRank[j].get(q[rank]);
      if(ref===undefined)continue;
      const position=[...byRank[j].values()].filter(v=>v>=ref).length;
      for(const [i,k] of [1,3,5].entries())if(position<=k)counts[rank][i]++;
    }
  }
  runs[mode]={counts,ms:performance.now()-start};
}
console.log(JSON.stringify({scope:'Development gallery only. First indexed photo per eligible species, same observation excluded. No blind queries.',
  queries:queries.length,photos:ids.length,k:[1,3,5],runs,node:process.version},null,2));
