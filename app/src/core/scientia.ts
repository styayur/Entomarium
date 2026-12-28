import keys from '../../../data/morphology/scientia-keys.json' with {type:'json'};
import {buildMatrix,characters,immatureAxes} from './diagnosis.ts';
import type {Atlas,Media,MorphologyPayload} from './types';
import {applicable,compareStates,type Stage} from './ontology.ts';
import {information} from './families.ts';

export type Observation={feature:string;quality?:'confirmed'|'uncertain'|'hidden'|'conflicting'};
type Citation={title:string;url:string};
type Rule={order:string;stage:Stage;feature:string;sources:Citation[];variable:boolean;sex?:string;scope?:string;
  conditions?:{en:string;'zh-CN':string}};
// Preserve the published state IDs. The legacy eye menu also contains a
// head-shape observation. Costal crossveins can coexist with a network.
export function observationAxis(feature:string){
  if(feature==='eyes:triangle')return 'headShape';
  if(feature==='veins:costal')return 'costalCrossveins';
  return feature.split(':')[0];
}
const axis=observationAxis;
const structural=(f:string)=>!['habit','immatureHabit'].includes(axis(f));
const immature:Stage[]=['larva','nymph','egg','pupa','subimago'];
const stages:Stage[]=['adult',...immature,'immature','unknown'];
export const wingAxes:ReadonlySet<string>=new Set(['wing','pairs','surface','veins','costalCrossveins','coupling','stigma','covers','triangularWing',
  'foldedFan','fringe','narrowWings','roof','fewVeins','fan','spurious_vein','nodus','haltere','broad_base']);
