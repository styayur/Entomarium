import type { Atlas, MorphologyPayload, TeachingClaim } from './types';
import matrix from '../../../data/morphology/character-matrix.json' with { type:'json' };

export const matrixVersion = matrix.version;
export type Evidence = 'observed'|'literature'|'variable'|'unknown'|'inapplicable'|'disputed';
type Pair = [string,string];
interface Character { name:Pair; values:Record<string,Pair>; exclusive?:boolean }
const pair=(v:string[]):Pair=>{
  if(v.length!==2||v.some(text=>!text.trim()))throw Error('Missing character label');
  return [v[0],v[1]];
};
export const characters:Record<string,Character>=Object.fromEntries(Object.entries(matrix.characters)
  .map(([axis,row])=>[axis,{...row,name:pair(row.name),
    values:Object.fromEntries(Object.entries(row.values).map(([k,text])=>[k,pair(text)]))}]));
type Row = [string,string,string,'variable'?];
const immatureRows=matrix.immature as Row[];
export const immatureAxes=new Set(immatureRows.map(r=>r[1].split(':')[0]));
const rows=matrix.adult as Row[];

export interface Cell {axis:string;value:string;evidence:Evidence;claim:TeachingClaim}
export interface Form {order:string;trait:string;cells:Cell[];immature:Cell[]}
export function buildMatrix(atlas:Atlas, morphology:MorphologyPayload):Form[] {
  const claims=new Map(morphology.claims.map(c=>[c.id,c]));
  return atlas.key.map(key=>{
    const bind=(data:Row[])=>data.filter(r=>r[0]===key.order).map(([order,input,suffix,status]):Cell=>{
      const [axis,value]=input.split(':');
      const claim=claims.get('claim.order.'+order.toLowerCase()+'.'+suffix);
      if(!claim || claim.order!==order || claim.status!=='source_checked' || !claim.sources.length
          || !characters[axis]?.values[value])throw Error('Unbound character '+input);
      return {axis,value,claim,evidence:status??'literature'};
    });
    const cells=bind(rows);
    if(!cells.length)throw Error('No cited form for '+key.order);
    return {order:key.order,trait:key.trait_id,cells,immature:bind(immatureRows)};
  });
}

export interface Judgment {axis:string;value:string;evidence:'observed'|'unknown'|'inapplicable'|'disputed'}
export function diagnose(forms:Form[], trail:Judgment[]) {
  const facts=new Map<string,string>();
  let invalid=false;
  for(const {axis,value,evidence} of trail){
    if(evidence!=='observed')continue;
    if(!Object.hasOwn(characters,axis)||!Object.hasOwn(characters[axis].values,value)||
      (facts.has(axis)&&facts.get(axis)!==value))invalid=true;
    else facts.set(axis,value);
  }
  const stage=facts.get('stage');
  if(stage==='adult'&&[...facts.keys()].some(axis=>immatureAxes.has(axis)))invalid=true;
  const applicable=stage==='adult'&&!invalid;
  const candidates=forms.map(form=>{
    const matches:Cell[]=[],conflicts:Cell[]=[];
    const unresolved:string[]=[];
    if(applicable)for(const [axis,value] of facts){
      if(axis==='stage'||immatureAxes.has(axis))continue;
      const cells=form.cells.filter(c=>c.axis===axis&&['literature','observed','variable'].includes(c.evidence));
      const hit=cells.find(c=>c.value===value);
      if(hit)matches.push(hit);
      else if(characters[axis].exclusive && cells.length===1 && cells[0].evidence!=='variable')conflicts.push(cells[0]);
      else unresolved.push(axis);
    }
    return {...form,matches,conflicts,unresolved};
  });
  const retained=candidates.filter(c=>!c.conflicts.length);
  // Rank supported forms by observed structural axes only. An undocumented
  // state neither earns support nor reduces the score. Keep ties visible.
  const support=(c:typeof candidates[number])=>c.matches.filter(m=>m.axis!=='habit').length;
  const supported=retained.filter(c=>support(c)>0).sort((a,b)=>support(b)-support(a));
  // A shared state or behaviour alone never establishes even an order.
  const leading=supported.filter(c=>c.matches.filter(m=>m.axis!=='habit'&&m.evidence!=='variable').length>=2);
  const tentative=leading.length===1 && supported.length===1 ? leading[0].order : null;
  const ranked=supported.map(c=>({order:c.order,axes:support(c)}));
  const skipped=new Set(trail.map(a=>a.axis));
  const coverage=Object.keys(characters).filter(k=>!skipped.has(k)&&k!=='habit'&&k!=='stage').map(axis=>{
    const cells=retained.flatMap(c=>c.cells.filter(f=>f.axis===axis&&f.evidence==='literature'));
    // Only count pairs for which the two supported reference forms have
    // incompatible documented states. No priors or missing-data penalties.
    const contrast=characters[axis].exclusive?supported.flatMap(form=>{
      const row=form.cells.filter(c=>c.axis===axis);
      return row.length===1&&row[0].evidence==='literature'?[{order:form.order,cell:row[0]}]:[];
    }):[];
    const splitPairs=contrast.reduce((n,a,i)=>n+contrast.slice(i+1).filter(b=>b.cell.value!==a.cell.value).length,0);
    return {axis,known:cells.length,states:new Set(cells.map(c=>c.value)).size,splitPairs,
      contrast:splitPairs?contrast:[]};
  }).filter(c=>c.known>0).sort((a,b)=>b.splitPairs-a.splitPairs||b.states-a.states||b.known-a.known);
  const reading=stage==='immature'&&!invalid?forms.flatMap(form=>
    form.immature.filter(c=>facts.get(c.axis)===c.value)):[];
  return {applicable,invalid,tentative,supported,ranked,retained,candidates,reading,next:applicable?coverage[0]:undefined};
}

