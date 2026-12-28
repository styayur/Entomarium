// Post-reveal identifiability audit. Read-only, no classifiers or lookup tables produced.
import {readFileSync} from 'node:fs';
import {compileKey} from '../app/src/core/scientia.ts';
const read=p=>JSON.parse(readFileSync(p+'.json'));
const atlas=read('app/public/data/atlas'),key=compileKey(atlas,read('app/public/data/morphology'));
const prior=new Set(atlas.key.map(r=>r.order));
const review=name=>read('data/review/'+name);
const cases=review('identification-v2').cases;
const equivalent=features=>JSON.stringify([...new Set(features.filter(f=>!['wing:clear','wing:roof','wing:pattern'].includes(f))
  .map(f=>({'wing:net':'veins:net','wing:hairy':'surface:hairy'})[f]??f))].sort());
const groups=Object.values(Object.groupBy(cases,c=>equivalent(c.features)));
const eligible=c=>c.group==='adult'&&prior.has(c.expected.order);
const mixed=rows=>new Set(rows.map(c=>c.expected.order)).size>1;
const distance=(rows,family)=>{
  const histogram={};
  for(const r of rows){
    const states=JSON.parse(equivalent(r.features));
    const missing=Math.min(...key.signatures.filter(s=>!!s.family===family).map(s=>
      s.features.filter(f=>!states.includes(f)).length));
    histogram[missing]=(histogram[missing]??0)+1;
  }
  return histogram;
};
const independent=review('scientia-blind').filter(x=>x.quality==='single');
const adult=independent.filter(x=>x.stage==='adult');
const oracle=groups.filter(g=>g.every(eligible)&&!mixed(g)).flat().length;
console.log(JSON.stringify({historical:{n:cases.length,eligible:cases.filter(eligible).length,
  distinct:groups.length,mixed:groups.filter(mixed).flat().length,
  eligibleInMixed:groups.filter(mixed).flat().filter(eligible).length,
  eligibleCollidingWithRequiredRefusals:groups.filter(g=>!g.every(eligible)).flat().filter(eligible).length,
  empiricalOracleCeilingIgnoringOtherSuites:oracle,minimumMissingOrderStates:distance(cases.filter(eligible),false)},
  independent:{single:independent.length,adults:adult.length,minimumMissingFamilyStates:distance(adult,true)},
  limitations:['Oracle sees answers. This is not a rule or an achievable performance estimate.',
    'Distances ignore scope, mutually exclusive states and conflicts. They are optimistic lower bounds for current signatures.']},null,2));
