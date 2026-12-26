import type { Media } from '../core/types';
import { getDataset, mediaByOrder } from '../core/store';
import { createImageViewer } from '../components/imageView';
import { s, orderLabel, getMode } from '../core/i18n';

const GRADE_ZH: Record<string, string> = {
  defining: '定义性', 'defining-insect': '定义性(纲)', 'defining-supporting': '强鉴别',
  'common-not-universal': '常见非普遍', auxiliary: '辅助', 'unreliable-alone': '单独不可靠',
};
function gradeBadge(grade: string): string {
  if (grade.startsWith('defining')) return 'def';
  if (grade === 'common-not-universal') return 'not-uni';
  if (grade === 'unreliable-alone') return 'bad';
  return 'aux';
}
function gradeLabel(grade: string): string {
  const m = getMode();
  const zh = GRADE_ZH[grade] || GRADE_ZH[grade.split('-')[0]] || '辅助';
  return m === 'en' ? grade : zh;
}

export function renderMorphology(root: HTMLElement) {
  const ds = getDataset();
  root.innerHTML = '';
  const head = document.createElement('div'); head.className = 'view-head';
  head.innerHTML = `<h2 class="section-title">${s('navMorphology')} · Morphology</h2>
    <p class="lede">放大观察真实标本的翅、触角与身体结构；右侧为该目的形态特征分级说明。Zoom real specimens; trait grades at right.</p>`;
  root.appendChild(head);

  const layout = document.createElement('div'); layout.className = 'morph-layout';
  const left = document.createElement('div'); left.className = 'morph-viewer';
  const right = document.createElement('div'); right.className = 'morph-info';
  layout.appendChild(left); layout.appendChild(right);
  root.appendChild(layout);

  const orderSelect = document.createElement('select'); orderSelect.className = 'select';
  for (const o of ds.orders) { const op = document.createElement('option'); op.value = o.name; op.textContent = orderLabel(o.name, o.zh); orderSelect.appendChild(op); }
  const pickBtn = document.createElement('button'); pickBtn.className = 'chip'; pickBtn.textContent = '换一件 / Next';
  const controls = document.createElement('div'); controls.className = 'morph-controls';
  controls.appendChild(orderSelect); controls.appendChild(pickBtn);
  root.insertBefore(controls, layout);

  function showMedia(m: Media) {
    left.innerHTML = '';
    left.appendChild(createImageViewer(m, { showFull: true }));
    const cap = document.createElement('p'); cap.className = 'caption';
    cap.innerHTML = `<span class="sci">${m.species}</span>` + (m.common_zh || m.common_en ? ` · ${[m.common_zh, m.common_en].filter(Boolean).join(' / ')}` : '');
    left.appendChild(cap);
    renderInfo(m);
  }

  function renderInfo(m: Media) {
    const diag = ds.morphology.order_diag[m.order];
    right.innerHTML = '';
    if (diag) {
      const card = document.createElement('div'); card.className = 'diag-card';
      const title = document.createElement('h3'); title.innerHTML = `${orderLabel(m.order, diag.zh)}`; card.appendChild(title);
      const feat = document.createElement('ul'); feat.className = 'feat-list';
      (getMode() === 'en' ? diag.features_en : diag.features_zh).forEach((f) => {
        const li = document.createElement('li'); li.textContent = f; feat.appendChild(li);
      });
      if (getMode() === 'both') { /* also show en */ }
      card.appendChild(feat);
      const cav = document.createElement('p'); cav.className = 'caveat';
      cav.innerHTML = `<span class="micro">例外 caveats</span><br>${getMode() === 'en' ? diag.caveat_en : diag.caveat_zh}`;
      card.appendChild(cav);
      right.appendChild(card);
    }
    // trait legend grouped
    for (const [group, traits] of Object.entries(ds.morphology.trait_groups)) {
      const g = document.createElement('div'); g.className = 'trait-group';
      const gh = document.createElement('div'); gh.className = 'trait-group-head';
      gh.innerHTML = `<span class="micro">${group}</span>`; g.appendChild(gh);
      for (const [key, tr] of Object.entries(traits)) {
        const row = document.createElement('div'); row.className = 'trait-row';
        const label = getMode() === 'en' ? tr.en : (getMode() === 'zh-CN' ? tr.zh : `${tr.zh} ${tr.en}`);
        row.innerHTML = `<span class="grade grade--${gradeBadge(tr.grade)}">${gradeLabel(tr.grade)}</span> <b>${label}</b>
          <span class="trait-note">${getMode() === 'en' ? tr.note_en : tr.note_zh}</span>`;
        void key;
        g.appendChild(row);
      }
      right.appendChild(g);
    }
  }

  function randomMediaFor(order: string) {
    const arr = mediaByOrder(order);
    return arr.length ? arr[Math.floor(Math.random() * arr.length)] : undefined;
  }
  function refresh() { const m = randomMediaFor(orderSelect.value); if (m) showMedia(m); else left.innerHTML = '<p class="muted">该目暂无影像 / no media for this order yet.</p>'; }
  orderSelect.addEventListener('change', refresh);
  pickBtn.addEventListener('click', refresh);
  // default order: first with media
  for (const o of ds.orders) { if (mediaByOrder(o.name).length) { orderSelect.value = o.name; break; } }
  refresh();
}
