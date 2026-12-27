import { records as stageRecords, stageLink } from './stageRecords';
import { getDataset, getMedia } from '../core/store';
import { t } from '../core/i18n';
import type { LocalizedText } from '../core/types';
import { createImageViewer } from '../components/imageView';
import { credit } from './morphology';
import { renderFieldGame, type Supplement } from './fieldGame';
import { verifiedData } from '../core/verified';
import '../styles/ecology.css';

type Text=LocalizedText;
interface Citation {url:string; title:string; section:string; evidence_urls?:string[]; alternative_url?:string}
interface Entry {id:string; region:Text; summary:Text; limit:Text; sources:string[]}
interface Account extends Entry {
  taxon_id:string; scientific_name:string; stage:string; topic:string; media_id:string;
  habitats:string[]; range_status?:{category:string;region:Text}[];
  trait_ids?:string[]; stages?:string[]; hotspot_ids?:string[];
}
interface Taxon {taxon_id:string; scientific_name:string}
interface Relation extends Entry {from:Taxon;to:Taxon}
export interface Ecology {
  ontogeny:import('../core/cycles').Development;
  schema_version:1; sources:Record<string,Citation>; facts:Account[]; relationships:Relation[];
  habitats:Record<string,Text>; supplement:Omit<Supplement,'records'> & {records:Account[]};
  evidence: Record<string,{anchor:string|string[];status:string}>;
}
interface Observation {taxon_id:string;continent:number|null;month:number|null;source:string;license:string;observation:number;observer:string}
export interface Geography {
  countryAggregates?:{taxon_id:string;place:number;name:string}[];
  schema_version:1; observations:Observation[]; continents:Record<string,{name:string}>;
  licenses:Record<string,{url:string;name:string}>;
}
const tr=(zh:string,en:string)=>t({'zh-CN':zh,en});
function el<K extends keyof HTMLElementTagNameMap>(tag:K,txt='',cls=''){
  const x=document.createElement(tag);x.className=cls;x.textContent=txt;return x;
}
function link(txt:string,url:string,cls=''){
  const x=el('a',txt,cls); x.href=url;
  if(url.startsWith('https://')){x.target='_blank';x.rel='noopener noreferrer';}
  return x;
}
function label(key:string){
  const names:Record<string,string>={
    activity:'活动时间',communication:'交流', habitat:'生境',defence:'防御',diet:'食性',host:'寄主',pollination:'传粉',
    predation:'捕食',nesting:'筑巢',parasitism:'寄生',mutualism:'互利',provisioning:'供食',oviposition:'产卵',
    mimicry:'拟态',migration:'迁移',life_cycle:'生活史',parental_care:'亲代照料',morphology_function:'形态与功能',
    seasonality:'季节性',distribution:'文献分布',relationship:'种间关系',introduced:'引入',native:'原生',invasive:'入侵',literature:'文献记录',
    adult:'成虫',larva:'幼虫',nymph:'若虫',pupa:'蛹',egg:'卵',larva_and_adult:'幼虫和成虫',nymph_and_adult:'若虫和成虫',
    Oceania:'大洋洲',Europe:'欧洲','North America':'北美洲','South America':'南美洲',Asia:'亚洲',Africa:'非洲',
    unspecified:'阶段未注明',all:'各阶段',
  };
  const english=key==='morphology_function'?'Form and function':key[0].toUpperCase()+key.slice(1).replaceAll('_',' ');
  return tr(names[key]||english,english);
}
const path=(id:string)=>'#/ecology?taxon='+encodeURIComponent(id);
const modes=['habitat','morphology_function','life_cycle','relationship'];

