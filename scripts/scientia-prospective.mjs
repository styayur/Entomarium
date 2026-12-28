// Offline prospective replay. Labels enter scoring only after predictions.
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {strict as assert} from 'node:assert';
import {compileKey,fuse,identify,observationAxis} from '../app/src/core/scientia.ts';
const audit='docs/audit/scientia/prospective/';
const read=file=>JSON.parse(readFileSync(file+'.json'));
const load=name=>read('app/public/data/'+name);
const sha=raw=>createHash('sha256').update(raw).digest('hex');
const key=compileKey(load('atlas'),load('morphology'));
const all=new Map(load('media').map(m=>[m.media_id,m]));
const images=read('data/morphology/visual-index').keys.map(id=>all.get(id));
const ranks=['order','family','genus','species'];
const obs=readFileSync(audit+'observations.txt','utf8').trim().split(/\r?\n/).map(line=>{
  const [id,quality,stage,...features]=line.split(' ');
  const inputs=features.map(feature=>({feature}));
  const result=identify(key,stage,inputs);
  assert(!result.invalid);
  const steps=[];
  for(let j=1;j<features.length;j++){
    const partial=inputs.slice(0,j);
    const before=identify(key,stage,partial);
    if(!before.next)continue;
    const {axis,cost}=before.next;
    const answer=inputs.slice(j).find(o=>observationAxis(o.feature)===axis);
    const active=r=>r.supported.filter(s=>!s.tensions.length).length;
    const after=answer&&identify(key,stage,[...partial,answer]);
    steps.push({cost,answered:!!answer,delta:after?active(before)-active(after):null});
  }
  return {id,quality,stage,result,steps};
});
const prop=(k,n)=>{
  if(!n)return {k,n,p:null,ci:null};
  const z=1.95996398454,p=k/n,c=1+z*z/n,m=(p+z*z/(2*n))/c;
  const d=z*Math.sqrt(p*(1-p)/n+z*z/(4*n*n))/c;
  return {k,n,p,ci:[Math.max(0,m-d),Math.min(1,m+d)]};
};
const rate=(xs,f)=>prop(xs.filter(f).length,xs.length);
function summary(xs,rank){
  const answered=xs.filter(x=>x.decision[rank]);
  const correct=x=>x.decision[rank]===x.expected[rank];
  return {correct:rate(xs,correct),coverage:prop(answered.length,xs.length),
    conditional:rate(answered,correct),wrong:rate(xs,x=>x.decision[rank]&&!correct(x)),
    conditionalWrong:rate(answered,x=>!correct(x)),refused:prop(xs.length-answered.length,xs.length),
    top:[1,3,5].map(k=>rate(xs,x=>x[rank]?.position<=k))};
}
const stats=xs=>Object.fromEntries(ranks.map(r=>[r,summary(xs,r)]));
const byRank=(list,rank)=>{
  const scores=new Map();
  for(const {media:m,score} of list){
    const name=rank==='genus'?m.species.split(' ')[0]:m[rank];
    if(name)scores.set(name,Math.max(score,scores.get(name)??-Infinity));
  }
  return scores;
};
function locked(name){
  const raw=readFileSync(audit+name+'.json','utf8').replaceAll('\r\n','\n');
  assert.equal(sha(raw),readFileSync(audit+name+'.sha256','utf8').trim());
  return JSON.parse(raw);
}
const field=locked('field'),museum=locked('museum'),stress=locked('stress');
assert.equal(new Set(field.map(x=>x.expected.species)).size,field.length);
assert.deepEqual(field.map(x=>x.case).sort(),obs.map(x=>x.id));
assert.equal(new Set(museum.map(x=>x.catalogNumber)).size,museum.length);
const target=new Map([...field,...museum].map(x=>[x.case,x]));
const models=read(audit+'runs');
const empty={order:null,family:null,genus:null,species:null};
const outcomes={};
for(const [name,run] of Object.entries(models)){
  const raw=readFileSync(audit+name+'.bin');
  assert.equal(sha(raw),run.sha256);
  const buf=new Float32Array(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.length));
  const [n,width]=run.shape;
  assert.equal(buf.length,n*width);
  assert.equal(run.ids.length,n);
  assert(buf.every(v=>Number.isFinite(v)&&Math.abs(v)<1.0001));
  const table=new Map(run.ids.map((id,i)=>[id,buf.subarray(i*width,(i+1)*width)]));
  const panel=run.panel.map(i=>images[i]);
  function predict(id,variant,mode,full=false){
    const x=obs.find(q=>q.id===id);
    const scores=table.get(id+variant);
    assert(scores,id+variant);
    const pool=full?images:panel;
    const list=pool.map((media,i)=>({media,similarity:scores[full||width===panel.length?i:run.panel[i]]}));
    const ranking=mode==='fusion'?fuse(x.result,list):list.map(y=>({...y,score:y.similarity}));
    const decision=mode==='visual'||x.quality!=='single'?empty:{...empty,order:x.result.decision,family:x.result.family};
    const out={id,decision};
    for(const rank of ranks){
      const values=mode!=='morphology'?byRank(ranking,rank):rank==='order'?
        new Map(x.result.supported.map(r=>[r.order,r.score])):new Map();
      const ordered=[...values].sort((a,b)=>b[1]-a[1]);
      const margin=ordered.length>1?ordered[0][1]-ordered[1][1]:null;
      const ref=target.get(id)?.expected[rank];
      out[rank]={margin,position:values.has(ref)?ordered.filter(([,v])=>v>=values.get(ref)).length:Infinity};
    }
    return {...out,...target.get(id),inGallery:pool.some(m=>m.species===target.get(id)?.expected.species)};
  }
  const primary=obs.filter(x=>x.quality==='single');
  const evaluate=(mode,variant,full=false)=>{
    const rows=primary.map(x=>predict(x.id,variant,mode,full));
    const test=rows.filter(x=>x.split==='test');
    const split=Object.fromEntries(['development','calibration','test'].map(k=>[k,stats(rows.filter(x=>x.split===k))]));
    const grouped=fn=>Object.fromEntries(Object.entries(Object.groupBy(test,fn)).map(([k,v])=>[k,stats(v)]));
    return {...split,outside:stats(test.filter(x=>!x.inGallery)),inside:stats(test.filter(x=>x.inGallery)),
      byStage:grouped(x=>x.stage??'unknown'),bySex:grouped(x=>x.sex??'unknown'),byOrder:grouped(x=>x.expected.order)};
  };
  const used=run.ids.filter(id=>id.endsWith('-multi')).map(id=>id.split('-')[0]);
  const single=primary.map(x=>predict(x.id,'','visual'));
  const controls=[...stress.map(x=>x.file.slice(0,-5)),...obs.filter(x=>x.quality!=='single').map(x=>x.id)];
  const risk={};
  for(const rank of ranks){
    const cal=single.filter(x=>x.split==='calibration').map(x=>x[rank].margin).sort((a,b)=>a-b);
    const test=single.filter(x=>x.split==='test');
    const curve=cut=>{
      const keep=test.filter(x=>x[rank].margin>=cut);
      return {cut,coverage:prop(keep.length,test.length),risk:rate(keep,x=>x[rank].position!==1)};
    };
    assert(cal.length);
    const mid=(cal[Math.floor((cal.length-1)/2)]+cal[Math.floor(cal.length/2)])/2;
    const flagged=controls.map(id=>predict(id,'','visual'));
    risk[rank]={median:curve(mid),curve:cal.map(curve),stressShortlist:rate(flagged,x=>x[rank].margin>=mid),
      arachnidShortlist:rate(flagged.filter(x=>x.id.startsWith('N')),x=>x[rank].margin>=mid)};
  }
  outcomes[name]={center:evaluate('visual',''),pooled:evaluate('visual','-pooled'),risk,
    museum:Object.fromEntries(['','-pooled','-multi',...(name==='dino'?['-crop','-cropMean']:[])].map(v=>[v||'first',stats(used.map(id=>predict(id,v,'visual')))])),
    ...(name==='dino'?{full:evaluate('visual','',true),fusion:evaluate('fusion','',true),morphology:evaluate('morphology','',true)}:{})};
}
const real=obs.filter(x=>x.quality==='single'&&target.get(x.id).split==='test');
const steps=real.flatMap(x=>x.steps);
console.log(JSON.stringify({counts:Object.fromEntries(Object.entries(Object.groupBy(obs,x=>x.quality)).map(([k,v])=>[k,v.length])),
  subjects:real.map(x=>({id:x.id,stage:x.stage,order:x.result.decision,family:x.result.family,proof:x.result.proof})),
  planner:{attempts:steps.length,covered:rate(steps,s=>s.answered),cost:steps.reduce((sum,s)=>sum+s.cost,0),
    netSupportReduction:steps.reduce((sum,s)=>sum+(s.delta??0),0)},outcomes}));
