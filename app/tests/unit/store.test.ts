import { createHash, webcrypto } from 'node:crypto';
import { describe, it, expect, vi, beforeEach } from 'vitest';

// Minimal fixtures shaped like the release files.
const media = [
  { media_id: 'med:1', kind: 'observation', source: 'inaturalist', source_record_id: '10',
    source_original_url: 'u', source_page_url: 'p',
    license: { code: 'cc-by', name: 'CC BY', version: '4.0', url: 'l', redistributable: true, commercial_use: true },
    attribution: { required: true, creator: 'A', credit_text: '(c) A' },
    taxon_id: 'inat:1', order: 'Coleoptera', order_zh: '鞘翅目', species: 'Coccinella septempunctata',
    common_zh: '七星瓢虫', common_en: 'Ladybird', family: 'Coccinellidae',
    identification_confidence: 'research_grade', integrity: { sha256_original: 'x'.repeat(64) },
    image: { width: 1000, height: 800, format_original: 'jpeg' },
    files: { thumb_webp: 'assets/thumbs/med_1.webp', full_webp: 'assets/full/med_1.webp' },
    review: { status: 'auto-approved', approved_for: ['quiz'] } },
  { media_id: 'med:2', kind: 'observation', source: 'inaturalist', source_record_id: '11',
    source_original_url: 'u', source_page_url: 'p',
    license: { code: 'cc0', name: 'CC0', version: '1.0', url: 'l', redistributable: true, commercial_use: true },
    attribution: { required: false, creator: 'B', credit_text: 'CC0' },
    taxon_id: 'inat:2', order: 'Lepidoptera', order_zh: '鳞翅目', species: 'Vanessa cardui',
    common_zh: '小红蛱蝶', common_en: 'Painted Lady', family: 'Nymphalidae',
    identification_confidence: 'research_grade', integrity: { sha256_original: 'y'.repeat(64) },
    image: { width: 900, height: 1200, format_original: 'jpeg' },
    files: { thumb_webp: 'assets/thumbs/med_2.webp', full_webp: 'assets/full/med_2.webp' },
    review: { status: 'auto-approved', approved_for: ['quiz'] } },
];
const taxa = [ { taxon_id: 'inat:1', scientific_name: 'Coccinella septempunctata', rank: 'species',
  lineage: { order: { taxon_id: 'o', scientific_name: 'Coleoptera' }, family: { taxon_id: 'f', scientific_name: 'Coccinellidae' } },
  provenance: { source: 'inaturalist', source_record_id: '1' } } ];
const quizzes = [
  { quiz_id: 'q:med:1', mode: 'taxonomy', type: 'order_identify', media_ids: ['med:1'],
    prompt: { 'zh-CN': '哪个目？', en: 'Which order?' },
    options: [{ option_id: 'Coleoptera', label: { 'zh-CN': '鞘翅目', en: 'Coleoptera' } }, { option_id: 'Lepidoptera', label: { 'zh-CN': '鳞翅目', en: 'Lepidoptera' } }],
    answer: 'Coleoptera', explanation: { 'zh-CN': 'x', en: 'y', diagnostic_basis: 'z' },
    evidence: { tier: 'research_grade', answer_rank: 'order' }, split: 'train', review: 'auto' },
  { quiz_id: 'q:med:2', mode: 'taxonomy', type: 'order_identify', media_ids: ['med:2'],
    prompt: { 'zh-CN': '哪个目？', en: 'Which order?' },
    options: [{ option_id: 'Coleoptera', label: { 'zh-CN': '鞘翅目', en: 'Coleoptera' } }, { option_id: 'Lepidoptera', label: { 'zh-CN': '鳞翅目', en: 'Lepidoptera' } }],
    answer: 'Lepidoptera', explanation: { 'zh-CN': 'x', en: 'y', diagnostic_basis: 'z' },
    evidence: { tier: 'research_grade', answer_rank: 'order' }, split: 'test', review: 'auto' },
];
const orders = [{ name: 'Coleoptera', zh: '鞘翅目' }, { name: 'Lepidoptera', zh: '鳞翅目' }];
const manifest = { version: import.meta.env.VITE_RELEASE_VERSION, generated_at: 'now', counts: { orders: 2, species: 2, media: 2, quizzes: 2 },
  orders_covered: ['Coleoptera', 'Lepidoptera'], license_summary: { 'cc-by': 1, cc0: 1 }, checksums: {}, sources: [], gate_status: {} };
