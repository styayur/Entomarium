import { evidenceTasks } from './evidence';
import { topology, evolutionaryTasks } from './phylogeny';
import { cycleTasks, selectCycles, type Development } from './cycles';
import type { Dataset, Media, TaxonomyNode } from './types';
import { getProgress, learningSummary, isUnseen, type PracticeRef } from './learning';
import { t } from './i18n';
import type { Bank } from '../views/practice';
import type { Supplement } from '../views/fieldGame';

export const tr = (zh:string,en:string) => t({'zh-CN':zh,en});
export const ranks = () => ({order:tr('目','Order'), family:tr('科','Family'), genus:tr('属','Genus'), species:tr('种','Species')});
export interface Settings {
  branch:string;hypothesis:string;stage:string;form:string;taxa:string[]; topic:string; rank:keyof ReturnType<typeof ranks>; format:string;
  level:string; count:number; review:string; unseen:boolean;
}
export interface Task extends PracticeRef {
  taxa:string[]; prompt:string; answer:string; options:[string,string][];
  detail:string; refs:{title:string;url:string}[]; spot?:string; typed?:boolean;sequence?:string[];
}
export function shuffled<T>(values:T[]) {
  const copy=values.slice();
  for(let i=copy.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [copy[i],copy[j]]=[copy[j],copy[i]];
  }
  return copy;
}
export function ancestry(nodes:TaxonomyNode[]) {
  const paths=new Map<string,Map<string,TaxonomyNode>>();
  const index=new Map(nodes.map(n=>[n.id,n]));
  for(const leaf of nodes.filter(n=>n.rank==='species' && n.count)){
    let node:TaxonomyNode|undefined=leaf;
    const path=new Map<string,TaxonomyNode>();
    while(node){
      path.set(node.rank,node);
      node=index.get(node.parent||'');
    }
    paths.set(leaf.id,path);
  }
  return paths;
}
export function buildSession(ds:Dataset,bank:Bank,field:Supplement,c:Settings,development:Development) {
  const paths=ancestry(ds.taxonomy.nodes);
  const scope=c.form||c.stage?selectCycles(development,c).map(r=>r.taxon_id):c.taxa;
  const members=c.branch?topology(ds.taxonomy,c.hypothesis).members.get(c.branch)??[]:null;
  const chosen=new Set(scope.filter(id=>paths.has(id)&&(!members||members.includes(paths.get(id)!.get('order')!.name))));

  const photos=new Map(ds.media.map(m=>[m.media_id,m]));
  const pool:Task[]=[];
  const wants=(mode:string)=>c.topic==='mixed'||mode===c.topic;
  const last=getProgress().quizAnswers, scores=learningSummary().byTrait;
  const heldOut=new Set(bank.items.filter(q=>q.split==='test').flatMap(q=>q.observationIds));
  for(const item of ds.quizzes.filter(q=>q.split==='test')){
    for(const id of item.media_ids){
      const m=photos.get(id);
      if(m)heldOut.add(m.source_record_id);
    }
  }
  function add(q:Task) {
    // "Unseen" filters the training pool. It never unlocks the transfer bank.
    if(q.split!=='train'||q.observationIds.some(id=>heldOut.has(id)))return;
    if(!wants(q.mode)||!q.taxa.length||!q.taxa.every(id=>chosen.has(id)))return;
    if(c.format==='sequence'&&!q.sequence)return;
    if(c.stage&&q.mode!=='cycle'&&(!q.mediaIds.length||q.mediaIds.some(id=>photos.get(id)?.life_stage!==c.stage)))return;
    if(c.review==='errors'&&last[q.id]?.correct!==false)return;
    const score=scores[q.trait];
    if(c.review==='weak'&&(!score||score.correct/score.answered>=0.75))return;
    if(c.unseen&&(!q.mediaIds.length||!isUnseen(q)))return;
    if(c.format==='typed'&&!q.typed)return;
    if(c.format==='choice'&&q.typed)return;
    if(!q.typed&&q.options.length<2)return;
    pool.push(q);
  }
  if(wants('phylogeny')||wants('contrast')){
    const subjects=new Map([...chosen].map(id=>[paths.get(id)!.get('order')!.name,id]));
    evolutionaryTasks(ds.taxonomy,c,subjects,add);
  }
  if(wants('evidence'))evidenceTasks(ds,bank,c.level==='advanced',add);
  if(wants('cycle')||wants('stage'))cycleTasks(development,c,add);
  const names=new Map<string,TaxonomyNode>();
  for(const id of chosen){
    const n=paths.get(id)?.get(c.rank);
    if(n&&(c.rank!=='species'||n.status==='aligned'))names.set(n.id,n);
  }
  // A selected leaf never silently expands the candidate set.
  function classify(id:string,photo?:Media){
    const path=paths.get(id)!;
    const species=path.get('species')!, node=path.get(c.rank);
    if(!node||(!photo&&c.rank==='species'))return;
    if(c.rank==='species'&&species.status!=='aligned')return;
    const mode=photo?'identify':'taxonomy';
    if(!wants(mode))return;
    const other=[...names.values()].filter(n=>n.id!==node.id&&n.name!==node.name);
    const near=other.filter(n=>n.parent===node.parent);
    const count=c.level==='advanced'?4:2;
    const options=shuffled(c.level==='advanced'?near:other).slice(0,count-1);
    const typed=c.format==='typed'||(c.format==='any'&&!options.length);
    if(!typed&&options.length<count-1)return;
    const rank=ranks()[c.rank];
    add({id:['custom',mode,c.rank,photo?.media_id||id].join('.'),mode,order:path.get('order')!.name,
      trait:node.id,mediaIds:photo?[photo.media_id]:[],observationIds:photo?[photo.source_record_id]:[],
      split:'train',taxa:[id],typed,answer:node.id,
      prompt:photo?tr('来源记录中的'+rank+'名是什么？','Which '+rank.toLowerCase()+' is recorded for this photograph?'):
        tr(species.name+' 属于哪个'+rank+'？','Which '+rank.toLowerCase()+' contains '+species.name+'?'),
      options:shuffled([node,...options]).map(n=>[n.id,n.name]),
      detail:[...path.values()].reverse().map(n=>n.name).join(' › ')+' · '+species.status+' · '+
        tr('按来源谱系核对。单张图片不能独立确证物种。','Source lineage. One view alone cannot confirm species identity.'),
      refs:[{title:species.name,url:species.reference||'https://www.inaturalist.org/taxa/'+id.split(':')[1]}]});
  }
  if(wants('taxonomy'))for(const id of chosen)classify(id);
  if(wants('identify'))for(const m of ds.media){
    if(chosen.has(m.taxon_id)&&(m.review?.approved_for?.includes('quiz')||ds.taxonomy.recordViews?.includes(m.media_id)))classify(m.taxon_id,m);
  }
  for(const item of bank.items){
    if(item.mode!==(c.level==='advanced'?'reasoning':'discovery'))continue;
    const m=photos.get(item.mediaIds[0]);
    if(!m)continue;
    const trait=(id:string)=>ds.atlas.traits.find(v=>v.id===id)!;
    const correct=trait(item.answer);
    add({...item,mode:'morphology',taxa:[m.taxon_id],
      prompt:tr('哪项描述符合标注处？','Which option fits the marked region?'),
      options:shuffled(item.options).map(id=>[id,t(item.mode==='discovery'?trait(id).name:trait(id).definition)]),
      detail:t(correct.definition)+' '+t(correct.limit),refs:correct.sources.map(k=>ds.atlas.sources[k])});
  }
  for(const ex of field.exercises){
    if((c.level==='advanced')!==['relationship','morphology_function'].includes(ex.mode))continue;
    const records=field.records.filter(r=>ex.record_ids.includes(r.id));
    const taxa=records.flatMap(r=>[r.taxon_id,r.from?.taxon_id,r.to?.taxon_id].filter((x):x is string=>!!x));
    const m=ex.media_id?photos.get(ex.media_id):undefined;
    if((ex.media_id&&!m)||!taxa.length||!paths.has(taxa[0]))continue;
    if(records.length!==ex.record_ids.length||records.some(r=>[r,r.from,r.to].some(s=>{
      if(!s)return false;
      const leaf=paths.get(s.taxon_id)?.get('species');
      return leaf?.status!=='aligned'||leaf.name!==s.scientific_name;
    })))continue;
    if(m&&(!ex.hotspot_ids?.length||!ex.hotspot_ids.every(id=>ds.atlas.hotspots.some(h=>
      h.id===id&&h.media_id===m.media_id&&h.verification==='visual-checked'&&ex.trait_ids?.includes(h.trait_id)))))continue;
    add({id:'field.'+ex.id,mode:'ecology',order:paths.get(taxa[0])!.get('order')!.name,trait:'field.'+ex.mode,
      mediaIds:m?[m.media_id]:[],observationIds:m?[m.source_record_id]:[],split:'train',taxa,
      spot:ex.hotspot_ids?.[0],prompt:t(ex.prompt),answer:ex.answer_id,options:shuffled(ex.options).map(v=>[v.id,t(v.label)]),
      detail:t(ex.explanation),refs:ex.sources.map(k=>field.sources[k])});
  }
  const used=new Set<string>(), ids=new Set<string>();
  const queue:Task[]=[];
  // Interleave topics so large photo banks cannot crowd out smaller cited exercise sets.
  const groups=new Map<string,Task[]>();
  for(const q of shuffled(pool)){
    if(!groups.has(q.mode))groups.set(q.mode,[]);
    groups.get(q.mode)!.push(q);
  }
  function* rounds(){
    while(groups.size){
      for(const [mode,bucket] of shuffled([...groups])){
        yield bucket.pop()!;
        if(!bucket.length)groups.delete(mode);
      }
    }
  }
  for(const q of rounds()){
    if(ids.has(q.id)||q.observationIds.some(id=>used.has(id)))continue;
    ids.add(q.id);
    q.observationIds.forEach(id=>used.add(id));
    queue.push(q);
    if(queue.length>=c.count)break;
  }
  return queue;
}
