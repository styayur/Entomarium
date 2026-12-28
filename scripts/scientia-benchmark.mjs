// Only score a frozen RC. Run from the repository root with Python on PATH.
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {strict as assert} from 'node:assert';
import {createHash} from 'node:crypto';
import {compileKey,identify,fuse,observationAxis,wingAxes} from '../app/src/core/scientia.ts';
import {describe,dimensions,side,similarity} from '../app/src/core/vision.ts';

const read=f=>JSON.parse(readFileSync(f));
const checks=['identification-benchmark','scientia-check'].map(name=>JSON.parse(
  execFileSync(process.execPath,['scripts/'+name+'.mjs'],{encoding:'utf8'})));
if(!process.argv.includes('--rc')){
  console.log(JSON.stringify({checks,scored:false}));
  process.exit(0);
}
const data=name=>read('app/public/data/'+name+'.json');
const key=compileKey(data('atlas'),data('morphology'));
const ranks=['order','family','genus','species'];
const media=data('media'),byId=new Map(media.map(m=>[m.media_id,m]));
const keys=read('data/morphology/visual-index.json').keys;
const vectors=readFileSync('app/public/visual.bin');
const gallerySpecies=new Set(keys.map(id=>byId.get(id).species));
const list=read('data/review/scientia-sample.json').cases;
const blind=read('data/review/scientia-blind.json');
const fixed=read('data/review/scientia-context.json').records;
const locality=new Map(Object.entries(Object.groupBy(data('geography').observations.filter(o=>o.continent),
  o=>String(o.continent))).map(([place,rows])=>[Number(place),new Set(rows.map(o=>o.taxon_id))]));
