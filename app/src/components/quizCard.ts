import type { Media, QuizItem } from '../core/types';
import { t, s } from '../core/i18n';
import { getDataset, getMedia, recordAnswer, toggleFavorite, isFavorite } from '../core/store';
import { assetUrl } from './imageView';

export interface QuizCallbacks {
  onNext?: () => void;
  onInspect?: (m: Media) => void;
}

export function renderQuizCard(q: QuizItem, cb: QuizCallbacks = {}): HTMLElement {
  const card = document.createElement('article');
  card.className = 'quizcard';
  const media = q.media_ids.map(getMedia).filter((m): m is Media => !!m);
  const primary = media[0];

  // --- specimen (draggable) ---
  const stage = document.createElement('div');
  stage.className = 'quizcard-stage';
  if (primary) {
    const img = document.createElement('img');
    img.className = 'specimen';
    img.draggable = true;
    img.alt = t({ 'zh-CN':'待辨识的昆虫', en:'Insect to identify' });
    if (primary.image.width > 420) img.srcset = assetUrl(primary.files.thumb_webp)+' '+Math.round(420*primary.image.width/Math.max(primary.image.width,primary.image.height))+'w, '+assetUrl(primary.files.full_webp)+' '+primary.image.width+'w';
    img.sizes = '(max-width: 650px) 88vw, 520px';
    img.src = assetUrl(primary.files.thumb_webp);
    img.tabIndex = 0;
    img.setAttribute('role', 'button');
    img.onkeydown = e => { if (e.key==='Enter' || e.key===' ') { e.preventDefault(); cb.onInspect?.(primary); } };
    img.addEventListener('click', () => cb.onInspect?.(primary));
    img.addEventListener('dragstart', (e) => e.dataTransfer?.setData('text/plain', q.quiz_id));
    stage.appendChild(img);
    const tap = document.createElement('span');
    tap.className = 'tap-hint'; tap.textContent = '⤢';
    tap.addEventListener('click', () => cb.onInspect?.(primary));
    stage.appendChild(tap);
  } else {
    stage.classList.add('no-image');
  }
  card.appendChild(stage);

  // --- prompt ---
  const h = document.createElement('p');
  h.className = 'quiz-prompt'; h.textContent = t(q.prompt);
  card.appendChild(h);

  // --- options grid ---
  const grid = document.createElement('div');
  grid.className = q.mode === 'comparison' ? 'opts opts--2' : 'opts opts--grid';
  let selected: string | null = null;
  let submitted = false;

  for (const o of q.options) {
    const b = document.createElement('button');
    b.className = 'opt'; b.type = 'button'; b.dataset.id = o.option_id;
    b.textContent = t(o.label);
    b.addEventListener('click', () => { if (submitted) return; select(o.option_id, b); submit(q, media, card, cb); });
    // drop target
    b.addEventListener('dragover', (e) => { if (!submitted) { e.preventDefault(); b.classList.add('drop-hover'); } });
    b.addEventListener('dragleave', () => b.classList.remove('drop-hover'));
    b.addEventListener('drop', (e) => { e.preventDefault(); b.classList.remove('drop-hover'); if (submitted) return; select(o.option_id, b); submit(q, media, card, cb); });
    grid.appendChild(b);
  }
  card.appendChild(grid);

  function select(id: string, el: HTMLElement) {
    selected = id;
    grid.querySelectorAll('.opt').forEach((n) => n.classList.toggle('selected', n === el));
  }

  // --- feedback region ---
  const fb = document.createElement('div'); fb.className = 'feedback'; fb.hidden = true;
  card.appendChild(fb);

  function submit(quiz: QuizItem, medias: Media[], host: HTMLElement, callbacks: QuizCallbacks) {
    if (submitted) return;
    submitted = true;
    const correct = selected === quiz.answer;
    const answerOrder = primary?.order || quiz.answer;
    recordAnswer(quiz.quiz_id, correct, answerOrder, selected || '');
    host.classList.add('submitted');
    host.classList.toggle('is-correct', correct);
    host.classList.toggle('is-wrong', !correct);
    grid.querySelectorAll<HTMLButtonElement>('.opt').forEach((n) => {
      if (n.dataset.id === quiz.answer) n.classList.add('opt--answer');
      if (n.dataset.id === selected && !correct) n.classList.add('opt--wrong');
      n.disabled = true;
    });
    fb.hidden = false;
    const verdict = document.createElement('div');
    verdict.className = 'verdict ' + (correct ? 'ok' : 'no');
    verdict.textContent = correct ? s('correct') : s('incorrect');
    fb.appendChild(verdict);
    const exp = document.createElement('p'); exp.className = 'explain'; exp.textContent = t({ 'zh-CN': quiz.explanation['zh-CN'], en: quiz.explanation.en });
    fb.appendChild(exp);
    const basis = document.createElement('p'); basis.className = 'basis';
    basis.innerHTML = `<span class="micro">依据 basis</span><br>${esc(quiz.explanation.diagnostic_basis)}`;
    fb.appendChild(basis);
    if (primary) {
      const { atlas } = getDataset();
      const terms = atlas.hotspots.filter(h=>h.media_id===primary.media_id)
        .map(h=>atlas.traits.find(v=>v.id===h.trait_id)!);
      if (terms.length) {
        const visible = document.createElement('p');
        visible.textContent = t({'zh-CN':'已标注结构',en:'Marked structures'})+' · '+terms.map(v=>t(v.name)).join(' · ');
        fb.append(visible);
      }
      const cue=atlas.key.find(k=>k.order===primary.order);
      const other=atlas.key.find(k=>k.order===selected);
      if(cue){
        const row=document.createElement('p');
        row.textContent=t({'zh-CN':'继续核查，遮挡时不能据此排除。',en:'Inspect further. A hidden character cannot rule an order out.'})+' '+t(cue.question);
        if(!correct && other)row.append(' '+other.order+' · '+t(other.question));
        const ref=atlas.traits.find(x=>x.id===cue.trait_id);
        if(ref) {
          const source=atlas.sources[ref.sources[0]];
          const link=document.createElement('a');link.textContent=source.title;link.href=source.url;
          link.target='_blank';link.rel='noopener noreferrer';
          row.append(' ',link);
        }
        fb.append(row);
      }
      if (quiz.evidence.answer_rank==='family') {
        const note=document.createElement('p');
        note.textContent=t({'zh-CN':'仅核对这两科的来源记录，不能据此确定其他照片的科。',en:'These two family labels come from the source records. This exercise cannot establish the family of a new photo.'});
        fb.append(note);
      }
    }
    for (const m of medias) fb.appendChild(mediaCredit(m));
    const actions = document.createElement('div'); actions.className = 'card-actions';
    const nextBtn = document.createElement('button'); nextBtn.className = 'btn btn--primary';
    nextBtn.textContent = s('next'); nextBtn.addEventListener('click', () => callbacks.onNext?.());
    actions.appendChild(nextBtn);
    if (primary) {
      for (const [route, label] of [['study',t({'zh-CN':'标本工作台',en:'Study specimen'})],['morphology',s('navMorphology')],['key',s('navKey')]]) {
        const a = document.createElement('a');
        a.className = 'btn';
        a.href = '#/'+route+'?media='+encodeURIComponent(primary.media_id);
        a.textContent = label;
        actions.append(a);
      }
    }
    fb.appendChild(actions);
  }
  return card;
}

function mediaCredit(m: Media): HTMLElement {
  const box = document.createElement('div'); box.className = 'credit';
  const lic = m.license;
  const fav = isFavorite(m.media_id);
  box.innerHTML = `
    <div class="credit-row"><span class="micro">来源 source</span>
      <a href="${esc(m.source_page_url)}" target="_blank" rel="noopener noreferrer">iNaturalist #${esc(m.source_record_id)}</a>
      <span class="muted">· ${esc(m.attribution.credit_text || m.attribution.creator || '')}</span>
    </div>
    <div class="credit-row"><span class="micro">许可 license</span>
      <a href="${esc(lic.url || '')}" target="_blank" rel="noopener noreferrer">${esc(lic.name)} ${esc(lic.version)}</a>
    </div>`;
  const favBtn = document.createElement('button');
  favBtn.className = 'chip chip--fav'; favBtn.textContent = (fav ? '★ ' : '☆ ') + s('collection');
  favBtn.addEventListener('click', () => { const on = toggleFavorite(m.media_id); favBtn.textContent = (on ? '★ ' : '☆ ') + s('collection'); });
  box.appendChild(favBtn);
  return box;
}

function esc(x: string): string {
  return String(x).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string));
}
