import type { Media } from '../core/types';
import { getDataset, searchMedia, mediaByOrder, favoritesList, getProgress, isFavorite } from '../core/store';
import { createImageViewer, assetUrl } from '../components/imageView';
import { openModal } from '../core/ui';
import { s, orderLabel, getMode } from '../core/i18n';

let filterOrder = '';
let query = '';
let onlyFav = false;

export function renderCollection(root: HTMLElement) {
  const ds = getDataset();
  root.innerHTML = '';
  const head = document.createElement('div'); head.className = 'view-head';
  head.innerHTML = `<h2 class="section-title">${s('navCollection')} · Collection</h2>
    <p class="lede">按目浏览、搜索中英文与学名，查看分类层级、形态与来源。无需登录。</p>`;
  root.appendChild(head);

  const toolbar = document.createElement('div'); toolbar.className = 'coll-toolbar';
  const input = document.createElement('input'); input.type = 'search'; input.className = 'search';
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

  const grid = document.createElement('div'); grid.className = 'grid'; root.appendChild(grid);

  function paint() {
    // refresh chip pressed state
    chips.querySelectorAll<HTMLElement>('.chip').forEach((c, i) => {
      const val = i === 0 ? '' : ds.orders[i - 1].name;
      c.setAttribute('aria-pressed', String(filterOrder === val));
    });
    let list: Media[];
    if (onlyFav) list = favoritesList();
    else if (query.trim()) list = searchMedia(query, filterOrder || undefined);
    else list = filterOrder ? mediaByOrder(filterOrder) : ds.media;
    grid.innerHTML = '';
    const shown = list.slice(0, 240);
    for (const m of shown) grid.appendChild(tile(m));
    const foot = document.createElement('p'); foot.className = 'faint center';
    foot.textContent = `${shown.length}${list.length > shown.length ? ' / ' + list.length : ''} · ${list.length} ${s('species')}`;
    grid.appendChild(foot);
  }

  function tile(m: Media) {
    const b = document.createElement('button'); b.className = 'tile';
    b.innerHTML = `<img loading="lazy" src="${assetUrl(m.files.thumb_webp)}" alt="${m.species}">
      <span class="tile-cap"><span class="sci">${m.species}</span>${isFavorite(m.media_id) ? ' ★' : ''}</span>`;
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
      [s('species'), m.species + (m.common_zh ? ` (${m.common_zh})` : '')],
    ];
    info.innerHTML = `<h3 class="sci">${m.species}</h3>
      ${(m.common_zh || m.common_en) ? `<p class="muted">${[m.common_zh, m.common_en].filter(Boolean).join(' / ')} <span class="faint micro">community-unverified</span></p>` : ''}
      <table class="lin">${rows.map((r) => `<tr><th>${r[0]}</th><td>${r[1]}</td></tr>`).join('')}</table>
      ${diag ? `<div class="detail-diag"><span class="micro">形态 features</span><ul>${(getMode() === 'en' ? diag.features_en : diag.features_zh).map((f) => `<li>${f}</li>`).join('')}</ul></div>` : ''}
      ${po ? `<p class="detail-prog"><span class="micro">${s('accuracy')} (${orderLabel(m.order, m.order_zh || m.order)})</span> ${po.correct}/${po.answered}</p>` : ''}
      <div class="detail-src"><span class="micro">${s('source')} / ${s('license')}</span>
        <div>· <a target="_blank" rel="noopener noreferrer" href="${m.source_page_url}">iNaturalist #${m.source_record_id}</a></div>
        <div>· <a target="_blank" rel="noopener noreferrer" href="${m.license.url || ''}">${m.license.name} ${m.license.version}</a></div>
        <div class="faint">${m.attribution.credit_text || m.attribution.creator}</div>
        <div class="faint mono">SHA256 ${m.integrity.sha256_original.slice(0, 16)}…</div>
      </div>`;
    wrap.appendChild(info);
    openModal(wrap, { title: m.species, wide: true });
  }

  paint();
}