function distribution(root:HTMLElement,geo:Geography,rows:Observation[]){
  const bars=el('div','','eco-bars');
  const months=el('ol','','eco-months');
  const series=Array.from({length:12},(_,i)=>rows.filter(r=>r.month===i+1).length);
  const peak=Math.max(1,...series);
  const entries=Object.entries(geo.continents).map(([k,v])=>({name:label(v.name),n:rows.filter(x=>x.continent===Number(k)).length}));
  for (const {name,n} of entries.sort((a,b)=>b.n-a.n)) {
    if(!n)continue;
    const row=el('div',name);
    const bar=el('span');bar.style.width=100*n/rows.length+'%';bar.setAttribute('aria-hidden','true');
    row.append(bar,el('strong',String(n))); bars.append(row);
  }
  for(const [i,count] of series.entries()){
    const item=el('li');item.setAttribute('aria-label',(i+1)+tr('月，',' mo, ')+count);
    const bar=el('span');bar.style.height=(count/peak)*54+'px';
    item.append(el('strong',String(count)),bar,el('small',String(i+1)));months.append(item);
  }
  root.append(el('h3',tr('观察记录','Recorded observations')+' · '+rows.length),
    el('p',tr('仅展示允许公开的记录。采样不均，不能推断完整分布或活动高峰。','Only cleared records are shown. Uneven sampling cannot establish range or peak activity.'),'muted'));
  if(!rows.length)return;
  const unknown=rows.filter(x=>x.continent===null).length;
  const atlas=el('div','','region-atlas');
  const selection=el('div','','region-detail');
  selection.setAttribute('aria-live','polite');
  for(const [id,place] of Object.entries(geo.continents)){
    const local=rows.filter(x=>x.continent===Number(id));
    const button=el('button',label(place.name)+' · '+(local.length||'—'),'region');
    button.dataset.region=id;
    button.disabled=!local.length;
    button.setAttribute('aria-pressed','false');
    button.onclick=()=>{
      for(const b of atlas.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b===button));
      const taxa=new Map(getDataset().taxonomy.nodes.map(n=>[n.id,n.name]));
      const species=new Map<string,Observation[]>();
      for(const r of local){
        const group=species.get(r.taxon_id)??[];
        group.push(r);species.set(r.taxon_id,group);
      }
      const list=el('ul');
      for(const [key,observations] of species){
        const item=el('li');
        const dates=Array.from(new Set(observations.flatMap(r=>r.month?[r.month]:[]))).sort((a,b)=>a-b);
        item.append(link(taxa.get(key)!,path(key),'sci'),' · '+observations.length,
          dates.length?tr(' · 月份 ',' · Months ')+dates.join(', '):'');
        list.append(item);
      }
      selection.replaceChildren(el('h4',label(place.name)+' · '+tr('公开采样','Published samples')),list);
    };
    atlas.append(button);
  }
  root.append(el('p',tr('大洲方位示意。选择有记录的大洲查看物种。破折号表示没有公开样本，不能推断物种缺失。',
    'Schematic by continent. Select a sampled region for species. A dash means no public sample. Absence cannot be inferred.'),'muted'),
    atlas,selection,bars);
  if(unknown)root.append(el('p',tr('大洲未确定','Continent unknown')+' · '+unknown,'muted eco-unknown'));
  root.append(el('h4',tr('按记录月份','By observation month')),months);
  const d=el('details');d.append(el('summary',tr('观察者与记录许可','Observer credits and licences')));
  d.ontoggle=()=>{
    if(!d.open||d.childElementCount>1)return;
    const list=el('ul');
    for (const x of rows){
      const li=el('li');const lic=geo.licenses[x.license];
      const where=x.continent?label(geo.continents[x.continent].name):'—';
      li.append(link('#'+x.observation+' · @'+x.observer,x.source),' · '+where+' · '+(x.month??'—')+' · ',link(lic.name,lic.url));
      list.append(li);
    }
    d.append(list);
  };
  root.append(d);
}

