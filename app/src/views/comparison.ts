import { citation } from '../components/citation';
import type { QuizItem, Media } from '../core/types';
import { getDataset, quizzesByMode } from '../core/store';
import { renderQuizCard } from '../components/quizCard';
import { createImageViewer } from '../components/imageView';
import { openModal } from '../core/ui';
import { s, orderLabel, getMode } from '../core/i18n';
import { assetUrl } from '../components/imageView';
import { credit } from './morphology';

export function renderComparison(root: HTMLElement) {
  const ds = getDataset();
  root.innerHTML = '';
  const head = document.createElement('div'); head.className = 'view-head';
  head.innerHTML = `<h2 class="section-title">${s('navComparison')}</h2>
    <p class="lede">易混淆组合：用真实可观察特征解释差异。Confusable sets explained by real, observable features.</p>`;
  root.appendChild(head);
  const selected=new URLSearchParams(location.hash.split('?')[1]).get('pair');
  if(selected){
    const back=document.createElement('a');
    back.href='#/comparison';
    back.textContent=getMode()==='en'?'All comparisons':'全部对照';
    head.append(back);
    if(!ds.morphology.pairs.some(p=>p.id===selected)){
      head.append(getMode()==='en'?' · Unknown pair':' · 未收录该组对照');
      return;
    }
  }

  for (const pair of ds.morphology.pairs) {
    if(selected&&pair.id!==selected)continue;
    const note = ds.morphology.comparison_notes[pair.id];
    const medias = ds.media.filter((m) => m.pair === pair.id);
    if (!medias.length && !note) continue;

    const card = document.createElement('section'); card.className = 'pair-card';
    const h = document.createElement('h3'); h.className = 'pair-title';
    h.textContent = getMode() === 'en' ? pair.en : `${pair.zh} / ${pair.en}`;
    card.appendChild(h);

    const cols = document.createElement('div'); cols.className = 'pair-cols';
    const bySide: Record<string, Media[]> = { left: [], right: [] };
    medias.forEach((m) => { if (m.pair_side) bySide[m.pair_side].push(m); });
    const orders = [pair.left.order, pair.right.order];
    (['left', 'right'] as const).forEach((side, i) => {
      const col = document.createElement('div'); col.className = 'pair-col';
      const ms = bySide[side];
      if (ms.length) {
        ms.slice(0, 2).forEach((m) => {
          const thumb = document.createElement('button'); thumb.className = 'pair-thumb';
          const img=document.createElement('img');
          img.loading='lazy';img.src=assetUrl(m.files.thumb_webp);img.alt=m.species||m.order;
          thumb.append(img);
          thumb.addEventListener('click', () => {
            const panel=document.createElement('div');
            panel.append(createImageViewer(m,{showFull:true}),credit(m));
            openModal(panel,{title:m.species||m.order,wide:true});
          });
          col.appendChild(thumb);
        });
      } else {
        col.innerHTML = `<div class="pair-empty">待补充 image pending</div>`;
      }
      const lab = document.createElement('div'); lab.className = 'pair-label';
      lab.innerHTML = `<span class="micro">${side}</span> ${orderLabel(orders[i], ds.morphology.order_diag[orders[i]]?.zh || orders[i])}`;
      if (orders[0]===orders[1] && ms[0]?.family) lab.append(' · '+ms[0].family);
      col.appendChild(lab);
      cols.appendChild(col);
    });
    card.appendChild(cols);
    if (bySide.left.length && bySide.right.length) {
      const compare = document.createElement('a');
      compare.textContent = s('navMorphology')+' →';
      compare.href = '#/morphology?media='+encodeURIComponent(bySide.left[0].media_id)
        +'&with='+encodeURIComponent(bySide.right[0].media_id);
      card.append(compare);
    }

    if (note) {
      const body = document.createElement('p'); body.className = 'pair-note';
      body.textContent = getMode() === 'en' ? note.en : note.zh;
      card.appendChild(body);
      const basis = document.createElement('p'); basis.className = 'pair-basis';
      const label=document.createElement('span');label.className='micro';
      label.textContent=getMode()==='en'?'Basis':'鉴别依据';
      basis.append(label,' ',note.basis);
      card.append(basis,citation(c=>c.kind==='comparison' && c.group===pair.id));
    }

    // inline 2-option drill
    const drill = cardForPairDrill(pair.id);
    if (drill) card.appendChild(drill);
    root.appendChild(card);
  }
}

function cardForPairDrill(pairId: string): HTMLElement | null {
  const items = quizzesByMode('comparison').filter((q) => q.confusable_group === pairId);
  if (!items.length) return null;
  const wrap = document.createElement('div'); wrap.className = 'pair-drill';
  const label = document.createElement('div'); label.className = 'micro'; label.textContent = '随堂测 quick check';
  wrap.appendChild(label);
  let i = 0;
  const slot = document.createElement('div');
  const draw = () => {
    slot.innerHTML = '';
    const q: QuizItem = items[i % items.length];
    slot.appendChild(renderQuizCard(q, {
      onNext: () => { i++; draw(); },
      onInspect: (m: Media) => openModal(createImageViewer(m, { showFull: true }), { title: m.species, wide: true }),
    }));
  };
  wrap.appendChild(slot); draw();
  return wrap;
}