const morphology = { trait_groups: {}, order_diag: {}, dichotomy_key: { intro_zh: '', intro_en: '', start: '', nodes: {}, leaves: {} }, comparison_notes: {}, verification: 'curated', reference_works: [] };

const FILES: Record<string, unknown> = {
  'taxonomy.json': {schema_version:1,nodes:[],families:[]},
  'atlas.json': { schema_version: 1, traits: [], hotspots: [], key: [], sources: {} },
  'manifest.json': manifest, 'taxa.json': taxa, 'media.json': media,
  'quizzes.json': quizzes, 'orders.json': orders, 'morphology.json': morphology,
};

beforeEach(() => {
  vi.resetModules();
  vi.stubGlobal('crypto', webcrypto);
  manifest.checksums=Object.fromEntries(Object.entries(FILES).filter(([name])=>name!=='manifest.json')
    .map(([key,obj])=>[key,createHash('sha256').update(JSON.stringify(obj)).digest('hex')]));
  localStorage.clear();
  global.fetch = vi.fn(async (u: string) => {
    const key = u.split('/data/')[1];
    if (key in FILES) return new Response(JSON.stringify(FILES[key]));
    throw new Error('404 ' + u);
  }) as any;
});

async function freshStore() {
  const store = await import('../../src/core/store');
  await store.load();
  return store;
}

describe('store', () => {
  it('rejects a changed table before indexing it', async()=>{
    Object.assign(manifest.checksums,{'media.json':'0'.repeat(64)});
    await expect(freshStore()).rejects.toThrow('Content mismatch');
  });
  it('rejects missing checksums',async()=>{
    Reflect.deleteProperty(manifest.checksums,'orders.json');
    await expect(freshStore()).rejects.toThrow('Missing checksum');
  });
  it('loads and indexes dataset', async () => {
    const store = await freshStore();
    expect(store.getDataset().media.length).toBe(2);
    expect(store.getMedia('med:1')?.species).toBe('Coccinella septempunctata');
    expect(store.mediaByOrder('Coleoptera').length).toBe(1);
    expect(store.taxonomyQuizzes().length).toBe(2);
  });

  it('searches by chinese, english and scientific name', async () => {
    const store = await freshStore();
    expect(store.searchMedia('七星瓢虫').length).toBe(1);
    expect(store.searchMedia('Vanessa').length).toBe(1);
    expect(store.searchMedia('Ladybird', 'Coleoptera').length).toBe(1);
    expect(store.searchMedia('Ladybird', 'Lepidoptera').length).toBe(0);
  });

  it('records answers and updates accuracy/streak', async () => {
    const store = await freshStore();
    store.recordAnswer('q:med:1', true, 'Coleoptera', 'Coleoptera');
    store.recordAnswer('q:med:2', false, 'Lepidoptera', 'Coleoptera');
    const p = store.getProgress();
    expect(p.answered).toBe(2); expect(p.correct).toBe(1);
    expect(p.byOrder['Lepidoptera']).toEqual({ answered: 1, correct: 0 });
  });

  it('toggles favorites without login', async () => {
    const store = await freshStore();
    expect(store.isFavorite('med:1')).toBe(false);
    store.toggleFavorite('med:1');
    expect(store.isFavorite('med:1')).toBe(true);
    expect(store.favoritesList().map((m) => m.media_id)).toContain('med:1');
  });
});