function evidence(x:Entry,db:Ecology,refs:Record<string,Citation>,title:string){
  const item=el('section','','eco-fact');item.dataset.fact=x.id;
  const d=el('details');
  d.append(el('summary',tr('依据与适用范围','Evidence and limits')),
    el('p',t(x.limit)));
  for(const key of x.sources){
    const src=refs[key],p=el('p');
    p.append(link(src.title,src.url),' · '+src.section);
    const more=src.alternative_url || src.evidence_urls?.find(url=>url!==src.url);
    if(more?.startsWith('https://'))p.append(' · ',link(tr('核查文本','Reviewed text'),more));
    d.append(p);
  }
  d.append(el('small',tr('AI 交叉复核，未经专家认证','AI cross-review, no expert certification')+' · '+db.evidence[x.id].anchor));
  item.append(el('h4',title),el('p',t(x.summary)),el('p',t(x.region),'muted'),d);
  return item;
}
function subject(root:HTMLElement,db:Ecology,geo:Geography,id:string){
  const ds=getDataset();
  const node=ds.taxonomy.nodes.find(x=>x.id===id && x.rank==='species');
  root.append(link('← '+tr('浏览生境','All habitats'),'#/ecology'));
  if(!node){root.append(el('p',tr('没有匹配的种级记录。','No matching species record.')));return;}
  const facts=db.facts.filter(x=>x.taxon_id===id);
  const selected=getMedia(new URLSearchParams(location.hash.split('?')[1]).get('media')||'');
  const photo=selected?.taxon_id===id ? selected : getMedia(facts[0]?.media_id)||ds.media.find(m=>m.taxon_id===id);
  const layout=el('div','','eco-study'), left=el('aside'), body=el('article');
  left.append(el('h2',node.name,'section-title sci'),link(tr('分类位置','Taxonomy'),'#/tree?taxon='+encodeURIComponent(id)));
  if(node.status!=='aligned')left.append(el('p',tr('名称仍待核对。观察沿用来源鉴定。','Name under review. Records retain the source identification.'),'caveat'));
  if(photo) {
    left.append(createImageViewer(photo,{showFull:true}),credit(photo),
      link(tr('形态观察','Inspect specimen')+' →','#/morphology?media='+encodeURIComponent(photo.media_id)),' · ',
      link(tr('标本工作台','Study specimen')+' →','#/study?media='+encodeURIComponent(photo.media_id)));
  }
  left.append(el('p',tr('照片仅用于认识该物种，不能证明文中行为、地点或阶段。','The photo illustrates the species. Behaviour, locality and stage require separate evidence.'),'muted'));
  const records=geo.observations.filter(r=>r.taxon_id===id);
  if(stageRecords().has(id))left.append(stageLink(id));
  distribution(left,geo,records);
  const regions=geo.countryAggregates?.filter(r=>r.taxon_id===id);
  if(regions?.length){
    const evidence=el('details');
    evidence.append(el('summary',tr('国家或地区观察汇总','Country or territory records')));
    const list=el('ul');
    for(const place of regions){
      const row=el('li');
      row.append(link(place.name,'https://www.inaturalist.org/places/'+place.place));
      list.append(row);
    }
    evidence.append(list,el('small',tr('每项至少有两名观察者的可公开记录。采样不均，此表不代表自然分布或完整名录。',
      'Each area has records by at least two public observers. Sampling is uneven. This list cannot establish native range or completeness.')));
    left.append(evidence);
  }
  const lessons=db.supplement.records.filter(x=>x.taxon_id===id);
  for(const x of lessons){
    const rec=x;
    if(!rec.stages)continue;
    const cycle=evidence(rec,db,db.supplement.sources,label('life_cycle'));
    cycle.prepend(el('p',rec.stages.map(label).join('  →  '),'eco-cycle'));
    body.append(cycle);
  }
  if(!facts.length)body.append(el('p',tr('尚无通过审核的物种生态资料。记录缺失不能作为不分布的证据。','No reviewed ecological account yet. Missing records do not establish absence.'),'eco-fact'));
  for(const x of facts){
    const item=evidence(x,db,db.sources,label(x.topic)+' · '+label(x.stage));
    for(const entry of x.range_status||[])item.append(el('p',label(entry.category)+' · '+t(entry.region),'eco-range'));
    body.append(item);
  }
  for(const x of lessons){
    const rec=x;
    if(rec.topic!=='morphology_function')continue;
    const item=evidence(rec,db,db.supplement.sources,label(rec.topic));
    for(const trait of rec.trait_ids||[]){
      const ref=ds.atlas.traits.find(t=>t.id===trait)!;
      const spot=ds.atlas.hotspots.find(h=>rec.hotspot_ids?.includes(h.id));
      item.append(el('p',t(ref.name)+' · '+t(ref.definition),'muted'));
      if(spot)item.append(link(tr('查看已标注的结构','Inspect the marked structure'),'#/morphology?media='+encodeURIComponent(spot.media_id)+'&trait='+trait));
    }
    body.append(item);
  }
  for(const x of db.relationships.filter(r=>r.from.taxon_id===id||r.to.taxon_id===id)){
    const other=x.from.taxon_id===id?x.to:x.from;
    const item=evidence(x,db,db.sources,label('relationship'));
    item.append(link(other.scientific_name+' →',path(other.taxon_id),'eco-related sci'));body.append(item);
  }
  for(const q of db.supplement.exercises.filter(q=>lessons.some(x=>q.record_ids.includes(x.id)))){
    body.append(link(tr('试一题','Try a question')+' · '+label(q.mode)+' →','#/ecology?game='+q.mode+'&item='+q.id,'eco-exercise'));
  }
  layout.append(left,body); root.append(layout);
}

