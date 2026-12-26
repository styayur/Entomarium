import type { Dataset, Media, QuizItem, Taxon, Manifest, MorphologyPayload, Taxonomy, Atlas } from './types';
import { idbGet, idbSet } from './db';

const BASE = import.meta.env.BASE_URL || '/';
const url = (p: string) => `${BASE}data/${p}`;

export interface Progress {
  answered: number;
  correct: number;
  streak: number;
  bestStreak: number;
  byOrder: Record<string, { answered: number; correct: number }>;
  quizAnswers: Record<string, { correct: boolean; chosen: string; ts: number }>;
}
const EMPTY_PROGRESS: Progress = {
  answered: 0, correct: 0, streak: 0, bestStreak: 0, byOrder: {}, quizAnswers: {},
};

interface Indices {
  mediaById: Map<string, Media>;
  taxonById: Map<string, Taxon>;
  mediaByOrder: Map<string, Media[]>;
  quizzesByMode: Map<string, QuizItem[]>;
}

let cachedImages: Set<string> | undefined;
let dataset: Dataset | null = null;
let indices: Indices | null = null;
let progress: Progress = structuredClone(EMPTY_PROGRESS);
let favorites = new Set<string>();

async function fetchJSON<T>(name: string, cacheKey: string): Promise<T> {
  try {
    const r = await fetch(url(name), { cache: 'no-cache' });
    if (!r.ok) throw new Error(String(r.status));
    const data = await r.json() as T;
    idbSet(cacheKey, data);
    return data;
  } catch {
    const cached = await idbGet<T>(cacheKey);
    if (cached) return cached;
    throw new Error(`failed to load ${name}`);
  }
}

function seedFromLocalStorage() {
  try {
    const p = localStorage.getItem('ema.progress');
    if (p) progress = Object.assign(structuredClone(EMPTY_PROGRESS), JSON.parse(p));
    const f = localStorage.getItem('ema.favorites');
    if (f) favorites = new Set(JSON.parse(f));
  } catch { /* ignore */ }
}
function persist() {
  try {
    localStorage.setItem('ema.progress', JSON.stringify(progress));
    localStorage.setItem('ema.favorites', JSON.stringify([...favorites]));
  } catch { /* ignore */ }
}

export async function load(): Promise<Dataset> {
  if (dataset) return dataset;
  seedFromLocalStorage();
  const manifest = await fetchJSON<Manifest>('manifest.json', 'atlas:manifest');
  if (manifest.version !== import.meta.env.VITE_RELEASE_VERSION) {
    throw Error('正在切换数据版本，请稍候再刷新。 / Updating the collection. Reload shortly.');
  }
  const get = <T>(name: string) => fetchJSON<T>(name, manifest.version + ':' + manifest.checksums[name] + ':' + name);
  const [taxa, media, quizzes, orders, morphology, atlas, taxonomy] = await Promise.all([
    get<Taxon[]>('taxa.json'),
    get<Media[]>('media.json'),
    get<QuizItem[]>('quizzes.json'),
    get<Array<{ name: string; zh: string }>>('orders.json'),
    get<MorphologyPayload>('morphology.json'),
    get<Atlas>('atlas.json'),
    get<Taxonomy>('taxonomy.json'),
  ]);
  dataset = { taxa, media, quizzes, orders, morphology, atlas, taxonomy, manifest };
  if (navigator.onLine === false && 'caches' in window) {
    const names = (await caches.keys()).filter(key=>key.startsWith('entomarium-v'+manifest.version+'-'));
    const urls = new Set((await Promise.all(names.map(async name=>(await caches.open(name)).keys())))
      .flat().map(request=>new URL(request.url).pathname));
    cachedImages = new Set(media.filter(m=>urls.has(BASE+m.files.full_webp) && urls.has(BASE+m.files.thumb_webp))
      .map(m=>m.media_id));
    const available = cachedImages;
    dataset.media = media.filter(m => available.has(m.media_id));
    dataset.quizzes = quizzes.filter(q => q.media_ids.every(id => available.has(id)));
    dataset.atlas = { ...atlas, hotspots: atlas.hotspots.filter(h => available.has(h.media_id)) };
    dataset.morphology = { ...morphology, pairs: morphology.pairs.filter(pair =>
      ['left','right'].every(side => dataset!.media.some(m => m.pair === pair.id && m.pair_side === side))) };
  }
  indices = buildIndices(dataset);
  // hydrate media progress flags lazily
  return dataset;
}

