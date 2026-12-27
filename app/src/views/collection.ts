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
      if(entry.isIntersecting) waiting.set(img,window.setTimeout(()=>{
        waiting.delete(img);
        visible.unobserve(img);
        if(img.isConnected && img.dataset.thumb) img.src=img.dataset.thumb;
      },90));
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
    else visible.observe(photo);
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
    info.innerHTML = `<h3 class="sci">${display(m)}</h3>
      ${(m.common_zh || m.common_en) ? `<p class="muted">${[m.common_zh, m.common_en].filter(Boolean).join(' / ')} <span class="faint micro">community-unverified</span></p>` : ''}
      <table class="lin">${rows.map((r) => `<tr><th>${r[0]}</th><td>${r[1]}</td></tr>`).join('')}</table>
      ${diag ? `<div class="detail-diag"><span class="micro">形态 features</span><ul>${(getMode() === 'en' ? diag.features_en : diag.features_zh).map((f) => `<li>${f}</li>`).join('')}</ul></div>` : ''}
      ${po ? `<p class="detail-prog"><span class="micro">${s('accuracy')} (${orderLabel(m.order, m.order_zh || m.order)})</span> <span class="score"></span></p>` : ''}
      <div class="detail-src"><span class="micro">${s('source')} / ${s('license')}</span>
        <div>· <a target="_blank" rel="noopener noreferrer" href="${m.source_page_url}">iNaturalist #${m.source_record_id}</a></div>
        <div>· <a target="_blank" rel="noopener noreferrer" href="${m.license.url || ''}">${m.license.name} ${m.license.version}</a></div>
        <div class="faint creator"></div>
        <div class="faint mono">Input SHA256 ${m.integrity.sha256_original.slice(0, 16)}…</div>
      </div>`;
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
