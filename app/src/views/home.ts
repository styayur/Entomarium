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
    <p class="kicker">Entomarium · v${ds.manifest.version} — Specimen</p>
    <h1>${m === 'en' ? 'Identify a real insect specimen' : m === 'zh-CN' ? '鉴定一件真实昆虫标本' : '鉴定真实昆虫标本 · Identify a real specimen'}</h1>
    <p class="sub">${m === 'en' ? 'Open insect taxonomy, built on real, license-clean observation data.' : '以真实、许可证合规的观察影像为基础的开放昆虫分类平台。'}</p>`;
  root.appendChild(hero);

  const quick = document.createElement('section'); quick.className = 'quick';
  const qtitle = document.createElement('div'); qtitle.className = 'micro'; qtitle.textContent = '随手一件 · a specimen to start';
  quick.appendChild(qtitle);
  if (qs.length) {
    const q = qs[Math.floor(Math.random() * qs.length)];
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
    ['taxonomy', '分类 Taxonomy', '按目标类归置标本'],
    ['morphology', '形态 Morphology', '放大观察翅与触角'],
    ['comparison', '对比 Compare', '易混淆组合辨析'],
    ['key', '检索 Dichotomy', '简化教学检索'],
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
  stats.innerHTML = `${ds.manifest.counts.orders} ${s('order')} · ${ds.manifest.counts.species} ${s('species')} · ${ds.manifest.counts.media} ${s('source')} · ${ds.manifest.counts.quizzes} quiz`;
  root.appendChild(stats);
}
