import type { QuizItem, Media } from '../core/types';
import { taxonomyQuizzes, getProgress, getDataset } from '../core/store';
import { renderQuizCard } from '../components/quizCard';
import { createImageViewer } from '../components/imageView';
import { openModal } from '../core/ui';
import { s } from '../core/i18n';

let queue: QuizItem[] = [];
let cursor = 0;

function shuffled<T>(a: T[]): T[] {
  const arr = a.slice();
  for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; }
  return arr;
}

function ensureQueue() {
  if (queue.length) return;
  const qs = taxonomyQuizzes();
  const p = getProgress();
  const unanswered = qs.filter((q) => !p.quizAnswers[q.quiz_id]);
  queue = shuffled(unanswered).concat(shuffled(qs.filter((q) => p.quizAnswers[q.quiz_id])));
  cursor = 0;
}

export function renderTaxonomy(root: HTMLElement) {
  const ds = getDataset();
  ensureQueue();
  root.innerHTML = '';

  const head = document.createElement('div'); head.className = 'view-head';
  head.innerHTML = `
    <h2 class="section-title">${s('navTaxonomy')}</h2>
    <p class="lede">将标本归入正确的目，提交后显示鉴别依据与来源。Assign the specimen to its order; feedback explains why.</p>`;
  root.appendChild(head);

  const stats = document.createElement('div'); stats.className = 'stats'; root.appendChild(stats);
  const play = document.createElement('div'); play.className = 'play-area'; root.appendChild(play);

  function renderStats() {
    const p = getProgress();
    const acc = p.answered ? Math.round((p.correct / p.answered) * 100) : 0;
    stats.replaceChildren();
    for (const [label,value] of [
      [s('answerd'), String(p.answered)], [s('accuracy'), acc+'%'],
      [s('streak'), String(p.streak)], [s('order'), String(ds.orders.length)],
    ]) {
      const stat = document.createElement('div'); stat.className = 'stat';
      const name = document.createElement('span'); name.className = 'micro'; name.textContent = label;
      const score = document.createElement('b'); score.className = 'num'; score.textContent = value;
      stat.append(name,score);
      if (label === s('streak')) {
        const best = document.createElement('span'); best.className = 'faint num';
        best.textContent = '/' + p.bestStreak;
        stat.append(best);
      }
      stats.append(stat);
    }
  }

  function draw() {
    if (!queue.length) { play.innerHTML = '<p class="muted center">题库生成中 / No quiz items yet.</p>'; return; }
    cursor = ((cursor % queue.length) + queue.length) % queue.length;
    const q = queue[cursor];
    play.innerHTML = '';
    play.appendChild(renderQuizCard(q, {
      onNext: () => { cursor++; renderStats(); draw(); },
      onInspect: (m: Media) => openModal(createImageViewer(m, { showFull: true }), { title: m.species, wide: true }),
    }));
    const idx = document.createElement('p'); idx.className = 'faint mono center';
    idx.textContent = `${cursor + 1} / ${queue.length}`;
    play.appendChild(idx);
  }

  renderStats();
  draw();
}