function buildIndices(ds: Dataset): Indices {
  const mediaById = new Map(ds.media.map((m) => [m.media_id, m]));
  const taxonById = new Map(ds.taxa.map((t) => [t.taxon_id, t]));
  const mediaByOrder = new Map<string, Media[]>();
  for (const m of ds.media) {
    const arr = mediaByOrder.get(m.order) || [];
    arr.push(m); mediaByOrder.set(m.order, arr);
  }
  const quizzesByMode = new Map<string, QuizItem[]>();
  for (const q of ds.quizzes) {
    const arr = quizzesByMode.get(q.mode) || [];
    arr.push(q); quizzesByMode.set(q.mode, arr);
  }
  return { mediaById, taxonById, mediaByOrder, quizzesByMode };
}

export function getDataset(): Dataset { if (!dataset) throw new Error('not loaded'); return dataset; }
export function getIndices(): Indices { if (!indices) throw new Error('not loaded'); return indices; }
export function getMedia(id: string): Media | undefined { return indices?.mediaById.get(id); }
export function getTaxon(id: string): Taxon | undefined { return indices?.taxonById.get(id); }
export function quizzesByMode(mode: string): QuizItem[] { return indices?.quizzesByMode.get(mode) || []; }
export function mediaByOrder(order: string): Media[] { return indices?.mediaByOrder.get(order) || []; }

export function taxonomyQuizzes(): QuizItem[] {
  return quizzesByMode('taxonomy').filter(q=>!cachedImages || cachedImages.has(q.media_ids[0])).sort((a, b) => a.quiz_id.localeCompare(b.quiz_id));
}

// --- progress ---
export function getProgress(): Progress { return progress; }
export function recordAnswer(quizId: string, correct: boolean, order: string, chosen: string) {
  progress.quizAnswers[quizId] = { correct, chosen, ts: Date.now() };
  progress.answered += 1;
  if (correct) { progress.correct += 1; progress.streak += 1; progress.bestStreak = Math.max(progress.bestStreak, progress.streak); }
  else progress.streak = 0;
  const b = progress.byOrder[order] || (progress.byOrder[order] = { answered: 0, correct: 0 });
  b.answered += 1; if (correct) b.correct += 1;
  persist();
}
export function alreadyAnswered(quizId: string) { return !!progress.quizAnswers[quizId]; }
export function resetProgress() { progress = structuredClone(EMPTY_PROGRESS); persist(); }

// --- favorites / collection ---
export function isFavorite(id: string) { return favorites.has(id); }
export function toggleFavorite(id: string): boolean {
  if (favorites.has(id)) favorites.delete(id); else favorites.add(id);
  persist(); return favorites.has(id);
}
export function favoritesList(): Media[] {
  return [...favorites].map((id) => indices?.mediaById.get(id)).filter((m): m is Media => !!m);
}

// --- search for collection ---
export function searchMedia(query: string, orderFilter?: string): Media[] {
  const q = query.trim().toLowerCase();
  const src = orderFilter ? (mediaByOrder(orderFilter) || []) : getDataset().media;
  if (!q) return src;
  return src.filter((m) => {
    const names = getTaxon(m.taxon_id)?.name_evidence?.map(n=>n.zh) || [];
    const hay = [...names, m.species, m.family, m.common_zh, m.common_en, m.order, m.order_zh].join(' ').toLowerCase();
    return hay.includes(q);
  });
}
