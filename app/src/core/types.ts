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
  status?: 'active-inaturalist' | 'conflicting';
  status_source?: string;
  name_evidence?: {zh: string; grade: 'authority'|'regional'|'literature'; region:string; source:string;
    url:string; scope:string; checked:string}[];
  taxon_id: string;
  scientific_name: string;
  rank: string;
  lineage: Partial<Record<'kingdom' | 'phylum' | 'class' | 'order' | 'family' | 'genus' | 'complex' | 'species', LineageNode>>;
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
  sex?: string | null;
  life_stage?: string | null;
  annotation_source?: string | null;
  observation_license?: string | null;
  adult_key?: boolean;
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
  api:{schema_version:number;path:string;checksums:Record<string,string>};
  version: string;
  generated_at: string;
  counts: Record<string, number>;
  orders_covered: string[];
  license_summary: Record<string, number>;
  checksums: Record<string, string>;
  sources: Array<{ name: string; note: string }>;
  gate_status: Record<string, 'pass' | 'fail' | string>;
}

export interface TaxonomyNode {
  id: string; parent: string|null; rank: string; name: string; zh?: string; en?: string;
  synonyms: string[]; status: 'source'|'aligned'|'review'|'conflicting'; accepted?: string;
  authority?: string; reference?: string; notes: string[]; count: number;
}
interface GenusArm {genus:string;species:string;media_id:string;features:LocalizedText}
export interface FamilyArm {family:string; media_id:string; features:LocalizedText; image_sha256:string}
export interface FamilyKey {
  id:string; order:string; left:FamilyArm; right:FamilyArm; limit:LocalizedText;
  confidence:'moderate'; sources:{url:string;title:string}[];
}
export interface Taxonomy {
  phylogeny:import('./phylogeny').Phylogeny;
  schema_version:1; nodes:TaxonomyNode[]; families:FamilyKey[];
  recordViews?:string[];
  imageObservations?:Record<string,{view:string;note?:string;note_en?:string}>;
  genera?: {family:string;left:GenusArm;right:GenusArm;limit:LocalizedText;sources:FamilyKey['sources']}[];
  source:{history?:{id:string;source:string;display:string}[]; changes?:string; release:string; citation:string; license:string; retrieved:string; doi:string};
}
export interface Dataset {
  taxonomy: Taxonomy;
  atlas: Atlas;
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

export interface TeachingClaim {
  id:string; kind:'order_feature'|'order_caveat'|'trait'|'comparison';
  order?:string; index?:number; bucket?:string; key?:string; group?:string;
  scope:LocalizedText; confidence:string; status:string;
  sources:{id:string;title:string;url:string;section:string}[];
}
export interface MorphologyPayload {
  claims:TeachingClaim[];
  pairs: {id: string; zh: string; en: string; left: { order: string }; right: { order: string }}[];
  trait_groups: Record<string, Record<string, TraitEntry>>;
  order_diag: Record<string, OrderDiag>;
  key_source: 'atlas.json';
  comparison_notes: Record<string, { zh: string; en: string; basis: string }>;
  verification: string;
  reference_works: string[];
}

export interface AtlasTrait {
  ontology?: {id:string;version:string;sha256:string;license:string};
  id: string;
  name: LocalizedText;
  aliases: string[];
  group: string;
  scope: LocalizedText;
  definition: LocalizedText;
  limit: LocalizedText;
  positive: LocalizedText;
  negative: LocalizedText;
  grade: 'supporting' | 'auxiliary';
  sources: string[];
  verification: 'source-checked';
}

export interface Hotspot {
  full_sha256: string;
  order?: string;
  id: string;
  media_id: string;
  trait_id: string;
  x: number;
  y: number;
  r: number;
  verification: 'visual-checked';
}

export interface Decision {
  id: string;
  order: string;
  trait_id: string;
  question: LocalizedText;
  hint: LocalizedText;
}

export interface Atlas {
  schema_version: 1;
  traits: AtlasTrait[];
  hotspots: Hotspot[];
  key: Decision[];
  sources: Record<string, {title: string; url: string}>;
}
