// Predeclared exploratory tests. No fitting and no changes to the gate denominators.
import {readFileSync} from 'node:fs';
import {strict as assert} from 'node:assert';
import {compileKey,identify,observationAxis} from '../app/src/core/scientia.ts';
import {dimensions,similarity} from '../app/src/core/vision.ts';
const read=path=>JSON.parse(readFileSync(path+'.json'));
const data=n=>read('app/public/data/'+n);
const review=n=>read('data/review/'+n);
const atlas=data('atlas'),key=compileKey(atlas,data('morphology'));
const legacy=new Set(atlas.key.map(r=>r.order));
const inputs=review('identification-v2').cases.map(c=>({
  features:c.features.filter(f=>!f.startsWith('stage:')),
  stage:c.features.find(f=>f.startsWith('stage:'))?.slice(6)??'unknown',
  reference:c.expected,required:c.group!=='adult'||!legacy.has(c.expected.order)
}));
function paired(cohort,observations){
  const cases=review('scientia-'+cohort).cases;
  return review('scientia-'+observations).map((c,i)=>{
    assert.equal(c.case,cases[i].case);
    return {...c,reference:cases[i].expected,required:c.quality!=='single'};
  });
}
const distinct=new Set(key.signatures.filter(s=>s.family).flatMap(s=>s.features)
  .filter(f=>!key.signatures.some(s=>!s.family&&s.features.includes(f))));
function trial(rows){
  const count=()=>({answered:0,correct:0,wrong:0,requiredAnswered:0});
  const arm={leader:count(),multiAxis:count(),uniqueComplete:count(),signature:count(),family:count()};
  const observed={},complete={};
  for(const row of rows){
    const r=identify(key,row.stage,row.features.map(feature=>({feature})),row.sex);
    if(row.quality&&row.quality!=='single')continue;
    for(const f of row.features)if(distinct.has(f))observed[f]=(observed[f]??0)+1;
    for(const sig of key.signatures.filter(s=>s.family&&s.features.every(f=>row.features.includes(f))))
      complete[sig.family]=(complete[sig.family]??0)+1;
    const [first,second]=r.supported;
    const leader=first&&first.score>(second?.score??0)?first.order:null;
    const axes=row.features.filter(f=>!['habit','immatureHabit'].includes(observationAxis(f)));
    const eligible=r.supported.filter(m=>!m.tensions.length&&m.matches.filter(x=>
      !x.variable&&!x.scope&&axes.includes(x.feature)).length>=2);
    const consistent=eligible.filter(m=>axes.every(f=>m.matches.some(x=>x.feature===f)));
    const valid=row.stage==='adult'&&!r.invalid&&!r.conflicts.length&&!r.outside.length;
    const choices={leader,multiAxis:valid&&eligible[0]?.order===leader?leader:null,
      uniqueComplete:valid&&consistent.length===1?consistent[0].order:null,
      signature:r.decision,family:r.family};
    for(const [name,value] of Object.entries(choices)){
      if(!value)continue;
      const result=arm[name];
      result.answered++;
      result[value===row.reference[name==='family'?'family':'order']?'correct':'wrong']++;
      if(row.required)result.requiredAnswered++;
    }
  }
  return {n:rows.length,required:rows.filter(r=>r.required).length,
    controls:rows.filter(r=>r.quality&&r.quality!=='single').length,observed,complete,arm};
}
const meta=read('data/morphology/visual-index'),vectors=readFileSync('app/public/visual.bin');
const byId=new Map(data('media').map(m=>[m.media_id,m]));
const images=meta.keys.map((id,i)=>({...byId.get(id),v:vectors.subarray(i*dimensions,(i+1)*dimensions)}));
const queries=Object.values(Object.groupBy(images,m=>m.taxon_id))
  .filter(g=>new Set(g.map(m=>m.source_record_id)).size>1).map(g=>g[0]);
const trials={};
for(const q of queries){
  const seen=new Set();
  const ranking=images.filter(m=>m.source_record_id!==q.source_record_id)
    .map(m=>({m,s:similarity(q.v,m.v)})).sort((a,b)=>b.s-a.s)
    .filter(({m})=>!seen.has(m.source_record_id)&&seen.add(m.source_record_id));
  for(const scope of ['unseenObservation','unseenSpecies']){
    const top=scope==='unseenObservation'?ranking:ranking.filter(t=>t.m.taxon_id!==q.taxon_id);
    for(const rank of ['order','family'])for(const k of [1,3,5,10]){
      const bucket=trials[[scope,rank,k].join('/')]??={n:0,answered:0,correct:0,wrong:0};
      bucket.n++;
      const name=top[0].m[rank];
      if(!name||top[k-1].s===top[k].s||top.slice(0,k).some(x=>x.m[rank]!==name))continue;
      bucket.answered++;
      bucket[name===q[rank]?'correct':'wrong']++;
    }
  }
}
console.log(JSON.stringify({limits:['Exploratory arms only. The leader ignores eligibility to measure the cost of forced ranking.',
  'No query is used to fit the algorithm. The 814 gallery queries are development data.',
  'Distinct features appear in family signatures and no order signature. They may also occur elsewhere.'],
  historical:trial(inputs),independent:trial(paired('sample','blind')),
  replication:trial(paired('replication','replication-blind')),trials},null,2));
