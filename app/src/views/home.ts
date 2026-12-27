import type { Media } from '../core/types';
import { getDataset, taxonomyQuizzes } from '../core/store';
import { renderQuizCard } from '../components/quizCard';
import { createImageViewer } from '../components/imageView';
import { openModal } from '../core/ui';
import { s, getMode } from '../core/i18n';

export function renderHome(root: HTMLElement, go: (route: string) => void) {
  const ds = getDataset();
  const qs = taxonomyQuizzes();
  root.innerHTML = '';

  const hero = document.createElement('section'); hero.className = 'hero';
  const m = getMode();
  hero.innerHTML = `
    <p class="kicker">Entomarium · v${ds.manifest.version} — Ecology</p>
    <h1>${m === 'en' ? 'Identify a real insect specimen' : m === 'zh-CN' ? '观察一件昆虫标本' : '昆虫观察室 · Specimen study'}</h1>
    <p class="sub">${m === 'en' ? 'Inspect the wings, antennae and legs. Which order fits the evidence?' : '放大照片，观察翅、触角和足，再试着判断它属于哪个目。'}</p>`;
  root.appendChild(hero);

  const quick = document.createElement('section'); quick.className = 'quick';

  if (qs.length) {
    const annotated = new Set(ds.atlas.hotspots.map(h => h.media_id));
    const pool = qs.filter(v => annotated.has(v.media_ids[0]));
    const first = document.documentElement.dataset.first;
    delete document.documentElement.dataset.first;
    const q = pool.find(q=>q.media_ids[0]===first) ?? (pool.length ? pool[Math.floor(Math.random() * pool.length)] : qs[0]);
    quick.appendChild(renderQuizCard(q, {
      onNext: () => go('taxonomy'),
      onInspect: (mm: Media) => openModal(createImageViewer(mm, { showFull: true }), { title: mm.species, wide: true }),
    }));
  } else {
    quick.innerHTML += '<p class="muted">题库生成中 / building quizzes…</p>';
  }
  root.appendChild(quick);

  const modes = document.createElement('nav'); modes.className = 'mode-grid';
  const items: [string, string, string][] = [
    ['practice', '练习 Train', '辨识、推理与盲检索'],
    ['ecology', '生态 Ecology', '生境与生命周期'],
    ['progress', '进度 Progress', '复习与本地存档'],
    ['taxonomy', '分类 Taxonomy', '按目归置标本'],
    ['morphology', '形态 Morphology', '放大观察翅与触角'],
    ['comparison', '对比 Compare', '易混淆组合辨析'],
    ['key', '检索 Dichotomy', '根据证据逐步排查'],
    ['collection', '标本馆 Collection', '浏览 · 搜索 · 收藏'],
    ['about', '关于 About', '数据 · 许可 · 方法'],
  ];
  for (const [route, title, desc] of items) {
    const b = document.createElement('button'); b.className = 'mode-card';
    b.innerHTML = `<b>${title}</b><span>${m === 'en' ? '' : desc}</span>`;
    b.addEventListener('click', () => go(route));
    modes.appendChild(b);
  }
  root.appendChild(modes);

  const stats = document.createElement('p'); stats.className = 'home-stats faint center';
  stats.innerHTML = `${ds.manifest.counts.orders} ${s('order')} · ${ds.manifest.counts.species} ${s('species')} · ${ds.manifest.counts.media} ${m === 'en' ? 'photos' : '影像'} · ${ds.manifest.counts.practice_items} ${m === 'en' ? 'exercises' : '练习'}`;
  root.appendChild(stats);
}