const graph=read('data/morphology/knowledge.json')['@graph'];
const nodes=new Map(graph.map(n=>[n['@id'],n]));
const refs=graph.filter(n=>n['@type']==='ReferenceForm');
function trace(r,obs){
  const list=[];
  for(const row of r.supported)for(const cell of [...row.matches,...row.tensions]){
    const axis=observationAxis(cell.feature);
    const from=obs.find(o=>observationAxis(o.feature)===axis)??(axis==='taper'
      ?obs.find(o=>wingAxes.has(observationAxis(o.feature))):undefined);
    const ref=refs.find(n=>n.order===row.order&&n['has-state'].includes('ent:state/'+cell.feature)&&
      n['applicable-to'].includes('ent:state/stage:'+row.stage));
    const urls=ref?.['supported-by'].flatMap(id=>{
      const n=nodes.get(id);return n.url?[n.url]:n.citations.map(c=>c.url);
    });
    const match=row.matches.includes(cell);
    const verified=!!from&&match===(cell.feature===from.feature)&&!!urls?.length&&
      cell.sources.length>0&&cell.sources.every(s=>urls.includes(s.url))&&(!cell.sex||cell.sex===ref.sex);
    list.push({order:row.order,stage:row.stage,state:cell.feature,input:from?.feature,match,verified});
  }
  return list;
}
function activeTest(stage,obs,sex){
  // Replay recorded observations in the frozen order. Never fill in a missing answer.
  const steps=[];
  for(let i=1;i<obs.length;i++){
    const prefix=obs.slice(0,i),r=identify(key,stage,prefix,sex);
    if(!r.next)continue;
    const answer=obs.slice(i).find(o=>observationAxis(o.feature)===r.next.axis);
    const after=answer?identify(key,stage,[...prefix,answer],sex):null;
    const alternatives=new Set(r.supported.map(s=>s.order));
    const separated=after?.supported.some(s=>alternatives.has(s.order)&&s.tensions.some(c=>
      observationAxis(c.feature)===r.next.axis))&&after.supported.some(s=>alternatives.has(s.order)&&
        s.matches.some(c=>c.feature===answer.feature));
    steps.push({axis:r.next.axis,answer:answer?.feature??null,split:!!separated,
      newDecision:!!after?.decision&&!r.decision});
  }
  return steps;
}
const replay=process.argv.includes('--vectors');
const exploratory=process.argv.includes('--experimental-dino');
function floats(path){
  const buf=readFileSync(path);
  return new Float32Array(buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.byteLength));
}
const semantic=exploratory?floats('app/public/semantic.bin'):null;
const queries=exploratory?floats('data/cache/scientia-dino-exploratory.bin'):null;
if(queries){
  assert.equal(queries.length,list.length*384);
  assert.equal(createHash('sha256').update(new Uint8Array(queries.buffer)).digest('hex'),
    '0c319f05079649ba4153d9c0a4bf8283d0ccc1bf0a760bdeb444966697ab80c4');
}
function semanticSimilarity(i,j){
  let dot=0;
  for(let k=0;k<384;k++)dot+=queries[i*384+k]*semantic[j*384+k];
  return dot;
}
const vectorsText=readFileSync('data/review/scientia-vectors.json','utf8').replaceAll('\r\n','\n');
assert.equal(createHash('sha256').update(vectorsText).digest('hex'),'f8a55a324c5eec28826be4e03613b993b0c936608a47c14177255f5cbdf569ff');
const saved=JSON.parse(vectorsText);
assert.deepEqual(saved.map(r=>[r.case,r.thumb]),list.map(r=>[r.case,r.thumb]));
const pixels=replay||exploratory?null:execFileSync(process.env.PYTHON||'python',['-m','pipeline.scientia_queries'],{maxBuffer:4000000});
const stride=side*side*3;
if(pixels)assert.equal(pixels.length,list.length*stride);
const digest=path=>createHash('sha256').update(readFileSync(path)).digest('hex');
const mean=xs=>xs.length?xs.reduce((a,b)=>a+b,0)/xs.length:null;
const rate=(rows,fn)=>{
  const hits=rows.filter(fn).length;
  return {hits,n:rows.length,rate:rows.length?hits/rows.length:null};
};
function summarize(rows){
  const result={};
  for(const rank of ranks){
    const answered=rows.filter(r=>r.decision[rank]);
    const correct=r=>r.decision[rank]===r.expected[rank];
    result[rank]={all:rate(rows,correct),conditional:rate(answered,correct),
      coverage:rate(rows,r=>r.decision[rank]),refusal:rate(rows,r=>!r.decision[rank]),
      wrongAll:rate(rows,r=>r.decision[rank]&&!correct(r)),wrongAnswered:rate(answered,r=>!correct(r)),
      meanCandidates:mean(rows.map(r=>r.scores[rank]?.size??0)),
      top:[1,3,5].map(k=>({k,...rate(rows,r=>{
        const scores=r.scores[rank],score=scores?.get(r.expected[rank]);
        return score!==undefined&&[...scores.values()].filter(v=>v>=score).length<=k;
      })}))};
  }
  const times=rows.map(r=>r.ms).sort((a,b)=>a-b);
  result.timingMs={mean:mean(times),p50:times[Math.ceil(times.length*.5)-1],p95:times[Math.ceil(times.length*.95)-1]};
  result.falseExclusion=rate(rows.filter(r=>r.scope),r=>r.excluded.includes(r.expected.order));
  return result;
}
function morphScores(r){
  const order=new Map();
  for(const s of r.supported)order.set(s.order,Math.max(order.get(s.order)??0,s.score));
  return {order,family:r.family?new Map([[r.family,1]]):new Map()};
}
function imageScores(rows){
  const scores=Object.fromEntries(ranks.map(rank=>[rank,new Map()]));
  for(const {media:m,score} of rows)for(const rank of ranks){
    const name=rank==='genus'?m.species.split(' ')[0]:m[rank];
    if(name)scores[rank].set(name,Math.max(scores[rank].get(name)??-Infinity,score));
  }
  return scores;
}
function fromHistory(features){
  const stage='stage:',recorded=features.filter(f=>f.startsWith(stage));
  const observations=features.filter(f=>!f.startsWith(stage)&&!['wing:clear','wing:roof','wing:pattern'].includes(f))
    .map(f=>({feature:({'wing:net':'veins:net','wing:hairy':'surface:hairy'})[f]??f}));
  const s=recorded[0]?.slice(stage.length)??'unknown';
  const r=identify(key,s,observations);
  if(new Set(recorded).size>1||s==='adult'&&r.outside.length||r.conflicts.length)r.invalid=true;
  if(r.invalid){r.decision=null;r.family=null;}
  return r;
}
const historical=[1,2].map(v=>{
  const suite=read('data/review/identification-v'+v+'.json');
  const legacyScope=new Set(data('atlas').key.map(k=>k.order));
  const rows=suite.cases.map(c=>{
    const start=performance.now(),r=fromHistory(c.features);
    return {expected:c.expected,decision:{order:r.decision,family:r.family},scores:morphScores(r),
      scope:legacyScope.has(c.expected.order),excluded:r.excluded,ms:performance.now()-start,case:c.case,
      required:v===1?['uncertain_stage','outside','mixed'].includes(c.group):!legacyScope.has(c.expected.order)||c.group!=='adult'};
  });
  const controls=suite.controls.map(c=>{
    const r=fromHistory(c.features);
    return {case:c.case,refused:!r.decision&&!r.family,invalid:r.invalid,expected:c.expectInvalid??null};
  });
  return {v,metrics:summarize(rows),requiredRefusal:rate(rows.filter(x=>x.required),r=>!r.decision.order),
    controls,answers:rows.map(r=>({case:r.case,...r.decision}))};
});
function run(annotation,i,mode,documented){
  const start=performance.now();
  const useVisual=mode!=='morphology',useMorph=mode!=='visual';
  const quality=annotation.quality==='single';
  const obs=annotation.features.map(feature=>({feature}));
  const r=identify(key,useMorph?annotation.stage:'unknown',useMorph?obs:[],useMorph?annotation.sex:undefined);
  const query=useVisual?(pixels?describe(pixels.subarray(i*stride,(i+1)*stride)):
    saved[i].vector?Buffer.from(saved[i].vector,'base64'):null):null;
  if(useVisual)assert.equal(query?Buffer.from(query).toString('base64'):null,saved[i].vector);
  const images=query?keys.map((id,j)=>({media:byId.get(id),
    similarity:exploratory?semanticSimilarity(i,j):similarity(query,vectors.subarray(j*dimensions,(j+1)*dimensions))})):[];
  const scores=useVisual?imageScores(fuse(r,images,documented)):morphScores(r);
  const decision=quality?{order:r.decision,family:r.family}:{};
  const ms=performance.now()-start;
  return {decision,scores,ms,excluded:r.excluded,reasons:useMorph?trace(r,obs):[],
    steps:mode==='morphology'?activeTest(annotation.stage,obs,annotation.sex):[]};
}
const results={};
for(const mode of ['visual','morphology','fusion','context']){
  // The scorer joins truth only after the observation-only function returns.
  const all=blind.map((annotation,i)=>{
    const continent=fixed[annotation.case].continent;
    const r=run(annotation,i,mode,
      mode==='context'?locality.get(continent):undefined);
    const c=list[i];
    return {...r,case:c.case,expected:c.expected,quality:annotation.quality,stage:annotation.stage,continent,
      inGallery:gallerySpecies.has(c.expected.species),scope:key.rules.some(s=>s.order===c.expected.order)};
  });
  const real=all.filter(r=>r.quality==='single');
  const steps=real.flatMap(r=>r.steps),observed=steps.filter(s=>s.answer);
  results[mode]={overall:summarize(real),withContinent:summarize(real.filter(r=>r.continent)),
    traceAgreement:rate(real.flatMap(r=>r.reasons),s=>s.verified),
    active:{available:rate(steps,s=>s.answer),separated:rate(observed,s=>s.split),
      newDecision:rate(observed,s=>s.newDecision)},
    inGallery:summarize(real.filter(r=>r.inGallery)),
    outside:summarize(real.filter(r=>!r.inGallery)),stage:Object.fromEntries(
      Object.entries(Object.groupBy(real,r=>r.stage)).map(([k,v])=>[k,summarize(v)])),
    declaredQualityControlRefusal:rate(all.filter(r=>r.quality!=='single'),r=>!r.decision.order),
    rows:all.map(({case:id,scores,decision,ms,reasons,steps})=>({id,decision,ms,
      ...(mode==='morphology'?{reasons,steps}:{}),order:[...scores.order].sort((a,b)=>b[1]-a[1])}))};
}
console.log(JSON.stringify({historical,results,exploratory,input:exploratory?'post-hoc DINOv2 CPU descriptors':replay?'descriptor replay':'checked pixels',
  limits:['The context arm adds screened continents only. There are no independent habitat labels.',
    'Declared image quality is a human-interface control, not automatic unknown detection.',
    'Timings exclude file decoding and user interaction. Semantic citation agreement needs independent review.'],
  manifest:digest('app/public/data/manifest.json'),index:digest('app/public/visual.bin'),rss:process.resourceUsage().maxRSS},null,2));
