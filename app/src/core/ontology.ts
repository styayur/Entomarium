export const relations=['is-a','part-of','located-in','homologous-to','has-character','has-state',
  'applicable-to','observed-in','supported-by','depicts','source','about','related-term',
  'parent-taxon','subject','object'] as const;
type Relation=typeof relations[number];
export type Concept={'@id':string;'@type':string;label?:string;zh?:string;code?:string;trait?:string;
  definition?:string;title?:string;url?:string;media?:string;version?:string;scope?:string;limit?:string;
  status?:string;sex?:string;stage?:string;order?:string;
  statement?:{en?:string;zh?:string};citations?:{url:string;title:string}[]} & Partial<Record<Relation,string[]>>;

export function indexGraph(entries:Concept[]){
  const nodes=new Map(entries.map(n=>[n['@id'],n]));
  const reverse=new Map<string,Map<Relation,Concept[]>>();
  if(nodes.size!==entries.length)throw Error('Duplicate concept');
  for(const node of entries)for(const relation of relations)for(const target of node[relation]??[]){
    if(!nodes.has(target))throw Error('Unresolved graph edge');
    const map=reverse.get(target)??new Map<Relation,Concept[]>();
    const refs=map.get(relation)??[];
    refs.push(node);map.set(relation,refs);reverse.set(target,map);
  }
  function ancestors(id:string,relation:'is-a'|'part-of'){
    const seen=new Set([id]),result:Concept[]=[];
    for(const key of seen)for(const next of nodes.get(key)?.[relation]??[]){
      if(!seen.has(next)){seen.add(next);result.push(nodes.get(next)!);}
    }
    return result;
  }
  return {nodes,ancestors,reverse};
}

export type Stage='adult'|'subimago'|'nymph'|'larva'|'egg'|'pupa'|'immature'|'unknown';
type State={kind:'unknown'|'absent'|'not-applicable'|'conflicting'}|
  {kind:'observed'|'uncertain'|'variable';values:(string|boolean)[]}|
  {kind:'range';min:number;max:number;unit:string};
type Scope={stages?:Stage[];sex?:string;taxon?:string;exceptions?:string[]};
type Context={stage:Stage;sex?:string;lineage:string[]};

export function applicable(scope:Scope,ctx:Context){
  if(scope.exceptions?.some(t=>ctx.lineage.includes(t)))return false;
  if(scope.taxon&&!ctx.lineage.includes(scope.taxon))return false;
  if(scope.sex&&scope.sex!==ctx.sex)return false;
  return !scope.stages||scope.stages.includes(ctx.stage);
}

export function compareStates(a:State,b:State){
  if(a.kind==='not-applicable'||b.kind==='not-applicable')return 'not-applicable';
  if(a.kind==='conflicting'||b.kind==='conflicting')return 'conflicting';
  if(a.kind==='unknown'||b.kind==='unknown')return 'unknown';
  if(a.kind==='range'||b.kind==='range'){
    if(a.kind!=='range'||b.kind!=='range'||!a.unit||a.unit!==b.unit||
      ![a.min,a.max,b.min,b.max].every(Number.isFinite)||a.min>a.max||b.min>b.max)return 'unknown';
    return a.max<b.min||b.max<a.min?'conflicting':a.min>=b.min&&a.max<=b.max?'match':'possible';
  }
  if(a.kind==='absent'&&b.kind==='absent')return 'match';
  if(a.kind==='variable'||b.kind==='variable'||a.kind==='uncertain'||b.kind==='uncertain')
    return 'values'in a&&'values'in b&&a.values.some(v=>b.values.includes(v))?'possible':'unknown';
  if(a.kind==='absent'||b.kind==='absent')return 'conflicting';
  if(!('values'in a&&'values'in b)||!a.values.length||!b.values.length)return 'unknown';
  const shared=a.values.filter(v=>b.values.includes(v));
  return !shared.length?'conflicting':shared.length===a.values.length?'match':'possible';
}