export function stageRelation(stage:Stage,record?:string|null){
  const observed=record==='teneral'?'adult':record as Stage;
  if(stage==='unknown'||!observed||observed==='unknown'||!stages.includes(observed))return 'unknown';
  if(stage===observed)return 'match';
  if(stage==='immature'&&immature.includes(observed))return 'match';
  if(observed==='immature'&&immature.includes(stage))return 'unknown';
  return 'conflict';
}
const cost=(f:string)=>keys.magnification.includes(axis(f))?3:1;
export function compileKey(atlas:Atlas,morphology:MorphologyPayload){
  const rules:Rule[]=[];
  const labels=new Map<string,string[]>(Object.entries(keys.additionalCharacters));
  for(const [key,char] of Object.entries(characters))if(key!=='stage'){
    for(const [value,label] of Object.entries(char.values))labels.set(key+':'+value,label);
  }
  for(const form of buildMatrix(atlas,morphology)){
    for(const c of [...form.cells,...form.immature]){
      const stage=immatureAxes.has(c.axis)?form.order==='Odonata'?'nymph':'larva':'adult';
      rules.push({order:form.order,stage,feature:c.axis+':'+c.value,
        sources:c.claim.sources,variable:c.evidence==='variable',conditions:c.claim.scope});
    }
  }
  for(const [order,stage,...features] of keys.references){
    if(!stages.includes(stage as Stage)||!/^\w+$/.test(order))throw Error('Bad scope');
    const prefix=['Megaloptera','Raphidioptera'].includes(order)?keys.source.replace(/order-$/,''):keys.source;
    const sources=[{title:'NC State · ENT 425 · '+order,url:prefix+order.toLowerCase()+'/'}];
    for(const feature of features)rules.push({order,feature,stage:stage as Stage,sources,variable:false,
      sex:order==='Strepsiptera'?'male':undefined});
  }
  for(const [order,traits] of Object.entries(keys.traits))for(const id of traits){
    const t=atlas.traits.find(x=>x.id===id);
    if(!t||t.verification!=='source-checked')throw Error('Unreviewed trait '+id);
    labels.set(id,keys.observables[id as keyof typeof keys.observables]);
    rules.push({order,stage:'adult',feature:id,sources:t.sources.map(ref=>atlas.sources[ref]),variable:false,scope:t.scope.en});
  }
  for(const {order,features,scope,url} of keys.scoped)for(const feature of features)
    rules.push({order,stage:'adult',feature,scope,sources:[{title:'NC State · ENT 425 · '+scope,url}],variable:false});
  for(const r of rules)if(!labels.has(r.feature)||!r.sources.length||r.sources.some(s=>!s?.url.startsWith('https://')))
    throw Error('Unbound reference '+r.feature);
  const signatures=[...keys.diagnoses.map(([order,...features])=>({order,features,family:null})),
    ...keys.familyComparisons.map(([order,family,...features])=>({order,family,features}))];
  for(const sig of signatures){
    if(new Set(sig.features.map(axis)).size!==sig.features.length||sig.features.length<2||
      sig.features.some(f=>!rules.some(r=>r.order===sig.order&&r.feature===f&&r.stage==='adult')))
      throw Error('Unsupported diagnosis '+sig.order);
  }
  return {rules,labels,signatures,version:keys.diagnosisVersion};
}
export type Key=ReturnType<typeof compileKey>;
export function identify(key:Key,stage:Stage,observations:Observation[],sex?:string,macro=true){
  const facts=new Map<string,Observation>();
  const conflicts=new Set<string>();
  const skipped=new Set<string>();
  let invalid=!stages.includes(stage);
  for(const o of observations){
    const a=axis(o.feature);
    if(o.quality==='hidden'&&[...key.labels.keys()].some(f=>axis(f)===a)){skipped.add(a);continue;}
    if(!key.labels.has(o.feature)){invalid=true;continue;}
    skipped.add(a);
    if(o.quality==='hidden')continue;
    if(o.quality==='conflicting'||(facts.has(a)&&facts.get(a)?.feature!==o.feature))conflicts.add(a);
    if(!facts.has(a)||o.quality!=='uncertain')facts.set(a,o);
  }
  const confirmed=(a:string)=>facts.has(a)&&facts.get(a)?.quality!=='uncertain';
  if(confirmed('fan')&&confirmed('pairs')){conflicts.add('pairs');conflicts.add('fan');}
  if(confirmed('twoTarsi')&&confirmed('fourTarsi')){conflicts.add('twoTarsi');conflicts.add('fourTarsi');}
  for(const a of wingAxes)if(confirmed('taper')&&confirmed(a)){conflicts.add(a);conflicts.add('taper');}
  if(confirmed('haltere')&&confirmed('pairs')&&facts.get('pairs')?.feature==='pairs:two'){
    conflicts.add('haltere');conflicts.add('pairs');
  }
  const haltere=confirmed('haltere')?'haltere':confirmed('pairs')&&facts.get('pairs')?.feature==='pairs:one'?'pairs':null;
  for(const a of ['broad_base','coupling','triangularWing','foldedFan','fan','fewVeins','narrowWings'])
    if(haltere&&confirmed(a)){conflicts.add(haltere);conflicts.add(a);}
  for(const a of conflicts)facts.delete(a);
  const hypotheses:Stage[]=stage==='unknown'?['adult',...immature]:stage==='immature'?immature:[stage];
  const scoped=key.rules.filter(r=>hypotheses.some(s=>applicable({stages:[r.stage],sex:r.sex},{stage:s,sex,lineage:[]})));
  const inScope=new Set(scoped.map(r=>r.feature));
  const outside=[...facts.values()].filter(o=>!inScope.has(o.feature));
  const results=hypotheses.flatMap(s=>{
    const rows=scoped.filter(r=>r.stage===s);
    return [...new Set(rows.map(r=>r.order))].map(order=>{
      const cells=rows.filter(r=>r.order===order);
      const matches:Rule[]=[],tensions:Rule[]=[];
      let score=0;
      for(const [a,obs] of facts){
        const states=cells.filter(r=>axis(r.feature)===a);
        const hit=states.find(r=>r.feature===obs.feature);
        if(hit){
          matches.push(hit);
          const frequency=rows.filter(r=>r.feature===hit.feature).length;
          if(structural(hit.feature))score+=(obs.quality==='uncertain'||hit.variable ? .5:1)/frequency;
        }else if(characters[a]?.exclusive&&states.length===1&&!states[0].variable&&!states[0].scope&&obs.quality!=='uncertain'){
          const state=(x:string)=>({kind:'observed' as const,values:[x]});
          if(compareStates(state(obs.feature),state(states[0].feature))==='conflicting')tensions.push(states[0]);
        }
      }
      const wingless=cells.find(c=>c.feature==='taper');
      if(wingless&&[...wingAxes].some(confirmed))tensions.push(wingless);
      // Disagreements with a typical form require reinspection. A single wing
      // observation cannot eliminate a taxon, even for an exclusive character.
      return {order,stage:s,cells,matches,tensions,score:score/(1+tensions.length)};
    });
  });
  const supported=results.filter(r=>r.score>0).sort((a,b)=>b.score-a.score);
  const valid=!invalid&&!outside.length&&!conflicts.size;
  const complete=stage==='adult'&&valid?key.signatures.filter(sig=>{
    if(sig.family==='Acrididae'&&(confirmed('fourTarsi')||confirmed('twoTarsi')))return false;
    if(sig.order==='Blattodea'&&facts.get('antenna')?.feature==='antenna:beaded')return false;
    const row=supported.find(r=>r.order===sig.order);
    return row&&!row.tensions.length&&sig.features.every(f=>row.matches.some(m=>m.feature===f)
      &&facts.get(axis(f))?.quality!=='uncertain');
  }):[];
  const orders=new Set(complete.map(s=>s.order));
  const winner=supported[0];
  const decision=winner&&orders.size===1&&orders.has(winner.order)&&winner.score>(supported[1]?.score??0)
    ?winner.order:null;
  const families=complete.filter(s=>s.family&&s.order===decision);
  const family=families.length===1?families[0].family:null;
  const proof=complete.filter(sig=>sig.order===decision&&(!sig.family||sig.family===family))
    .map(sig=>({...sig,evidence:sig.features.map(f=>winner.matches.find(m=>m.feature===f)!)}));
  const followUp=valid&&decision&&!family?key.signatures.flatMap(sig=>{
    if(!sig.family||sig.order!==decision)return [];
    const missing=sig.features.filter(f=>facts.get(axis(f))?.feature!==f||!confirmed(axis(f)));
    if(!missing.length||missing.some(f=>skipped.has(axis(f))))return [];
    return [{family:sig.family,missing:missing.map(feature=>({feature,axis:axis(feature),cost:cost(feature)}))}];
  }):[];
  const pool=supported.length?supported:results;
  const next=[...new Set(pool.flatMap(r=>r.cells.map(c=>axis(c.feature))))]
    .filter(a=>!skipped.has(a)&&structural(a)).map(a=>{
      const values=pool.map(r=>r.cells.filter(c=>axis(c.feature)===a&&!c.variable&&!c.scope));
      let splits=0;
      if(characters[a]?.exclusive)values.forEach((v,i)=>{
        if(v.length===1)splits+=values.slice(i+1).filter(w=>w.length===1&&v[0].feature!==w[0].feature).length;
      });
      const gain=key.signatures.filter(sig=>supported.some(r=>r.order===sig.order&&!r.tensions.length)&&sig.features.some(f=>axis(f)===a)
        &&sig.features.every(f=>axis(f)===a||confirmed(axis(f))&&facts.get(axis(f))?.feature===f)).length;
      const known=values.filter(v=>v.length).length;
      const bits=characters[a]?.exclusive?information(values.map(v=>v.length===1?v[0].feature:undefined)):0;
      return {axis:a,splits,cost:cost(a),bits,closes:gain,known};
    }).filter(n=>(macro||n.cost===1)&&(n.known||n.closes))
    .sort((a,b)=>b.closes/b.cost-a.closes/a.cost||b.bits/b.cost-a.bits/a.cost||b.known/b.cost-a.known/a.cost);
  return {stage,invalid,outside,conflicts:[...conflicts],supported,decision,family,followUp,proof,
    next:valid&&hypotheses.length===1?next[0]:undefined,excluded:[] as string[],hypotheses};
}