function browse(root:HTMLElement,db:Ecology,geo:Geography){
  const ds=getDataset();
  const nav=el('nav','','eco-nav');
  nav.setAttribute('aria-label',tr('生态练习','Field exercises'));
  nav.append(el('strong',tr('练习','Play')));
  for(const mode of modes)nav.append(link(label(mode),'#/ecology?game='+mode));
  const layout=el('div','','eco-study');
  const left=el('section'),body=el('section');
  const params=new URLSearchParams(location.hash.split('?')[1]);
  const filters=el('div','','eco-filters');
  function select(name:string,title:string,items:[string,string][]){
    const s=el('select','','select');s.dataset.filter=name;s.setAttribute('aria-label',title);
    s.add(new Option(title,''));
    for(const [key,title] of items)s.add(new Option(title,key));
    s.value=params.get(name)||'';
    if(s.selectedIndex===-1)s.value='';
    filters.append(s);
    return s;
  }
  const topics=Array.from(new Set(db.facts.map(f=>f.topic))).sort();
  const habitat=select('habitat',tr('生境','Habitat'),Object.entries(db.habitats).map(([k,n])=>[k,t(n)]));
  const topic=select('topic',tr('角色','Role'),topics.map(x=>[x,label(x)]));
  const place=select('continent',tr('大洲','Continent'),Object.entries(geo.continents).map(([k,v])=>[k,label(v.name)]));
  const input=el('input','','search');input.type='search';input.value=params.get('name')||'';
  input.placeholder=tr('学名或常用名','Scientific or common name');input.setAttribute('aria-label',input.placeholder);
  filters.prepend(input);
  const results=el('div','','eco-results'),status=el('p','','muted');status.setAttribute('role','status');
  const gallery=el('div','','eco-preview');
  left.append(filters,status,results);
  const regions=el('div','','eco-distribution');
  body.append(gallery,regions);
  const taxa=new Set(db.facts.map(x=>x.taxon_id));
  const observations=new Set(geo.observations.map(x=>x.taxon_id));
  const all=ds.taxonomy.nodes.filter(n=>taxa.has(n.id)||observations.has(n.id)).sort((a,b)=>a.name.localeCompare(b.name));
  function update(){
    const names=input.value.trim().toLowerCase();
    const ids=new Set(geo.observations.filter(x=>String(x.continent)===place.value).map(x=>x.taxon_id));
    const matches=all.filter(n=>(!place.value||ids.has(n.id)) &&
      (!habitat.value||db.facts.some(x=>x.taxon_id===n.id&&x.habitats.includes(habitat.value))) &&
      (!topic.value||db.facts.some(x=>x.taxon_id===n.id&&x.topic===topic.value)) &&
      [n.name,n.zh,n.en,...n.synonyms].join(' ').toLowerCase().includes(names));
    const keys=new Set(matches.map(n=>n.id));
    const rows=geo.observations.filter(x=>keys.has(x.taxon_id)&&(!place.value||String(x.continent)===place.value));
    const withText=matches.filter(n=>taxa.has(n.id)).length;
    status.textContent=matches.length+' '+tr('条分类记录','taxa')+' · '+withText+' '+tr('篇物种资料','species accounts');
    const selected=[habitat,topic,place].filter(s=>s.value).map(s=>s.selectedOptions[0].textContent);
    if(selected.length)status.append(' · '+selected.join(' · '));
    results.replaceChildren();gallery.replaceChildren();regions.replaceChildren();
    if(!matches.length){
      results.append(el('p',tr('没有匹配记录，试试取消一个筛选条件。','No matching records. Try clearing a filter.')));
      return;
    }
    const ranked=matches.sort((a,b)=>Number(taxa.has(b.id))-Number(taxa.has(a.id)));
    for(const n of ranked) {
      const row=link('',path(n.id),'eco-row');row.dataset.taxon=n.id;
      const detail=taxa.has(n.id)?tr('文献','Account'):n.status==='aligned'?tr('仅观察','Records only'):tr('来源名待核','Name pending');
      row.append(el('i',n.name),el('small',detail+' →'));results.append(row);
    }
    const recorded=new Set(rows.map(x=>String(x.observation)));
    const candidates=ds.media.filter(m=>keys.has(m.taxon_id) && m.species &&
      (!place.value||recorded.has(m.source_record_id)));
    const photo=candidates.find(m=>m.media_id==='med:777962990')||candidates.find(m=>taxa.has(m.taxon_id))||candidates[0];
    if(photo) {
      const a=link('',path(photo.taxon_id)+'&media='+encodeURIComponent(photo.media_id));
      const img=el('img');img.alt=photo.species;
      const base=import.meta.env.BASE_URL;
      const w=photo.image.width, thumb=Math.round(420*w/Math.max(w,photo.image.height));
      if(w>thumb)img.srcset=base+photo.files.thumb_webp+' '+thumb+'w, '+base+photo.files.full_webp+' '+w+'w';
      img.sizes='(max-width: 760px) 90vw, 550px';
      img.src=base+photo.files.full_webp;
      a.dataset.observation=photo.source_record_id;
      a.append(img,el('i',photo.species+' →'));gallery.append(a,credit(photo));
      if(!taxa.has(photo.taxon_id))gallery.append(el('p',tr('照片沿用来源鉴定，未据此核定分布。','Source identification only. The photo does not establish range.'),'muted'));
    }
    distribution(regions,geo,rows);
  }
  const sync=()=>{
    const q=new URLSearchParams();
    for(const field of [habitat,topic,place,input])if(field.value)q.set(field.dataset.filter||'name',field.value);
    history.replaceState(null,'','#/ecology'+(q.size?'?'+q:''));
    update();
  };
  for(const el of [topic,habitat,place])el.onchange=sync;
  input.oninput=sync;
  update();layout.append(left,body);
  root.append(el('h2',tr('生态观察','Field ecology'),'section-title'),el('p',tr(
    '按生境、生态角色或观察大洲筛选。原生、引入和入侵记录须有文献支持，不推测缺失区域。',
    'Filter by habitat, role or recorded continent. Origin and introductions need published evidence. Unverified areas are omitted.'),'lede'),nav,layout);
}
export function renderEcology(root:HTMLElement){
  const holder=el('section',tr('读取资料…','Loading field notes…'),'ecology');
  root.append(link(tr('生命周期与虫态','Life cycles and stages')+' →','#/ontogeny'),holder);
  const p=new URLSearchParams(location.hash.split('?')[1]);
  Promise.all([verifiedData<Ecology>('ecology'),verifiedData<Geography>('geography')]).then(([db,geo])=>{
    if(!holder.isConnected)return;
    holder.replaceChildren();
    const game=p.get('game')||'';
    if(modes.includes(game))renderFieldGame(holder,db.supplement,game);
    else if(p.has('taxon'))subject(holder,db,geo,p.get('taxon')||'');
    else browse(holder,db,geo);
  }).catch(()=>{holder.textContent=tr('无法核验生态数据，请联网刷新。','Could not verify field data. Reconnect and reload.');});
}

