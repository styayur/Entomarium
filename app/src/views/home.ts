import type { Media } from '../core/types';
import { getDataset, taxonomyQuizzes } from '../core/store';
import { renderQuizCard } from '../components/quizCard';
import { createImageViewer } from '../components/imageView';
import { openModal } from '../core/ui';
import { s, t, getMode } from '../core/i18n';

export function renderHome(root: HTMLElement, go: (route: string) => void) {
  const ds = getDataset();
  const qs = taxonomyQuizzes();
  root.innerHTML = '';

  const hero = document.createElement('section'); hero.className = 'hero';
  const m = getMode();
  const tr=(zh:string,en:string)=>t({'zh-CN':zh,en});
  hero.innerHTML = `
    <p class="kicker">Entomarium · v${ds.manifest.version} — Naturalis · dev</p>
    <h1>${m === 'en' ? 'Identify a real insect specimen' : m === 'zh-CN' ? '观察一件昆虫标本' : '昆虫观察室 · Specimen study'}</h1>
    <p class="sub">${m === 'en' ? 'Inspect the wings, antennae and legs. Which order fits the evidence?' : '放大照片，观察翅、触角和足，再试着判断它属于哪个目。'}</p>`;
  const evolution=document.createElement('a');
  evolution.href='#/phylogeny';
  evolution.textContent=tr('打开演化树','Explore phylogeny')+' →';
  hero.append(evolution);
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
    ['study',tr('标本工作台','Specimen study'),tr('从一张照片追溯证据','Trace evidence from a photograph')],
    ['practice',tr('练习','Practice'),tr('辨识、推理与盲检索','Identify, reason and key')],
    ['phylogeny',tr('系统发育树','Phylogeny'),tr('追溯共同祖先，检验分支假说','Trace ancestors and compare hypotheses')],
    ['ontogeny',tr('个体发育','Life history'),tr('对照虫态与生活史','Compare stages and life cycles')],
    ['ecology',tr('生态','Ecology'),tr('生境与生活史','Habitats and life histories')],
    ['progress',tr('进度','Progress'),tr('复习与本地存档','Review and save progress')],
    ['taxonomy',tr('分类','Taxonomy'),tr('按目归置标本','Sort by order')],
    ['morphology',tr('形态','Morphology'),tr('放大观察翅与触角','Inspect wings and antennae')],
    ['comparison',tr('对比','Compare'),tr('辨析易混类群','Compare lookalikes')],
    ['key',tr('检索','Key'),tr('根据证据逐步排查','Narrow down candidates')],
    ['collection',tr('标本馆','Collection'),tr('浏览、搜索与收藏','Browse, search and save')],
    ['about',tr('关于','About'),tr('数据、许可与方法','Data, licences and methods')],
  ];
  for (const [route, title, desc] of items) {
    const b = document.createElement('button'); b.className = 'mode-card';
    b.innerHTML = `<b>${title}</b><span>${desc}</span>`;
    b.addEventListener('click', () => go(route));
    modes.appendChild(b);
  }
  root.appendChild(modes);

  const stats = document.createElement('p'); stats.className = 'home-stats faint center';
  stats.innerHTML = `${ds.manifest.counts.orders} ${s('order')} · ${ds.manifest.counts.species} ${s('species')} · ${ds.manifest.counts.media} ${m === 'en' ? 'photos' : '影像'} · ${ds.manifest.counts.practice_items} ${m === 'en' ? 'exercises' : '练习'}`;
  root.appendChild(stats);
}
