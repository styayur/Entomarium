import { t } from './i18n';
import type { LocalizedText } from './types';
import { tr, shuffled, type Task, type Settings } from './session';
import { getDataset, getMedia } from './store';

type Source={title:string;url:string;section:string};
export interface Cycle{
  id:string;taxon_id:string;scientific_name:string;metamorphosis:string;stages:string[];
  summary:LocalizedText;limit:LocalizedText;sources:string[];
  notes:{stage:string;summary:LocalizedText;sources:string[]}[];
  views:{stage:string;media_id:string}[];
}
export interface Development{cycles:Cycle[];sources:Record<string,Source>}
export function stages():Record<string,string>{return {
  egg:tr('卵','Egg'),larva:tr('幼虫','Larva'),pupa:tr('蛹','Pupa'),nymph:tr('若虫','Nymph'),
  juvenile:tr('幼体','Juvenile'),adult:tr('成虫','Adult'),
};}
export function forms():Record<string,string>{return {
  complete:tr('完全变态','Complete'),incomplete:tr('不完全变态','Incomplete'),ametabolous:tr('无变态','Ametabolous')
};}
export function selectCycles(data:Development,c:Settings){
  return data.cycles.filter(r=>c.taxa.includes(r.taxon_id)&&(!c.stage||r.stages.includes(c.stage))
    &&(!c.form||c.form===r.metamorphosis));
}
export function cycleTasks(data:Development,c:Settings,add:(q:Task)=>void){
  const stagesById=stages(), labels=forms(),rows=selectCycles(data,c);
  const tree=new Map(getDataset().taxonomy.nodes.map(n=>[n.id,n]));
  for(const r of rows){
    let node=tree.get(r.taxon_id)!;
    while(node.rank!=='order')node=tree.get(node.parent!)!;
    const base={order:node.name,split:'train' as const,mediaIds:[],observationIds:[],taxa:[r.taxon_id],
      detail:t(r.summary)+' '+t(r.limit),refs:r.sources.map(k=>data.sources[k])};
    const advanced=c.level==='advanced';
    if(c.format!=='sequence'){
      for(const v of r.views){
        const m=getMedia(v.media_id);
        if(!m||c.stage&&v.stage!==c.stage)continue;
        const choices=advanced?Object.keys(stagesById):r.stages;
        add({...base,id:'stage.'+v.media_id,mode:'stage',trait:'stage.'+v.stage,mediaIds:[v.media_id],
          observationIds:[m.source_record_id],answer:v.stage,options:shuffled(choices).map(k=>[k,stagesById[k]]),
          prompt:tr('这次观察记录的是哪个发育阶段？','Which life stage was recorded for this observation?'),
          detail:r.scientific_name+' · '+base.detail,refs:[...base.refs,{title:tr('来源观察','Observation'),url:m.source_page_url}]});
      }
      if(!advanced){
        add({...base,id:'metamorphosis.'+r.id,mode:'cycle',trait:'form.'+r.metamorphosis,
          prompt:r.scientific_name+' · '+tr('属于哪种发育类型？','Which type of development?'),
          answer:r.metamorphosis,options:shuffled(Object.entries(labels))});
      }else{
        const other=rows.find(o=>!o.stages.includes('pupa'));
        if(other&&r.stages.includes('pupa')){
          add({...base,mode:'cycle',trait:'stage.pupa',id:'compare.'+r.id+'.'+other.id,taxa:[r.taxon_id,other.taxon_id],
            prompt:tr('哪个物种有蛹期？','Which species has a pupal stage?'),
            answer:r.stages.includes('pupa')?r.id:other.id,options:shuffled([r,other]).map(o=>[o.id,o.scientific_name]),
            detail:r.scientific_name+' · '+t(r.summary)+' '+other.scientific_name+' · '+t(other.summary),
            refs:[...base.refs,...other.sources.map(k=>data.sources[k])]});
        }
      }
    }
    if(c.format==='any'||c.format==='sequence'){
      const candidates=shuffled(r.stages);
      if(candidates.join('.')===r.stages.join('.'))candidates.reverse();
      add({...base,id:'sequence.'+r.id,mode:'cycle',trait:'form.'+r.metamorphosis,sequence:r.stages,
        prompt:r.scientific_name+' · '+tr('从卵开始，按发育顺序选择。','Select in developmental order from the egg.'),
        answer:r.stages.join('.'),options:candidates.map(k=>[k,stagesById[k]])});
    }
  }
}
