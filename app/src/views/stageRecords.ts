import { getDataset } from '../core/store';
import { tr } from '../core/session';
import { stages, forms, type Development } from '../core/cycles';
import { t } from '../core/i18n';
import { createImageViewer } from '../components/imageView';
import { credit } from './morphology';
import type { Media } from '../core/types';

export function records(){
  const {taxonomy,media}=getDataset();
  const species=new Set(taxonomy.nodes.filter(n=>n.rank==='species').map(n=>n.id));
  const bySpecies=new Map<string,Map<string,Media[]>>();
  for(const m of media){
    if(taxonomy.imageObservations?.[m.media_id]?.view==='trace'||!species.has(m.taxon_id)||!m.life_stage||!m.annotation_source||
      !['cc0','cc-by'].includes(m.observation_license||'')||m.identification_confidence!=='research_grade')continue;
    const rows=bySpecies.get(m.taxon_id)??new Map<string,Media[]>();
    const views=rows.get(m.source_record_id)??[];
    views.push(m);
    rows.set(m.source_record_id,views);
    bySpecies.set(m.taxon_id,rows);
  }
  return bySpecies;
}

export function stageLink(id=''){
  const link=document.createElement('a');
  link.href='#/ontogeny?observations='+encodeURIComponent(id);
  link.textContent=tr('虫态观察档案','Stage records')+' →';
  return link;
}

export function stageRecords(page:HTMLElement, id:string, {cycles,sources}:Development){
  const data=records();
  const labels=stages();
  labels.teneral=tr('初羽化','Teneral');
  labels.subimago=tr('亚成虫','Subimago');
  const species=[...data].map(([key,map])=>({key,rows:[...map.values()]}))
    .sort((a,b)=>a.rows[0][0].species.localeCompare(b.rows[0][0].species));
  const link=(href:string,text:string)=>{
    const a=document.createElement('a');a.href=href;a.textContent=text;return a;
  };
  const heading=document.createElement('h1');
  heading.className='section-title';
  heading.textContent=tr('虫态观察档案','Stage records');
  const list=document.createElement('select');
  list.setAttribute('aria-label',tr('有虫态注释的物种','Species with stage records'));
  const top=document.createElement('header');
  top.className='learn-head';
  top.append(heading,list,link('#/ontogeny',tr('文献生活史','Published life histories')));
  page.replaceChildren(top);
  const active=species.find(x=>x.key===id)??(!id?species[0]:undefined);
  const aligned=new Set(getDataset().taxonomy.nodes.filter(n=>n.status==='aligned').map(n=>n.id));
  for(const {key,rows} of species)list.add(new Option(rows[0][0].species+' · '+rows.length+
    (aligned.has(key)?'':tr(' · 来源用名待核',' · name under review')),key));
  list.onchange=()=>{location.hash=stageLink(list.value).hash;};
  if(!active){
    list.selectedIndex=-1;
    page.append(tr('当前馆藏中没有可用的虫态记录。','No stage record available in this collection.'));
    return;
  }
  list.value=active.key;
  const {rows,key}=active;
  const taxon=encodeURIComponent(key);
  const order=encodeURIComponent(rows[0][0].order);
  const nav=document.createElement('nav');
  nav.className='cycle-path';
  nav.append(link('#/tree?taxon='+taxon,tr('分类','Taxonomy')),
    link('#/ecology?taxon='+taxon,tr('生态与分布','Ecology & distribution')),
    link('#/phylogeny?branch='+order+'&A='+order,tr('演化位置','Phylogeny')));
  const cycle=cycles.find(c=>c.taxon_id===key);
  if(cycle)nav.append(link('#/ontogeny?taxon='+taxon,tr('本种生活史','Life history for this species')));
  const intro=document.createElement('p');
  intro.textContent=tr('每项是一条独立观察。同一记录的多图共用虫态和性别注释，未逐图确认。不要据此推断连续发育或雌雄差异。',
    'Each entry is an independent record. Stage and sex apply to the observation as a whole. These views cannot establish development of one individual or sexual dimorphism.');
  const panes=document.createElement('div');
  panes.className='cycle-plate';
  page.append(nav,intro);
  if(cycle){
    const sequence=document.createElement('section');
    sequence.className='cycle-evidence';
    const title=document.createElement('h2');
    title.textContent=tr('文献顺序与馆藏记录数','Published sequence and record counts')+' · '+forms()[cycle.metamorphosis];
    const steps=document.createElement('ol');
    for(const stage of cycle.stages){
      const count=rows.filter(([m])=>m.life_stage===stage).length;
      const step=document.createElement('li');
      step.append(link('#/ontogeny?taxon='+taxon+'&stage='+stage,labels[stage]),' · ',
        count?String(count):tr('未收录','No record'));
      steps.append(step);
    }
    sequence.append(title,steps,t(cycle.limit));
    page.append(sequence);
  }
  page.append(panes);
  const selection:HTMLSelectElement[]=[];
  const warning=document.createElement('p');
  warning.setAttribute('role','status');
  page.append(warning);
  function addPane(initial:number){
    const pane=document.createElement('section');
    pane.className='cycle-view';
    const choose=document.createElement('select');
    choose.setAttribute('aria-label',panes.children.length?tr('对照记录','Comparison record'):tr('观察记录','Observation record'));
    for(const [i,[m]] of rows.entries()){
      const sex=m.life_stage==='egg'?tr('不对卵标性别','Sex not assigned to eggs'):
        m.sex==='male'?tr('雄','Male'):m.sex==='female'?tr('雌','Female'):tr('性别未注','Sex unrecorded');
      choose.add(new Option([String(i+1),labels[m.life_stage!]||m.life_stage,sex].join(' · ')));
    }
    choose.selectedIndex=initial;
    selection.push(choose);
    const frame=document.createElement('div');
    function show(i:number){
      const views=rows[choose.selectedIndex], m=views[i];
      const viewer=createImageViewer(m,{showFull:true});
      viewer.querySelector('img')!.alt=m.species+' · '+choose.value;
      frame.replaceChildren(viewer,credit(m),
        link(m.annotation_source!,tr('来源','Source')+' #'+m.source_record_id),' · ',
        link('#/study?media='+encodeURIComponent(m.media_id),tr('标本工作台','Study specimen')));
      const note=cycle?.notes.find(n=>n.stage===m.life_stage);
      if(note){
        const text=document.createElement('p');
        text.textContent=tr('文献记载','Published account')+' · '+t(note.summary)+' ';
        for(const key of note.sources)text.append(link(sources[key].url,sources[key].title),' ');
        frame.append(text);
      }
      warning.textContent=selection.length===2&&selection[0].selectedIndex===selection[1].selectedIndex?
        tr('两栏是同一观察，只计一次。','Both panes show one observation. Count it once.'):'';
      if(views.length>1){
        const next=document.createElement('button');
        next.className='btn';
        next.textContent=tr('同一观察换图','Next view')+' '+(i+1)+' / '+views.length;
        next.onclick=()=>show((i+1)%views.length);
        frame.append(next);
      }
    }
    choose.onchange=()=>show(0);
    pane.append(choose,frame);panes.append(pane);show(0);
  }
  addPane(0);
  if(rows.length>1){
    const other=rows.findIndex(([m])=>m.life_stage!==rows[0][0].life_stage);
    addPane(other>0?other:1);
  }
}
