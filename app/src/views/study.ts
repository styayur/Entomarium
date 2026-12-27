import { t } from '../core/i18n';
import { adultKeyApplicable } from '../core/key';
import { getDataset, getMedia } from '../core/store';
import { verifiedData } from '../core/verified';
import type { Media, TaxonomyNode } from '../core/types';
import type { Bank } from './practice';
import { stageLink, records } from './stageRecords';
import type { Ecology } from './ecology';
import { renderMorphology } from './morphology';
import { renderNetwork, type Graph } from './network';
import '../styles/network.css';
import '../styles/study.css';

const tr=(zh:string,en:string)=>t({'zh-CN':zh,en});
const enc=encodeURIComponent;
function el<K extends keyof HTMLElementTagNameMap>(tag:K,label='',cls=''){
  const n=document.createElement(tag);
  n.textContent=label;
  n.className=cls;
  return n;
}
function link(label:string,url:string,cls=''){
  const a=el('a',label,cls);
  a.href=url;
  if(url.startsWith('https://')){a.target='_blank';a.rel='noopener noreferrer';}
  return a;
}
function lineage(m:Media){
  const {taxonomy}=getDataset();
  const index=new Map(taxonomy.nodes.map(n=>[n.id,n]));
  const path:TaxonomyNode[]=[];
  let n=index.get(m.taxon_id);
  while(n && !path.includes(n)){
    path.unshift(n);
    n=n.parent ? index.get(n.parent) : undefined;
  }
  const row=el('nav','','study-path');
  row.setAttribute('aria-label',tr('分类路径','Taxonomic path'));
  row.append(link(tr('标本馆','Collection'),'#/collection'));
  for(const entry of path)row.append(' / ',link(entry.zh?tr(entry.zh,entry.name):entry.name,'#/tree?taxon='+enc(entry.id)));
  row.append(el('small','#'+m.source_record_id));
  return row;
}

function lessons(root:HTMLElement,m:Media,bank:Bank){
  const items=bank.items.filter(q=>q.split==='train' && q.mediaIds.includes(m.media_id) && q.mediaIds.every(id=>getMedia(id)));
  const modes=[
    ['discovery',tr('探索特征','Discover traits')],['recognition',tr('辨识','Recognise')],
    ['reasoning',tr('形态推理','Reason from form')],['blind',tr('盲检索','Blind key')],
    ['differential',tr('差异辨识','Compare forms')],
  ];
  const list=el('div','','study-train');
  if(items.length){
    list.append(el('p',tr('用这张照片练习','Practise with this photograph')));
    for(const [id,name] of modes){
      if(items.some(q=>q.mode===id))list.append(link(name,'#/practice?mode='+id+'&media='+enc(m.media_id),'chip'));
    }
  }else{
    list.append(el('p',tr('本图没有可用的常规练习。','No training exercise for this photograph.'),'muted'),
      link(tr('另选练习','Explore other exercises')+' →','#/practice'));
  }
  root.replaceChildren(list);
}

function field(root:HTMLElement,m:Media,db:Ecology){
  const id=m.taxon_id;
  const records=db.facts.filter(x=>x.taxon_id===id);
  const item=records.find(x=>x.topic==='habitat')||records[0];
  if(item){
    root.append(el('p',t(item.summary)),el('p',t(item.region)+' · '+t(item.limit),'muted'));
    for(const ref of item.sources){
      const source=db.sources[ref];
      root.append(link(source.title+' ↗',source.url,'study-cite'));
    }
  }else root.append(el('p',tr('暂无经核对的物种生态资料。','No reviewed species account yet.'),'muted'));
  const path='#/ecology?taxon='+enc(id)+'&media='+enc(m.media_id);
  root.append(link(tr('生态与观察记录','Ecology & observations')+' →',path,'study-eco'));
  const lessons=db.supplement.records.filter(x=>x.taxon_id===id);
  const exercise=db.supplement.exercises.find(q=>lessons.some(x=>q.record_ids.includes(x.id)));
  if(exercise) root.append(link(tr('相关生态练习','Related field exercise')+' →',
    '#/ecology?game='+exercise.mode+'&item='+enc(exercise.id),'study-field'));
}

