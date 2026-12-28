import { citation } from '../components/citation';
import type { Media } from '../core/types';
import { getDataset, searchMedia, mediaByOrder, getProgress, isFavorite } from '../core/store';
import { createImageViewer, assetUrl } from '../components/imageView';
import { openModal } from '../core/ui';
import { adultKeyApplicable } from '../core/key';
import { s, orderLabel, getMode, t } from '../core/i18n';

let filterOrder = '';
let query = '';
let onlyFav = false;

export function renderCollection(root: HTMLElement) {
  const ds = getDataset();
  root.innerHTML = '';
  const head = document.createElement('div'); head.className = 'view-head';
  head.innerHTML = `<h2 class="section-title">${s('navCollection')}</h2>
    <p class="lede">${t({'zh-CN':'按名称或分类查找照片，选择一张进入观察台。',en:'Search by name or taxon and select a photo to inspect.'})}</p>`;
  root.appendChild(head);

  const toolbar = document.createElement('div'); toolbar.className = 'coll-toolbar';
  const input = document.createElement('input'); input.type = 'search'; input.className = 'search';
  input.setAttribute('aria-label',s('search'));
  input.placeholder = getMode() === 'en' ? 'Search name / 学名' : s('search'); input.value = query;
  input.addEventListener('input', () => { query = input.value; paint(); });
  toolbar.appendChild(input);
  const favBtn = document.createElement('button'); favBtn.className = 'chip'; favBtn.textContent = '★ ' + s('collection');
  favBtn.setAttribute('aria-pressed', String(onlyFav));
  favBtn.addEventListener('click', () => { onlyFav = !onlyFav; favBtn.setAttribute('aria-pressed', String(onlyFav)); paint(); });
  const tr=(zh:string,en:string)=>t({'zh-CN':zh,en});
  const poses=new Map([['dorsal',tr('背面','Dorsal')],['lateral',tr('侧面','Lateral')],
    ['frontal',tr('正面','Frontal')],['ventral',tr('腹面','Ventral')],['oblique',tr('斜向','Oblique')],
    ['trace',tr('间接迹证','Trace only')],['egg',tr('卵或卵群','Eggs')],['uncertain',tr('角度未确认','Unresolved view')]]);
  const filter=(label:string,options:Map<string,string>)=>{
    const select=document.createElement('select');select.className='select';
    select.setAttribute('aria-label',label);select.add(new Option(label,''));
    for(const [value,name] of options)select.add(new Option(name,value));
    select.onchange=()=>paint();toolbar.append(select);return select;
  };
  const pose=filter(tr('全部视角','All views'),poses);
  const phase=filter(tr('全部虫态','All stages'),new Map([['adult',tr('成虫','Adult')],['larva',tr('幼虫','Larva')],
    ['nymph',tr('若虫','Nymph')],['egg',tr('卵','Egg')],['pupa',tr('蛹','Pupa')],
    ['teneral',tr('初羽化','Teneral')],['subimago',tr('亚成虫','Subimago')]]));
  toolbar.appendChild(favBtn);
  root.appendChild(toolbar);

  const chips = document.createElement('div'); chips.className = 'chipbar';
  const mkChip = (label: string, val: string) => {
    const c = document.createElement('button'); c.className = 'chip'; c.textContent = label;
    c.setAttribute('aria-pressed', String(filterOrder === val));
    c.addEventListener('click', () => { filterOrder = val; paint(); });
    return c;
  };
  chips.appendChild(mkChip(s('allOrders'), ''));
  for (const o of ds.orders) chips.appendChild(mkChip(orderLabel(o.name, o.zh), o.name));
  root.appendChild(chips);

  const status=document.createElement('p');
  status.className='muted';
  status.setAttribute('role','status');
  root.append(status);
  const grid = document.createElement('div'); grid.className = 'grid'; root.appendChild(grid);

  // Keep the complete, focusable result list without requesting every image
  // crossed during a fast scroll. Retain the fixed 130 px image slot.
  const waiting = new Map<HTMLImageElement,number>();
  const visible = new IntersectionObserver(entries=>{
    for(const entry of entries) {
      const img=entry.target as HTMLImageElement;
      clearTimeout(waiting.get(img));
      waiting.delete(img);
      // A long sequence of page advances can queue hundreds of obsolete
      // requests on a slow disk. Keep observing until the image has loaded.
      if (!entry.isIntersecting) {
        if (!img.complete) img.removeAttribute('src');
        continue;
      }
      if (!img.hasAttribute('src')) waiting.set(img,window.setTimeout(()=>{
        waiting.delete(img);
        if(img.isConnected && img.dataset.thumb) img.src=img.dataset.thumb;
      },140));
    }
  },{rootMargin:'80px'});

  let limit=60;
  function paint(more=false) {
    if (!more) limit=60;
    // refresh chip pressed state
    chips.querySelectorAll<HTMLElement>('.chip').forEach((c, i) => {
      const val = i === 0 ? '' : ds.orders[i - 1].name;
      c.setAttribute('aria-pressed', String(filterOrder === val));
    });
    let list = query.trim() ? searchMedia(query, filterOrder || undefined) :
      filterOrder ? mediaByOrder(filterOrder) : ds.media;
    const notes=ds.taxonomy.imageObservations;
    if(pose.value)list=list.filter(m=>notes?.[m.media_id]?.view===pose.value);
    if(phase.value)list=list.filter(m=>m.life_stage===phase.value&&notes?.[m.media_id]?.view!=='trace');
    if (onlyFav) list = list.filter(m=>isFavorite(m.media_id));
    status.textContent=list.length ? list.length+' '+t({'zh-CN':'张符合条件的图像',en:'matching photographs'}) :
      t({'zh-CN':'没有匹配的照片。试试学名、异名，或清除筛选。',en:'No matching photographs. Try a scientific name, synonym or clear the filters.'});
    if (!more) {
      visible.disconnect();
      waiting.forEach(id=>clearTimeout(id));
      waiting.clear();
      grid.replaceChildren();
    }
    else grid.querySelector('.grid-end')?.remove();
    const shown = list.slice(0, limit);
    const fragment = document.createDocumentFragment();
    for (const m of shown.slice(grid.childElementCount)) fragment.append(tile(m));
    grid.append(fragment);
    const foot = document.createElement('p');
    foot.className='grid-end';
    foot.textContent = shown.length+' / '+list.length+' '+t({'zh-CN':'张照片', en:'photos'});
    if (shown.length<list.length) {
      const next = document.createElement('button');
      next.className = 'btn';
      next.textContent = t({'zh-CN':'显示更多',en:'Show more'});
      next.onclick=()=>{const pos=limit; limit+=60; paint(true); grid.querySelectorAll<HTMLElement>('.tile')[pos]?.focus();};
      foot.append(next);
    }
    grid.appendChild(foot);
  }

  function display(m: Media) {
    const taxon = getDataset().taxa.find(v=>v.taxon_id===m.taxon_id);
    return m.species || (taxon?.rank === 'complex' ? taxon.scientific_name+' (complex)' : m.order);
  }
  function tile(m: Media) {
    const b = document.createElement('button'); b.className = 'tile';
    const photo = document.createElement('img');
    photo.alt=display(m);
    photo.dataset.thumb=assetUrl(m.files.thumb_webp);
    photo.decoding='async';
    // Offline results already consist exclusively of complete cached photos.
    if (!navigator.onLine) photo.src=photo.dataset.thumb;
    else {
      photo.onload=()=>{ if (photo.naturalWidth) visible.unobserve(photo); };
      visible.observe(photo);
    }
    const cap=document.createElement('span'); cap.className='tile-cap';
    const name=document.createElement('span'); name.className='sci';
    name.textContent=display(m);
    cap.append(name,isFavorite(m.media_id)?' ★':'');
    b.append(photo,cap);
    b.addEventListener('click', () => detail(m));
    return b;
  }

  function detail(m: Media) {
    const diag = ds.morphology.order_diag[m.order];
    const p = getProgress();
    const po = p.byOrder[m.order];
    const wrap = document.createElement('div'); wrap.className = 'detail';
    wrap.appendChild(createImageViewer(m, { showFull: true }));
    const info = document.createElement('div'); info.className = 'detail-info';
    const rows: [string, string][] = [
      [s('order'), orderLabel(m.order, m.order_zh || m.order)],
      [s('family'), m.family || '—'],
      [m.species ? s('species') : t({'zh-CN':'记录名',en:'Record'}), display(m) + (m.common_zh ? ` (${m.common_zh})` : '')],
    ];
    function add<K extends keyof HTMLElementTagNameMap>(parent:HTMLElement,tag:K,text='',cls=''){
      const e=document.createElement(tag);e.textContent=text;e.className=cls;parent.append(e);return e;
    }
    add(info,'h3',display(m),'sci');
    if(m.common_zh||m.common_en){
      const p=add(info,'p',[m.common_zh,m.common_en].filter(Boolean).join(' / '),'muted');
      add(p,'span',' community-unverified','faint micro');
    }
    const table=add(info,'table','','lin');
    for(const [name,value] of rows){
      const row=add(table,'tr');add(row,'th',name);add(row,'td',value);
    }
    const taxon=ds.taxonomy.nodes.find(n=>n.id===m.taxon_id);
    if(m.species&&taxon?.status!=='aligned')
      add(info,'p',t({'zh-CN':'来源用名，接受名仍待复核。',en:'Source name. Accepted usage under review.'}),'caveat');
    const observations=ds.taxonomy.imageObservations;
    const pose=observations?.[m.media_id]?.view;
    if(pose)add(info,'p',poses.get(pose)??pose,'muted');
    const alternatives=ds.media.filter(other=>other.taxon_id===m.taxon_id&&other.source_record_id!==m.source_record_id
      &&observations?.[other.media_id]?.view!==pose);
    if(m.species&&alternatives.length){
      const next=alternatives[0],otherView=observations?.[next.media_id]?.view;
      const link=add(info,'a',t({'zh-CN':'比较另一条观察',en:'Compare another record'})+
        (otherView?' · '+poses.get(otherView):''),'btn');
      link.href='#/morphology?media='+encodeURIComponent(m.media_id)+'&with='+encodeURIComponent(next.media_id);
    }
    if(diag){
      const block=add(info,'div','','detail-diag');
      add(block,'span',t({'zh-CN':'形态特征',en:'Features'}),'micro');
      const ul=add(block,'ul');
      for(const feature of getMode()==='en'?diag.features_en:diag.features_zh)add(ul,'li',feature);
    }
    if(po){
      const progress=add(info,'p','','detail-prog');
      add(progress,'span',s('accuracy')+' ('+orderLabel(m.order,m.order_zh||m.order)+') ','micro');
      add(progress,'span','','score');
    }
    const src=add(info,'div','','detail-src');
    add(src,'span',s('source')+' / '+s('license'),'micro');
    for(const [url,label] of [[m.source_page_url,'iNaturalist #'+m.source_record_id],
        [m.license.url||'',m.license.name+' '+m.license.version]]){
      if(!url.startsWith('https://'))continue;
      const a=add(add(src,'div','· '),'a',label);
      a.href=url;a.target='_blank';a.rel='noopener noreferrer';
    }
    add(src,'div','','faint creator');
    add(src,'div','Input SHA256 '+m.integrity.sha256_original.slice(0,16)+'…','faint mono');
    if(diag){
      const block=info.querySelector('.detail-diag')!;
      block.querySelectorAll('li').forEach((li,i)=>li.append(
        citation(c=>c.kind==='order_feature' && c.order===m.order && c.index===i)));
      const limit=document.createElement('p');
      limit.textContent=t({'zh-CN':diag.caveat_zh,en:diag.caveat_en});
      limit.className='caveat';
      block.append(limit,citation(c=>c.kind==='order_caveat' && c.order===m.order));
    }
    if (!m.species) {
      const notice = document.createElement('p');
      notice.textContent = t({'zh-CN':'种级身份未确认。',en:'Species unresolved.'});
      info.prepend(notice);
    }
    if (po) info.querySelector('.score')!.textContent = `${po.correct}/${po.answered}`;
    info.querySelector('.creator')!.textContent = m.attribution.credit_text || m.attribution.creator;
    for(const [route,name] of [['study',t({'zh-CN':'标本工作台',en:'Study specimen'})],['morphology',s('navMorphology')],['key',s('navKey')]]) {
      if (route==='key' && !adultKeyApplicable(m)) continue;
      const link=document.createElement('a');
      link.className='btn';
      link.href='#/'+route+'?media='+encodeURIComponent(m.media_id);
      link.textContent=name+' →';
      info.append(link);
    }
    wrap.appendChild(info);
    openModal(wrap, { title: display(m), wide: true });
  }

  paint();
}
