// Post-reveal diagnostic only. Does unanimous retrieval screen out unrelated images?
// No fitting or decisions. Re-run the preregistered replay separately.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
const root='docs/audit/scientia/prospective/';
const json=path=>JSON.parse(readFileSync(path+'.json'));
const read=name=>json(root+name);
const runs=read('runs');
const media=new Map(json('app/public/data/media').map(m=>[m.media_id,m]));
const index=json('data/morphology/visual-index').keys.map(id=>media.get(id));
const panel=runs.dino.panel.map(i=>index[i]);
const quality=new Map(readFileSync(root+'observations.txt','utf8').trim().split(/\r?\n/).map(r=>r.split(' ')));
const ranks=['order','family','genus','species'];
const label=(m,r)=>r==='genus'?m.species.split(' ')[0]:m[r];
const controls=read('stress').map(x=>({case:x.file.slice(0,-5)}));
const groups={
  field:read('field').filter(x=>quality.get(x.case)==='single'&&x.split==='test'),
  arachnid:controls,
  museum:read('museum').filter(x=>runs.dino.ids.includes(x.case+'-multi'))
};
const predict=Object.entries(runs).map(([model,run])=>{
  assert.deepEqual(run.panel,runs.dino.panel);
  const raw=readFileSync(root+model+'.bin');
  assert.equal(createHash('sha256').update(raw).digest('hex'),run.sha256);
  const [n,width]=run.shape;
  assert.equal(n*width*4,raw.length);
  return (id,rank)=>{
    const i=run.ids.indexOf(id);
    assert(i>=0);
    const scores=new Map();
    for(const [j,m] of panel.entries()){
      const k=label(m,rank);
      if(!k)continue;
      const score=raw.readFloatLE(4*(width*i+(model==='dino'?run.panel[j]:j)));
      scores.set(k,Math.max(score,scores.get(k)??-Infinity));
    }
    const [a,b]=[...scores].sort((a,b)=>b[1]-a[1]);
    return a[1]===b[1]?null:a[0];
  };
});
const count=xs=>({n:xs.length,unanimous:xs.filter(x=>x.unanimous).length,
  correct:xs[0]?.expected?xs.filter(x=>x.unanimous&&x.unanimous===x.expected).length:null});
const output={scope:'Post-reveal descriptive analysis of center retrieval. No selection, acceptance or calibration.',
  models:Object.keys(runs)};
for(const [name,rows] of Object.entries(groups)){
  const group=output[name]={};
  for(const rank of ranks){
    const values=rows.map(row=>{
      const names=predict.map(fn=>fn(row.case,rank));
      const expected=row.expected?.[rank];
      return {id:row.case,expected,names,unanimous:new Set(names).size===1?names[0]:null};
    });
    const available=pool=>values.filter(x=>x.expected&&pool.some(m=>label(m,rank)===x.expected)).length;
    group[rank]={...count(values),inPanel:available(panel),inIndex:available(index),values};
  }
}
console.log(JSON.stringify(output,null,2));