export function renderStudy(root:HTMLElement){
  const {taxonomy,media,manifest}=getDataset();
  const p=new URLSearchParams(location.hash.split('?')[1]);
  const selected=p.get('media');
  if(selected!==null&&!getMedia(selected)){
    const warning=el('p',tr('此照片已下架或未保存到本机。','This photograph is unavailable or not saved on this device.'));
    warning.setAttribute('role','alert');
    root.append(warning,link(tr('浏览可用标本','Browse available specimens'),'#/collection'));
    return;
  }
  const header=el('div'), panel=el('section','','study-panel');
  let active='';
  renderMorphology(root,(m)=>{
    if(m.media_id===active)return;
    active=m.media_id;
    const target=active===selected ? p.get('node')||'' : '';
    header.replaceChildren(lineage(m));
    const notes=el('div','','study-links');
    const network=el('div','','study-network');
    const train=el('div'), account=el('div');
    panel.replaceChildren(notes,network);
    const context=el('article');
    const taxon=taxonomy.nodes.find(n=>n.id===m.taxon_id);
    context.append(el('h3',tr('鉴定边界','Identification limits')));
    const note=!m.species?tr('种级身份未确认。','Species unresolved.'):
      taxon?.status==='aligned'?tr('来源名称已与名录核对。照片本身不足以确认物种。','The source name was checked against the checklist. The image alone cannot confirm species.') :
      tr('保留来源鉴定，名称仍待核对。','Source determination retained. Name under review.');
    context.append(el('p',note));
    if(adultKeyApplicable(m)){
      context.append(link(tr('成虫目级检索','Adult order key')+' →','#/key?media='+enc(active),'study-key'));
      if(taxonomy.families.some(f=>f.order===m.order&&[f.left.family,f.right.family].includes(m.family||''))){
        context.append(link(tr('科级代表型','Family examples')+' →','#/family?order='+enc(m.order)));
      }
    }
    context.append(link(tr('演化位置','Phylogenetic position')+' →','#/phylogeny?A='+enc(m.order)+'&branch='+enc(m.order)));
    const tasks=el('article');
    tasks.append(el('h3',tr('比较与练习','Compare & practise')),train);
    const other=m.pair&&m.pair_side&&media.find(x=>x.pair===m.pair&&x.pair_side&&x.pair_side!==m.pair_side);
    if(other)tasks.append(link(tr('对照易混标本','Compare the lookalike')+' →',
      '#/study?media='+enc(active)+'&with='+enc(other.media_id),'study-pair'));
    const nature=el('article');
    nature.append(el('h3',tr('物种生态','Species ecology')),account);
    notes.append(context,tasks,nature);
    const unavailable=(area:HTMLElement)=>()=>area.replaceChildren(el('p',tr('资料无法校验。请联网刷新。','Cannot verify data. Reconnect and reload.'),'caveat'));
    if(m.species){
      verifiedData<Ecology>('ecology').then(db=>{
        field(account,m,db);
        if(records().has(m.taxon_id))nature.append(stageLink(m.taxon_id));
        if(db.ontogeny.cycles.some(c=>c.taxon_id===m.taxon_id))nature.append(
          link(tr('生命周期','Life history')+' →','#/ontogeny?taxon='+enc(m.taxon_id)+'&stage='+(m.life_stage||'')));
      }).catch(unavailable(account));
    }else account.append(el('p',tr('鉴定未到种，不能套用物种生态。','Species ecology requires a resolved species.')));
    verifiedData<Bank>('practice').then(db=>lessons(train,m,db)).catch(unavailable(train));
    network.append(el('p',tr('正在核对关联记录…','Checking linked records…'),'muted'));
    verifiedData<Graph>('graph',true).then(graph=>{
      if(graph.version!==manifest.version)throw Error('Wrong graph version');
      network.replaceChildren(el('h2',tr('关联证据','Linked evidence'),'section-title'));
      renderNetwork(network,graph,target,m.media_id);
      network.append(link(tr('开放数据目录','Open data index')+' ↗',import.meta.env.BASE_URL+'api/v1/index.json','study-index'));
    }).catch(unavailable(network));
  });
  if(active){
    root.prepend(header);
    root.querySelector('.wb-panes')!.after(panel);
  }
}
