import { stageRecords, stageLink, records } from './stageRecords';
import { getMedia } from '../core/store';
import { verifiedData } from '../core/verified';
import { t } from '../core/i18n';
import { tr } from '../core/session';
import { forms, stages, type Cycle } from '../core/cycles';
import { createImageViewer } from '../components/imageView';
import type { Ecology } from './ecology';
import { credit } from './morphology';
import '../styles/ontogeny.css';

function el<K extends keyof HTMLElementTagNameMap>(tag:K,text='',cls=''){
  const n=document.createElement(tag);n.className=cls;n.textContent=text;return n;
}
function link(label:string,href:string){
  const a=el('a',label);a.href=href;return a;
}
export function renderOntogeny(root:HTMLElement){
  const page=el('article',tr('正在读取生活史…','Loading life histories…'),'cycles');
  root.append(page);
  verifiedData<Ecology>('ecology').then(db=>{
    const {cycles,sources}=db.ontogeny;
    const params=new URLSearchParams(location.hash.split('?')[1]);
    if(params.has('observations'))return stageRecords(page,params.get('observations')||'',db.ontogeny);
    const cycle=cycles.find(r=>r.taxon_id===params.get('taxon'))??cycles[0];
    const labels=stages();
    const current=params.get('stage')||'';
    let stage=cycle.stages.includes(current)?current:cycle.stages[0];
    const choose=el('select');
    choose.setAttribute('aria-label',tr('选择物种','Choose a species'));
    for(const r of cycles)choose.add(new Option(r.scientific_name,r.taxon_id));
    choose.value=cycle.taxon_id;
    choose.onchange=()=>{location.hash='#/ontogeny?taxon='+encodeURIComponent(choose.value);};
    const top=el('header','','learn-head');
    top.append(el('h1',tr('个体发育','Life history'),'section-title'),choose,
      link(tr('发育练习','Life cycle practice')+' →','#/practice?kind=custom&topic=cycle&taxon='+encodeURIComponent(cycle.taxon_id)));
    top.append(stageLink(records().has(cycle.taxon_id)?cycle.taxon_id:''));
    const trail=el('nav','','cycle-path'), plate=el('div','','cycle-plate'),compare=el('select');
    trail.setAttribute('aria-label',tr('阶段顺序','Stage sequence'));
    compare.setAttribute('aria-label',tr('并排比较','Compare stages'));
    const otherStages=new Map<string,[Cycle,string]>();
    compare.add(new Option(tr('添加对照阶段…','Compare with…'),''));
    for(const r of cycles)for(const s of r.stages){
      const key=r.id+'.'+s;
      otherStages.set(key,[r,s]);compare.add(new Option(r.scientific_name+' · '+labels[s],key));
    }
    function specimen(r:Cycle,s:string){
      const pane=el('section','','cycle-view');
      pane.append(el('h2',r.scientific_name+' · '+labels[s]));
      const images=r.views.filter(v=>v.stage===s).map(v=>getMedia(v.media_id)).filter(m=>!!m);
      if(images.length){
        const frame=el('div');let index=0;
        function draw(){
          const m=images[index];
          const viewer=createImageViewer(m,{showFull:true});
          viewer.querySelector('img')!.alt=r.scientific_name+' · '+labels[s];
          frame.replaceChildren(viewer,credit(m),link(tr('标本工作台','Specimen study')+' →','#/study?media='+encodeURIComponent(m.media_id)));
          if(m.sex)frame.append(' · '+(m.sex==='male'?tr('雄','Male'):tr('雌','Female')));
        }
        draw();pane.append(frame);
        if(images.length>1){
          const next=el('button',tr('下一观察','Next observation'),'btn');
          next.onclick=()=>{index=(index+1)%images.length;draw();};pane.append(next);
        }
      }else pane.append(el('p',tr('此阶段暂无可用的已核图片。以下为文献记录。','No verified view available for this stage. See the source account below.'),'muted'));
      const ids=new Set(r.sources);
      for(const note of r.notes.filter(n=>n.stage===s)){
        pane.append(el('p',t(note.summary)));note.sources.forEach(k=>ids.add(k));
      }
      const facts=db.facts.filter(f=>f.taxon_id===r.taxon_id&&f.stage.split('_and_').includes(s));
      for(const f of facts){
        pane.append(el('p',t(f.summary)+' · '+t(f.region)),el('small',t(f.limit)));
        for(const id of f.sources)ids.add(id);
      }
      pane.append(el('p',t(r.summary)),el('p',t(r.limit),'muted'));
      const refs=el('details');refs.append(el('summary',tr('文献依据 · 来源报告','Evidence · source report')));
      for(const id of ids){
        const source=sources[id]??db.sources[id];
        const p=el('p');p.append(link(source.title,source.url),' · ',source.section);refs.append(p);
      }
      pane.append(refs);
      return pane;
    }
    function show(){
      for(const b of trail.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.stage===stage));
      plate.replaceChildren(specimen(cycle,stage));
      const other=otherStages.get(compare.value);
      if(other)plate.append(specimen(...other));
    }
    for(const [i,s] of cycle.stages.entries()){
      const b=el('button',labels[s],'btn');b.dataset.stage=s;
      if(i)trail.append(' → ');
      b.onclick=()=>{stage=s;history.replaceState(null,'','#/ontogeny?taxon='+encodeURIComponent(cycle.taxon_id)+'&stage='+s);show();};
      trail.append(b);
    }
    compare.onchange=show;
    const row=el('div','','learn-head');
    row.append(trail,compare);
    page.replaceChildren(top,el('p',forms()[cycle.metamorphosis]+' · '+tr(
      '照片来自独立观察，阶段采用来源注释。没有追踪同一个体。','Photographs are independent observations with source annotations. No individual was tracked.'),'muted'),row,plate);
    show();
  }).catch(error=>{console.error(error);page.textContent=tr('生命周期资料校验失败，请联网刷新。','Could not verify life histories. Reconnect and reload.');});
}
