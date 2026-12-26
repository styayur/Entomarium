// Release data model — mirrors data/schemas/* and pipeline output shapes.

export type Lang = 'zh-CN' | 'en';
export type LocalizedText = Record<Lang, string>;

export interface License {
  code: 'cc0' | 'cc-by' | 'cc-by-sa' | 'public-domain' | 'other-approved';
  name: string;
  version: string;
  url?: string;
  redistributable: boolean;
  commercial_use: boolean;
  tier?: string;
}

export interface LineageNode {
  taxon_id: string;
  scientific_name: string;
  rank?: string;
  zh?: string | null;
}

export interface CommonName {
  value: string;
  verification: 'expert' | 'literature' | 'community-unverified' | 'placeholder';
  source?: string;
}

export interface Taxon {
  taxon_id: string;
  scientific_name: string;
  rank: string;
  lineage: Partial<Record<'kingdom' | 'phylum' | 'class' | 'order' | 'family' | 'genus' | 'species', LineageNode>>;
  common_names?: Record<string, CommonName>;
  provenance: {
    source: string;
    source_record_id: string;
    source_url?: string;
    backbone?: string;
    backbone_version?: string;
    retrieved_at?: string;
  };
}

export interface Media {
  media_id: string;
  kind: 'specimen' | 'observation' | 'illustration';
  source: string;
  source_record_id: string;
  source_photo_id?: string;
  source_original_url: string;
  source_page_url: string;
  license: License;
  attribution: { required: boolean; creator: string; credit_text: string };
  fetched_at?: string;
  taxon_id: string;
  order: string;
  order_zh?: string;
  species: string;
  common_en?: string | null;
  common_zh?: string | null;
  family?: string | null;
  pair?: string;
  pair_side?: 'left' | 'right';
  identification_confidence: string;
  integrity: { sha256_original: string; bytes_original?: number };
  image: { width: number; height: number; format_original: string; format_derived?: string };
  files: { thumb_webp: string; full_webp: string; thumb_sha256?: string; full_sha256?: string };
  phash?: string;
  review?: { status: string; approved_for?: string[] };
}

export type QuizMode = 'taxonomy' | 'morphology' | 'comparison' | 'dichotomy';

export interface QuizOption {
  option_id: string;
  label: LocalizedText;
}

export interface QuizItem {
  quiz_id: string;
  mode: QuizMode;
  type: string;
  media_ids: string[];
  prompt: LocalizedText;
  options: QuizOption[];
  answer: string;
  explanation: { 'zh-CN': string; en: string; diagnostic_basis: string };
  evidence: { tier: string; answer_rank?: string };
  confusable_group?: string;
  split: 'train' | 'test';
  review: string;
}

export interface Manifest {
  version: string;
  generated_at: string;
  counts: Record<string, number>;
  orders_covered: string[];
  license_summary: Record<string, number>;
  checksums: Record<string, string>;
  sources: Array<{ name: string; note: string }>;
  gate_status: Record<string, 'pass' | 'fail' | string>;
}

export interface Dataset {
  taxa: Taxon[];
  media: Media[];
  quizzes: QuizItem[];
  orders: Array<{ name: string; zh: string }>;
  morphology: MorphologyPayload;
  manifest: Manifest;
}

export interface TraitEntry {
  zh: string;
  en: string;
  grade: string;
  note_zh: string;
  note_en: string;
}

export interface OrderDiag {
  zh: string;
  en: string;
  features_zh: string[];
  features_en: string[];
  caveat_zh: string;
  caveat_en: string;
}

export interface MorphologyPayload {
  trait_groups: Record<string, Record<string, TraitEntry>>;
  order_diag: Record<string, OrderDiag>;
  dichotomy_key: DichotomyKey;
  comparison_notes: Record<string, { zh: string; en: string; basis: string }>;
  verification: string;
  reference_works: string[];
}

export interface DichotomyNode {
  zh: string;
  en: string;
  yes: { goto: string };
  no: { goto: string };
  hint_zh: string;
  hint_en: string;
}

export interface DichotomyKey {
  intro_zh: string;
  intro_en: string;
  start: string;
  nodes: Record<string, DichotomyNode>;
  leaves: Record<string, LocalizedText>;
}
