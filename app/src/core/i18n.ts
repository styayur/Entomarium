import type { Lang, LocalizedText } from './types';

export type I18nMode = Lang | 'both';

let mode: I18nMode = 'both';
try {
  const value = localStorage.getItem('ema.i18n');
  if (value==='en' || value==='zh-CN') mode=value;
} catch { /* storage disabled */ }

export function getMode(): I18nMode { return mode; }
export function setMode(m: I18nMode) {
  mode = m;
  try { localStorage.setItem('ema.i18n', m); } catch { /* session only */ }
  document.documentElement.dataset.lang = m === 'both' ? 'zh-CN' : m;
}

/** Render a localized field. `both` stacks Chinese over English. */
export function t(x: LocalizedText | undefined | null): string {
  if (!x) return '';
  if (mode === 'both') {
    const a = x['zh-CN'], b = x.en;
    if (a && b && a !== b) return `${a}\u2009/ ${b}`; // thin space + slash
    return a || b || '';
  }
  return x[mode] || x['zh-CN'] || x.en || '';
}

export function tLine(x: LocalizedText | undefined | null): string[] {
  if (!x) return [];
  if (mode === 'both') return [x['zh-CN'], x.en].filter((v, i, arr) => v && v !== arr[1 - i]);
  return [x[mode] || x['zh-CN'] || x.en].filter(Boolean);
}

/** plain-string dictionary for fixed UI chrome */
const STRINGS: Record<string, LocalizedText> = {
  appTitle: { 'zh-CN': 'Entomarium', en: 'Entomarium' },
  tagline: { 'zh-CN': '开放昆虫分类标本馆', en: 'Open Insect Taxonomy Collection' },
  navPractice: { 'zh-CN': '练习', en: 'Train' },
  navEcology: { 'zh-CN': '生态', en: 'Ecology' },
  navTree: { 'zh-CN': '分类树', en: 'Taxon tree' },
  navTaxonomy: { 'zh-CN': '分类', en: 'Taxonomy' },
  navMorphology: { 'zh-CN': '形态', en: 'Morphology' },
  navComparison: { 'zh-CN': '对比', en: 'Compare' },
  navKey: { 'zh-CN': '检索', en: 'Key' },
  navCollection: { 'zh-CN': '标本馆', en: 'Collection' },
  navAbout: { 'zh-CN': '关于', en: 'About' },
  start: { 'zh-CN': '开始鉴定', en: 'Start identifying' },
  next: { 'zh-CN': '下一件', en: 'Next specimen' },
  check: { 'zh-CN': '提交', en: 'Check' },
  correct: { 'zh-CN': '正确', en: 'Correct' },
  incorrect: { 'zh-CN': '不正确', en: 'Not quite' },
  showAnswer: { 'zh-CN': '显示答案', en: 'Reveal' },
  source: { 'zh-CN': '来源', en: 'Source' },
  license: { 'zh-CN': '许可', en: 'License' },
  attribution: { 'zh-CN': '署名', en: 'Credit' },
  order: { 'zh-CN': '目', en: 'Order' },
  family: { 'zh-CN': '科', en: 'Family' },
  genus: { 'zh-CN': '属', en: 'Genus' },
  species: { 'zh-CN': '种', en: 'Species' },
  accuracy: { 'zh-CN': '正确率', en: 'Accuracy' },
  streak: { 'zh-CN': '连对', en: 'Streak' },
  answerd: { 'zh-CN': '已答', en: 'Answered' },
  collection: { 'zh-CN': '收藏', en: 'Collected' },
  search: { 'zh-CN': '搜索中文名 / 英文名 / 学名', en: 'Search common or scientific name' },
  allOrders: { 'zh-CN': '全部目', en: 'All orders' },
  zoomHint: { 'zh-CN': '滚轮或双指缩放，拖拽平移以观察细节', en: 'Scroll / pinch to zoom, drag to pan' },
  offlineReady: { 'zh-CN': '离线可用', en: 'Offline ready' },
  progressSaved: { 'zh-CN': '进度已存于本机', en: 'Progress saved on this device' },
  back: { 'zh-CN': '返回', en: 'Back' },
  resetProgress: { 'zh-CN': '重置进度', en: 'Reset progress' },
};

export function s(key: keyof typeof STRINGS): string { return t(STRINGS[key]); }

export function orderLabel(name: string, zh: string): string {
  if (mode === 'en') return name;
  if (mode === 'zh-CN') return zh;
  return `${zh} ${name}`;
}
