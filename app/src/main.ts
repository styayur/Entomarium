import './styles/tokens.css';
import { renderPhylogeny } from './views/phylogeny';
import { renderOntogeny } from './views/ontogeny';
import { renderStudy } from './views/study';
import { renderEcology } from './views/ecology';
import './styles/base.css';
import './styles/app.css';
import './styles/practice.css';
import { renderPractice } from './views/practice';
import { renderProgress } from './views/progress';
import { observeDisplayedMedia } from './core/learning';
import './styles/tree.css';
import './styles/family.css';
import { renderTree } from './views/tree';
import { renderFamily } from './views/family';
import { load, getDataset } from './core/store';
import { setMode, getMode, s, type I18nMode } from './core/i18n';
import { renderHome } from './views/home';
import { renderTaxonomy } from './views/taxonomy';
import { renderMorphology } from './views/morphology';
import { renderComparison } from './views/comparison';
import { renderDichotomy } from './views/dichotomy';
import { renderCollection } from './views/collection';
import { renderAbout } from './views/about';
import { closeModal } from './core/ui';
import { registerSW } from './core/sw';

const ROUTES = ['home','phylogeny','ontogeny','study','ecology', 'practice','progress','tree', 'family', 'taxonomy', 'morphology', 'comparison', 'key', 'collection', 'about'] as const;
type Route = (typeof ROUTES)[number];
const NAV: { route: Route; key: string }[] = [
  { route: 'practice', key: 'navPractice' },
  { route: 'tree', key: 'navTree' },
  { route: 'taxonomy', key: 'navTaxonomy' },
  { route: 'morphology', key: 'navMorphology' },
  { route: 'comparison', key: 'navComparison' },
  { route: 'key', key: 'navKey' },
  { route: 'collection', key: 'navCollection' },
  { route: 'ecology', key: 'navEcology' },
  { route: 'about', key: 'navAbout' },
];
const NAV_KEY_BY_ROUTE: Record<string, string> = Object.fromEntries(NAV.map((n) => [n.route, n.key]));

const app = document.getElementById('app')!;
let currentRoute: Route = 'home';

