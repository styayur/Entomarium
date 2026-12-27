import type { LocalizedText, Taxonomy } from './types';
import { t } from './i18n';
import { shuffled, tr, type Settings, type Task } from './session';

interface Claim {id:string;summary:LocalizedText;sources:string[]}
export interface Branch extends Claim {zh:string;children:string[];grade:string}
export interface Contrast extends Claim {
  orders:string[];title:LocalizedText;prompt:LocalizedText;options:LocalizedText[];answer:number;traits:string[];
}
export interface Phylogeny {
  schema_version:1;root:string;scope:LocalizedText;
  nodes:Branch[];hypotheses:{id:string;children:string[];sources:string[]}[];
  comparisons:Contrast[];sources:Record<string,{url:string;title:string;section:string}>;
}

// Relationships are reconstructed for one hypothesis, never by taxonomy.parent.
export function topology(tree:Taxonomy,scheme:string){
  const data=tree.phylogeny;
  const hypothesis=data.hypotheses.find(h=>h.id===scheme)??data.hypotheses[0];
  const internal=new Map(data.nodes.map(n=>[n.id,n]));
  const tips=new Map(tree.nodes.filter(n=>n.rank==='order').map(n=>[n.name,n]));
  const paths=new Map<string,string[]>(), members=new Map<string,string[]>();
  const children=(key:string)=>key==='Pterygota'?hypothesis.children:internal.get(key)?.children??[];
  function visit(key:string,path:string[]):string[]{
    paths.set(key,[...path,key]);
    const orders=tips.has(key)?[key]:children(key).flatMap(k=>visit(k,[...path,key]));
    members.set(key,orders);return orders;
  }
  visit(data.root,[]);
  const common=(a:string,b:string)=>{
    const second=paths.get(b)??[];
    return paths.get(a)?.filter(k=>second.includes(k)).at(-1);
  };
  return {hypothesis,internal,paths,members,common,tips,children};
}
export function evolutionaryTasks(tree:Taxonomy,c:Settings,orders:Map<string,string>,add:(q:Task)=>void){
  const model=tree.phylogeny;
  const {internal,paths,common,hypothesis}=topology(tree,c.hypothesis);
  const refs=(keys:string[])=>Array.from(new Set(keys)).map(k=>model.sources[k]);
  const base={mediaIds:[],observationIds:[],split:'train' as const};
  const names=[...orders.keys()].sort();
  if(names.length===2){
    const [a,b]=names, node=common(a,b)!;
    const shared=internal.get(node)!;
    const children=node==='Pterygota'?hypothesis.children:shared.children;
    const sisters=children.length===2&&children.includes(a)&&children.includes(b);
    add({...base,mode:'phylogeny',order:a,trait:node,taxa:[orders.get(a)!,orders.get(b)!],
      id:['sisters',hypothesis.id,a,b].join('.'),
      prompt:hypothesis.id+' · '+a+' × '+b+' · '+tr('图上是否直接构成一对姐妹群？','Are these two orders shown as an exclusive sister pair?'),
      answer:sisters?'yes':'no',options:shuffled<[string,string]>([['yes',tr('是','Yes')],['no',tr('图上未显示','Not shown')]]),
      detail:node+' → '+children.join(' · ')+' · '+t(shared.summary),refs:refs([...shared.sources,...hypothesis.sources])});
  }
  for(const [i,a] of names.entries()){
    const path=paths.get(a);
    if(!path)continue;
    if(c.level==='basic'){
      const parent=path.at(-2)!;
      const different=names.find(b=>!paths.get(b)?.includes(parent));
      if(!different)continue;
      const node=internal.get(parent)!;
      add({...base,mode:'phylogeny',order:a,trait:parent,taxa:[orders.get(a)!,orders.get(different)!],
        id:'branch.'+hypothesis.id+'.'+a+'.'+different,
        prompt:hypothesis.id+' · '+tr('哪个目属于 '+parent+'？','Which order is part of '+parent+'?'),
        answer:a,options:shuffled([a,different]).map(k=>[k,k]),
        detail:path.join(' › ')+' · '+t(node.summary),refs:refs([...node.sources,...hypothesis.sources])});
    }else{
      for(const b of names.slice(i+1)){
        const ancestor=common(a,b)!;
        const target=internal.get(ancestor)!;
        const alternatives=paths.get(ancestor)!.slice(0,-1).filter(k=>!c.branch||paths.get(k)?.includes(c.branch));
        if(!alternatives.length)continue;
        add({...base,mode:'phylogeny',order:a,trait:ancestor,taxa:[orders.get(a)!,orders.get(b)!],
          id:['mrca',hypothesis.id,a,b].join('.'),answer:ancestor,
          prompt:hypothesis.id+' · '+a+' × '+b+' · '+tr('图上最近的共同节点是？','Which is the closest shared node shown?'),
          options:shuffled([ancestor,...alternatives.slice(-2)]).map(k=>[k,k]),
          detail:path.join(' › ')+' / '+paths.get(b)!.join(' › ')+' · '+t(target.summary),
          refs:refs([...target.sources,...hypothesis.sources])});
      }
    }
  }
  for(const example of model.comparisons){
    if(!example.orders.every(k=>orders.has(k)))continue;
    add({...base,mode:'contrast',order:example.orders[0],id:'contrast.'+example.id,trait:example.traits[0],
      taxa:example.orders.map(k=>orders.get(k)!),prompt:t(example.prompt),answer:'option'+example.answer,
      options:shuffled(example.options.map((v,i):[string,string]=>['option'+i,t(v)])),
      detail:t(example.summary),refs:refs(example.sources)});
  }
}
