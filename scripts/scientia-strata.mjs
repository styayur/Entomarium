// Retrospective gallery diagnostics. No model, rule or threshold selection.
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const read=name=>JSON.parse(readFileSync(name+'.json'));
const index=read('data/morphology/visual-index');
const catalog=new Map(read('app/public/data/media').map(x=>[x.media_id,x]));
const photos=index.keys.map(k=>catalog.get(k));
const bytes=readFileSync('app/public/semantic.bin');
const vectors=new Float32Array(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length));
assert.equal(vectors.length,photos.length*384);
const ranks=['order','family','genus','species'];
const label=(p,r)=>r==='genus'?p.species.split(' ')[0]:p[r];
const adult=x=>x.life_stage==='adult';
const juvenile=x=>['larva','nymph'].includes(x.life_stage);
const known=x=>['female','male'].includes(x.sex);
const different=(a,b)=>a.source_record_id!==b.source_record_id;
const tests={
  otherObservation:[()=>true,()=>true],
  juvenileToAdult:[juvenile,adult],
  adultToJuvenile:[adult,juvenile],
  oppositeSexAdults:[q=>adult(q)&&known(q),(p,q)=>adult(p)&&known(p)&&p.sex!==q.sex],
  congenericAlternatives:[()=>true,()=>true]
};
const report={scope:'Retrospective fixed DINOv2 gallery. One first eligible query per species and stratum. No acceptance.',
  sha256:createHash('sha256').update(bytes).digest('hex')};
for(const [name,[query,reference]] of Object.entries(tests)){
  const seen=new Set(),rows=[];
  for(const [i,q] of photos.entries()){
    if(!query(q)||seen.has(q.species))continue;
    const pool=[];
    let target=false,alternative=false;
    for(const [j,p] of photos.entries()){
      if(!different(q,p)||!reference(p,q))continue;
      if(name==='congenericAlternatives'&&label(p,'genus')!==label(q,'genus'))continue;
      if(q.species===p.species)target=true;
      else alternative=true;
      pool.push(j);
    }
    if(!target||!alternative)continue;
    seen.add(q.species);
    const rankNames=name==='congenericAlternatives'?['species']:ranks;
    const scores=new Map(rankNames.map(r=>[r,new Map()]));
    for(const j of pool){
      let v=0;
      for(let k=0;k<384;k++)v+=vectors[i*384+k]*vectors[j*384+k];
      assert(Number.isFinite(v));
      for(const [r,bins] of scores){
        const key=label(photos[j],r);
        if(key)bins.set(key,Math.max(v,bins.get(key)??-Infinity));
      }
    }
    const position={};
    for(const [r,bins] of scores){
      const x=bins.get(label(q,r));
      position[r]=x===undefined?null:[...bins.values()].filter(v=>v>=x).length;
    }
    rows.push({query:q.media_id,position});
  }
  const hits=Object.fromEntries(Object.keys(rows[0]?.position??{}).map(r=>[r,
    [1,3,5].map(k=>rows.filter(x=>x.position[r]!==null&&x.position[r]<=k).length)]));
  report[name]={n:rows.length,hits,rows};
}
console.log(JSON.stringify(report,null,2));
