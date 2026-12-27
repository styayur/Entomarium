import type { Dataset, Media, QuizItem, Taxon, Manifest, MorphologyPayload, Taxonomy, Atlas } from './types';
import { idbGet, idbSet } from './db';
import { initializeLearning, favoriteIds } from './learning';

export { getProgress, recordAnswer, alreadyAnswered, resetProgress, toggleFavorite, isFavorite } from './learning';
export type { Progress } from './learning';

const BASE = import.meta.env.BASE_URL || '/';
const url = (p: string) => `${BASE}data/${p}`;

interface Indices {
  searchText: Map<string,string>;
  mediaById: Map<string, Media>;
  taxonById: Map<string, Taxon>;
  mediaByOrder: Map<string, Media[]>;
  quizzesByMode: Map<string, QuizItem[]>;
}

let cachedImages: Set<string> | undefined;
let dataset: Dataset | null = null;
let indices: Indices | null = null;

async function fetchJSON<T>(name: string, cacheKey: string, checksum?: string): Promise<T> {
  let bytes:ArrayBuffer;
  let retrieved=false;
  try {
    const r = await fetch(url(name), { cache: 'no-cache' });
    if (!r.ok) throw new Error(String(r.status));
    bytes = await r.arrayBuffer();
    retrieved=true;
  } catch {
    const cached = await idbGet<ArrayBuffer>(cacheKey);
    if (!(cached instanceof ArrayBuffer)) throw Error('Data unavailable: '+name);
    bytes=cached;
  }
  if (name!=='manifest.json') {
    if(!checksum)throw Error('Missing checksum: '+name);
    const digest = await crypto.subtle.digest('SHA-256',bytes);
    if (Array.from(new Uint8Array(digest),v=>v.toString(16).padStart(2,'0')).join('')!==checksum)
      throw Error('Content mismatch: '+name);
  }
  const data=JSON.parse(new TextDecoder().decode(bytes)) as T;
  if(retrieved)void idbSet(cacheKey,bytes);
  return data;
}

export async function load(): Promise<Dataset> {
  if (dataset) return dataset;
  const manifest = await fetchJSON<Manifest>('manifest.json', 'atlas:manifest');
  if (manifest.version !== import.meta.env.VITE_RELEASE_VERSION) {
    throw Error('正在切换数据版本，请稍候再刷新。 / Updating the collection. Reload shortly.');
  }
  const get = <T>(name: string) => fetchJSON<T>(name, manifest.version + ':' + manifest.checksums[name] + ':' + name, manifest.checksums[name]);
  const [taxa, media, quizzes, orders, morphology, atlas, taxonomy] = await Promise.all([
    get<Taxon[]>('taxa.json'),
    get<Media[]>('media.json'),
    get<QuizItem[]>('quizzes.json'),
    get<Array<{ name: string; zh: string }>>('orders.json'),
    get<MorphologyPayload>('morphology.json'),
    get<Atlas>('atlas.json'),
    get<Taxonomy>('taxonomy.json'),
  ]);
  // Apply display and teaching limits before indexing the offline subset.
  for(const item of media){
    if(taxonomy.imageObservations?.[item.media_id]?.view==='trace'){
      item.life_stage=null;
      item.sex=null;
    }
    if(item.life_stage==='egg')item.sex=null;
  }
  // Rebuild legacy exposure using the full catalogue before offline filtering.
  initializeLearning(media, quizzes);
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
  const aliases=new Map(ds.taxonomy.nodes.map(n=>[n.id,n.synonyms]));
  const searchText=new Map(ds.media.map(m=>{
    const names=taxonById.get(m.taxon_id)?.name_evidence?.map(n=>n.zh)??[];
    return [m.media_id,[...names,m.species,m.family,m.common_zh,m.common_en,m.order,m.order_zh,
      ...(aliases.get(m.taxon_id)??[])].join(' ').toLowerCase()];
  }));
  return { searchText, mediaById, taxonById, mediaByOrder, quizzesByMode };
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

export function favoritesList(): Media[] {
  return favoriteIds().map((id) => indices?.mediaById.get(id)).filter((m): m is Media => !!m);
}

// --- search for collection ---
export function searchMedia(query: string, orderFilter?: string): Media[] {
  const q = query.trim().toLowerCase();
  const src = orderFilter ? (mediaByOrder(orderFilter) || []) : getDataset().media;
  if (!q) return src;
  return src.filter(m=>indices?.searchText.get(m.media_id)?.includes(q));
}
