// Node 24+. Without --rc, only validate the split, baseline and frozen bytes.
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { strict as assert } from 'node:assert';
import { candidates } from '../app/src/core/key.ts';
import { buildMatrix, diagnose, matrixVersion } from '../app/src/core/diagnosis.ts';

const raw = name => readFileSync(new URL('../'+name,import.meta.url),'utf8').replaceAll('\r\n','\n');
const read = name => JSON.parse(raw('app/public/data/'+name+'.json'));
const sha = value => createHash('sha256').update(value).digest('hex');
const source = raw('data/review/identification-v1.json');
const frozen = JSON.parse(source);
const atlas = read('atlas');
assert.equal(sha(source),'e1eb4f8a32ad0db1e2393b84a9e432534889f95c5cfafdd52698206491c8aa8a');
assert.equal(sha(raw('app/src/core/key.ts')),'39c6237c2c61dc0b3631b39da8e2b8500f797177b7f3cf96c22d5d4e7c57ddb9');
assert.equal(sha(JSON.stringify(atlas.key)),'cc42f651746cd420d09d3abb538d6f66db21956db333b46fd1685b641d751006');
for(const k of ['observation','photo','sha256','full'])assert.equal(new Set(frozen.cases.map(r=>r[k])).size,20);
const media=read('media');
const seen=new Set(media.flatMap(m=>[m.source_record_id,m.integrity.sha256_original,m.files.full_sha256]));
for(const row of frozen.cases){
  assert(!seen.has(String(row.observation)) && !seen.has(row.sha256) && !seen.has(row.full));
  assert(row.baselineYes.every(t=>atlas.key.some(k=>k.trait_id===t)));
}
const identity={baseline:frozen.baseline,benchmark:sha(source),observations:frozen.cases.length,controls:frozen.controls.length};
if(!process.argv.includes('--rc')){
  console.log(JSON.stringify({...identity,scored:false}));
  process.exit(0);
}

const forms=buildMatrix(atlas,read('morphology'));
const orders=new Set(forms.map(c=>c.order));
// Only literal equivalents. No guessed stage, taxon metadata or inferred state.
const equivalents=new Map([['wing:net','veins:net'],['wing:hairy','surface:hairy']]);
const unencoded=new Set(['wing:clear','wing:roof','wing:pattern']);
function infer(features){
  const trail=[], unsupported=[], trace=[];
  let result;
  for(const entry of features.length?features:[null]){
    if(unencoded.has(entry))unsupported.push(entry);
    else if(entry){
      const [axis,value]=(equivalents.get(entry)??entry).split(':');
      trail.push({axis,value,evidence:'observed'});
    }
    const start=performance.now();
    result=diagnose(forms,trail);
    trace.push({step:entry?trace.length+1:0,order:result.tentative,ms:performance.now()-start,
      conflicts:result.candidates.filter(c=>c.conflicts.length).map(c=>c.order),supported:result.supported.map(c=>c.order)});
  }
  const citations=result.candidates.flatMap(c=>[...c.matches,...c.conflicts].map(f=>f.claim.id));
  return {trace,unsupported,citations,order:result.tentative,supported:trace.at(-1).supported,
    excluded:trace.at(-1).conflicts,invalid:result.invalid,applicable:result.applicable};
}
function baseline(yes){
  const trail=atlas.key.map(k=>yes.includes(k.trait_id)?'yes':'unknown');
  const start=performance.now();
  const {supported}=candidates(atlas.key,trail);
  return {ms:performance.now()-start,supported,order:supported.length===1?supported[0]:null,excluded:[]};
}
const cases=frozen.cases.map(row=>({case:row.case,group:row.group,expected:row.expected,
  inScope:orders.has(row.expected.order),current:infer(row.features),baseline:baseline(row.baselineYes)}));
const controls=frozen.controls.map(c=>({case:c.case,result:infer(c.features)}));
const rate=(rows,fn)=>({n:rows.length,hits:rows.filter(fn).length,
  rate:rows.length?rows.filter(fn).length/rows.length:null});
function summarize(rows,key){
  const scope=rows.filter(r=>r.inScope);
  const ambiguous=rows.filter(r=>['uncertain_stage','outside','mixed'].includes(r.group));
  const ranks={};
  for(const rank of ['order','family','genus','species']){
    const answered=rows.filter(r=>r[key][rank]);
    const correct=r=>r[key][rank]===r.expected[rank];
    ranks[rank]={all:rate(rows,correct),whenAnswered:rate(answered,correct)};
  }
  return {ranks,abstention:rate(rows,r=>!r[key].order),requiredRefusal:rate(ambiguous,r=>!r[key].order),
    falseExclusion:rate(scope,r=>r[key].excluded.includes(r.expected.order)),
    topK:[1,3,5].map(k=>({k,...rate(rows,r=>r[key].supported.length<=k&&r[key].supported.includes(r.expected.order))}))};
}
const groups=[...new Set(cases.map(c=>c.group))];
console.log(JSON.stringify({...identity,scored:true,matrixVersion,manifest:sha(raw('app/public/data/manifest.json')),
  protocol:frozen.protocol,baselineInterpretation:'A sole yes is counted as the prior candidate. Unmentioned answers remain unknown.',
  steps:'Trace includes every input, including unsupported observations. Zero for empty input. ms measures the inference call only.',
  explanations:{review:'pending independent review',correctness:null},
  summary:Object.fromEntries(['current','baseline'].map(k=>[k,{overall:summarize(cases,k),
    groups:Object.fromEntries(groups.map(g=>[g,summarize(cases.filter(c=>c.group===g),k)]))}])),
  controlRefusal:rate(controls,c=>!c.result.order),controls,cases},null,2));
