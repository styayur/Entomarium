import data from '../../../data/morphology/family-evidence.json' with {type:'json'};
import type {Stage} from './ontology.ts';

export const profiles=data.profiles;
export const terms=new Map<string,string[]>(Object.entries(data.terms));
export type ReviewState='confirmed'|'uncertain'|'variable'|'contradiction'|'inapplicable'|'hidden';
export type Measurement={min:number;max:number};
export type Measures=Partial<Record<'ratio'|'angle'|'segments',Measurement>>;
const groups=[
  ['tarsi3','fourTarsi','tarsi5','tarsi554','twoTarsi'],['spur1','spur2'],
  ['ocelli','noOcelli'],['meetEyes','eye_gap'],['developedForeleg','reducedForeleg'],
  ['shortOfBody','longAsBody'],['submarginal2','submarginal3'],['distalM3','proximalM3'],
  ['touchTegula','freeLobe'],['twoAntenodal','manyAntenodal'],['fullArista','halfArista'],
  ['smoothMembrane','manyMembrane','veins45']
];
// Unknown forms contribute no information. This is entropy conditional on the
// documented partition, discounted by its coverage under a uniform form prior.
export function information(values:(string|undefined)[]){
  const counts=new Map<string,number>();
  let n=0,bits=0;
  for(const v of values)if(v){counts.set(v,(counts.get(v)??0)+1);n++;}
  for(const size of counts.values())bits+=size/values.length*Math.log2(n/size);
  return bits;
}
function numeric(f:string,input:Measures){
  const count=/^a(\d+)(?:_(\d+)|(plus))?$/.exec(f);
  const kind=count?'segments':f==='pronotumRatio'?'ratio':f==='wingAngle'?'angle':null;
  if(!kind||!input[kind])return;
  const {min,max}=input[kind];
  if(![min,max].every(Number.isFinite)||min<=0||max<min||kind==='angle'&&max>180||
    kind==='segments'&&(!Number.isInteger(min)||!Number.isInteger(max)))return 'invalid';
  if(count){
    const low=Number(count[1]),high=count[3]?Infinity:Number(count[2]??low);
    return min>high||max<low?'different':min>=low&&max<=high?'match':'overlap';
  }
  return kind==='ratio'?(max<2?'match':min>=2?'different':'overlap'):
    (min>120?'match':max<=120?'different':'overlap');
}

export function compareFamilies(stage:Stage,order:string|null,visual:readonly string[],
  evidence:ReadonlyMap<string,ReviewState>,measure:Measures={}){
  const confirmed=(f:string)=>evidence.get(f)==='confirmed';
  const conflict=groups.some(g=>g.filter(confirmed).length>1)||
    [...evidence.values()].includes('contradiction');
  const invalid=profiles.some(p=>p.checks.some(f=>numeric(f,measure)==='invalid'));
  const rows=profiles.map(p=>{
    const matches:string[]=[],different:string[]=[],missing:string[]=[],uncertain:string[]=[];
    for(const f of p.checks){
      const state=numeric(f,measure);
      if(state==='different'||groups.some(g=>g.includes(f)&&g.some(x=>x!==f&&confirmed(x))))different.push(f);
      else if(state==='match'||confirmed(f))matches.push(f);
      else if(state||evidence.has(f))uncertain.push(f);
      else missing.push(f);
    }
    const proposed=visual.includes(p.family);
    const compatible=!order||order===p.order;
    const complete=stage==='adult'&&order===p.order&&!conflict&&!invalid&&matches.length===p.checks.length;
    return {...p,proposed,compatible,matches,different,missing,uncertain,complete};
  }).sort((a,b)=>Number(b.compatible)-Number(a.compatible)||Number(!!a.different.length)-Number(!!b.different.length)
    ||b.matches.length-a.matches.length||Number(b.proposed)-Number(a.proposed)||a.family.localeCompare(b.family));
  const candidates=rows.filter(p=>p.compatible&&!p.different.length&&(p.matches.length||p.proposed||order));
  const next=groups.filter(g=>g.every(f=>!evidence.has(f))).map(g=>{
    const states=candidates.map(p=>p.checks.find(f=>g.includes(f)));
    return {features:[...new Set(states.filter((s):s is string=>!!s))],bits:information(states)};
  }).filter(r=>r.bits>0).sort((a,b)=>b.bits-a.bits);
  // A complete teaching profile alone is insufficient to accept a family.
  return {rows,conflict,invalid,next:stage==='adult'&&!conflict&&!invalid?next[0]:undefined};
}