export function fuse(result:ReturnType<typeof identify>,images:{media:Media;similarity:number}[],
                     context:ReadonlySet<string>=new Set()){
  // Rank images within observations. Neither visual nor context scores can
  // change a morphological decision or be interpreted as a posterior.
  const seen=new Set<string>();
  return images.map(row=>{
    const support=result.supported.find(s=>s.order===row.media.order&&stageRelation(s.stage,row.media.life_stage)==='match');
    const mismatch=stageRelation(result.stage,row.media.life_stage)==='conflict';
    const conflict=!!(mismatch||support?.tensions.length||result.decision&&result.decision!==row.media.order||
      result.family&&result.family!==row.media.family);
    const documented=context.has(row.media.taxon_id);
    // Once a conjunction is verified, keep contradicting lineages for
    // inspection but never let similarity outrank a compatible lineage.
    const incompatible=result.decision&&result.decision!==row.media.order||
      result.family&&result.family!==row.media.family;
    const score=incompatible?row.similarity-3:row.similarity+(support&&!conflict?Math.min(.25,support.score*.1):0)
      +(documented? .015:0)-(conflict? .15:0);
    return {...row,score,conflict,documented};
  }).sort((a,b)=>b.score-a.score).filter(row=>{
    const id=row.media.source+':'+row.media.source_record_id;
    if(seen.has(id))return false;
    seen.add(id);return true;
  });
}