function routeFromHash(): Route {
  const h = (location.hash || '').replace(/^#\/?/, '').split('?')[0];
  return (ROUTES.includes(h as Route) ? h : 'home') as Route;
}

function go(route: Route) {
  if (location.hash !== `#/${route}`) location.hash = `#/${route}`;
  else render();
}

function buildShell(): { nav: HTMLElement; main: HTMLElement; langSeg: HTMLElement; themeBtn: HTMLElement } {
  app.innerHTML = '';
  const shell = document.createElement('div'); shell.className = 'shell';

  const top = document.createElement('header'); top.className = 'topbar';
  const tw = document.createElement('div'); tw.className = 'wrap';
  const brand = document.createElement('button'); brand.className = 'brand'; brand.style.border = '0'; brand.style.background = 'transparent'; brand.style.cursor = 'pointer';
  brand.innerHTML = `<b>Entomarium</b><span>Scientia Preview</span>`;
  brand.addEventListener('click', () => go('home'));
  tw.appendChild(brand);

  const nav = document.createElement('nav'); nav.className = 'nav';
  for (const item of NAV) {
    const b = document.createElement('button'); b.textContent = s(item.key as never); b.dataset.route = item.route;
    b.addEventListener('click', () => go(item.route));
    nav.appendChild(b);
  }
  tw.appendChild(nav);

  const langSeg = document.createElement('div'); langSeg.className = 'seg lang-seg';
  const langs: { id: I18nMode; label: string }[] = [{ id: 'zh-CN', label: '中' }, { id: 'both', label: '中/EN' }, { id: 'en', label: 'EN' }];
  for (const L of langs) {
    const b = document.createElement('button'); b.textContent = L.label; b.dataset.lang = L.id;
    b.setAttribute('aria-pressed', String(getMode() === L.id));
    b.addEventListener('click', () => { setMode(L.id); syncLang(langSeg); render(); });
    langSeg.appendChild(b);
  }
  tw.appendChild(langSeg);

  const themeBtn = document.createElement('button'); themeBtn.className = 'icon-btn'; themeBtn.textContent = '☾';
  themeBtn.setAttribute('aria-label', 'toggle theme');
  themeBtn.addEventListener('click', () => {
    const dark = document.documentElement.dataset.theme === 'dark';
    document.documentElement.dataset.theme = dark ? 'light' : 'dark';
    try { localStorage.setItem('ema.theme', dark ? 'light' : 'dark'); } catch { /* session only */ }
    themeBtn.textContent = dark ? '☾' : '☀';
  });
  tw.appendChild(themeBtn);

  top.appendChild(tw); shell.appendChild(top);
  const main = document.createElement('main'); const mw = document.createElement('div'); mw.className = 'wrap'; main.appendChild(mw);
  shell.appendChild(main);
  app.appendChild(shell);
  return { nav, main: mw, langSeg, themeBtn };
}

let shellParts: ReturnType<typeof buildShell> | null = null;

function syncLang(seg: HTMLElement) {
  seg.querySelectorAll<HTMLElement>('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === getMode())));
}

function render() {
  closeModal();
  document.documentElement.lang = getMode() === 'en' ? 'en' : 'zh-CN';
  if (!shellParts) shellParts = buildShell();
  // active nav + refresh labels so a language switch updates the chrome, not just the view body
  shellParts.nav.querySelectorAll<HTMLElement>('button').forEach((b) => {
    const k = NAV_KEY_BY_ROUTE[b.dataset.route || ''];
    if (k) b.textContent = s(k as never);
    b.setAttribute('aria-current', String(b.dataset.route === currentRoute));
  });
  shellParts.themeBtn.textContent = document.documentElement.dataset.theme === 'dark' ? '☀' : '☾';
  shellParts.main.innerHTML = '';
  try {
    switch (currentRoute) {
      case 'phylogeny': renderPhylogeny(shellParts.main); break;
      case 'ontogeny': renderOntogeny(shellParts.main); break;
      case 'home': renderHome(shellParts.main, (r) => go(r as Route)); break;
      case 'taxonomy': renderTaxonomy(shellParts.main); break;
      case 'morphology': renderMorphology(shellParts.main); break;
      case 'comparison': renderComparison(shellParts.main); break;
      case 'tree': renderTree(shellParts.main); break;
      case 'family': renderFamily(shellParts.main); break;
      case 'practice': renderPractice(shellParts.main); break;
      case 'progress': renderProgress(shellParts.main); break;
      case 'key': renderDichotomy(shellParts.main); break;
      case 'collection': renderCollection(shellParts.main); break;
      case 'study': renderStudy(shellParts.main); break;
      case 'ecology': renderEcology(shellParts.main); break;
      case 'about': renderAbout(shellParts.main); break;
    }
    if (!navigator.onLine) {
      const offline = document.createElement('p');
      offline.className = 'muted';
      offline.setAttribute('role','status');
      offline.textContent = '离线模式，仅显示已缓存的照片。联网后请刷新。 / Offline. Showing saved photos only. Reload when connected.';
      shellParts.main.prepend(offline);
    }
    window.scrollTo(0, 0);
  } catch (err) {
    console.error(err);
    shellParts.main.textContent = String(err);
  }
}

function initTheme() {
  let saved;
  try { saved = localStorage.getItem('ema.theme'); } catch { /* session only */ }
  const prefersDark = matchMedia('(prefers-color-scheme: dark)').matches;
  document.documentElement.dataset.theme = saved || (prefersDark ? 'dark' : 'light');
  document.documentElement.dataset.lang = getMode() === 'both' ? 'zh-CN' : getMode();
}

async function boot() {
  initTheme();
  registerSW();
  try {
    await load();
    observeDisplayedMedia(document.body);
  } catch (e) {
    app.innerHTML = `<div class="boot-error"><h2>加载失败 / Load failed</h2><p></p>
      <button class="btn btn--primary">重试 Retry</button></div>`;
    app.querySelector('p')!.textContent = String(e);
    app.querySelector('button')!.addEventListener('click', () => location.reload());
    return;
  }
  getDataset();
  window.addEventListener('hashchange', () => { currentRoute = routeFromHash(); render(); });
  currentRoute = routeFromHash();
  render();
}

boot();
