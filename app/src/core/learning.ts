import type { Media, QuizItem } from './types';

export interface PracticeRef {
  id: string;
  mode: string;
  order: string;
  trait: string;
  group?: string;
  mediaIds: string[];
  observationIds: string[];
  split: 'train' | 'test';
}
export type PracticeKind = 'train' | 'review' | 'transfer';
export interface Count { answered: number; correct: number }
type Counts = Record<string, Count>;
interface Answer { correct: boolean; chosen: string; ts: number }
export interface Progress extends Count {
  streak: number;
  bestStreak: number;
  byOrder: Counts;
  quizAnswers: Record<string, Answer>;
}
interface Card extends Count {
  mode: string;
  order: string;
  trait: string;
  group?: string;
  run: number;
}
interface Schedule {
  schema_version: 1;
  cards: Record<string, Card>;
  transfer: Count;
  mediaIds: string[];
  observationIds: string[];
}
interface Backup { progress: Progress; favorites: string[]; learning: Schedule; sessions?: Journal }
type Settings = import('./session').Settings;
export interface Journal {
  saved:{name:string;settings:Settings}[];
  history:{date:number;score:number;total:number;settings:Settings}[];
}
const SESSIONS = 'ema.sessions';

function validateJournal(log: Journal) {
  shape(log,['saved','history']);
  check(Array.isArray(log.saved) && log.saved.length<=20 && Array.isArray(log.history) && log.history.length<=30);
  function validate(c:Settings) {
    const options = {
      rank:['order','family','genus','species'],level:['basic','advanced'],review:['all','errors','weak'],
      topic:['identify','taxonomy','morphology','ecology','stage','cycle','evidence','phylogeny','contrast','mixed'],
      format:['any','sequence','choice','typed'],form:['','complete','incomplete','ametabolous'],
      stage:['','egg','larva','pupa','adult','nymph','juvenile']
    };
    const legacy = ['stage','form','hypothesis','branch'].filter(k=>!Object.hasOwn(c,k));
    shape(c,['taxa','unseen','count','hypothesis','branch',...Object.keys(options)].filter(k=>!legacy.includes(k)));
    ids(c.taxa,5000);
    check(c.taxa.every(x=>/^inat:[1-9]\d*$/.test(x)) && typeof c.unseen==='boolean');
    whole(c.count,100);
    check(c.count>0);
    for(const [key,values] of Object.entries(options)){
      if(!legacy.includes(key))check(values.includes(String(c[key as keyof Settings])) && typeof c[key as keyof Settings]==='string');
    }
    for(const key of ['hypothesis','branch'] as const)if(!legacy.includes(key)&&c[key]!=='')identifier(c[key]);
  }
  for(const row of log.saved){
    shape(row,['name','settings']);
    check(typeof row.name==='string' && row.name.trim() && row.name.length<=55);
    validate(row.settings);
  }
  for(const row of log.history){
    shape(row,['date','total','score','settings']);
    whole(row.date,8.64e15);whole(row.total,100);whole(row.score,row.total);
    validate(row.settings);
  }
}

let unsavedJournal:Journal|undefined;
let protectJournal=false;
export function saveJournal(journal:Journal){
  validateJournal(journal);
  unsavedJournal=journal;
  if(protectJournal)return false;
  try{
    localStorage.setItem(SESSIONS,JSON.stringify(journal));
    unsavedJournal=undefined;
    return true;
  }catch{return false;}
}

export function sessionJournal():Journal{
  if(unsavedJournal)return unsavedJournal;
  let text:string|null;
  try{ text=localStorage.getItem(SESSIONS); }
  catch{
    protectJournal=true;
    return {saved:[],history:[]};
  }
  if(text===null){protectJournal=false;return {saved:[],history:[]};}
  const data=parse(text);
  validateJournal(data);
  protectJournal=false;
  return data;
}

const PROGRESS = 'ema.progress', FAVORITES = 'ema.favorites', LEARNING = 'ema.learning';
export const MAX_BACKUP_BYTES = 2 * 1024 * 1024;
export const REVIEW_DAYS = [1, 3, 7, 14, 30] as const;
const DAY = 86_400_000;
const zero = (): Count => ({ answered: 0, correct: 0 });
const emptyProgress = (): Progress => ({ ...zero(), streak: 0, bestStreak: 0, byOrder: {}, quizAnswers: {} });
const emptySchedule = (): Schedule => ({ schema_version: 1, cards: {}, transfer: zero(), mediaIds: [], observationIds: [] });

// Legacy keys remain authoritative, including after an offline rollback.
let state: Backup = { progress: emptyProgress(), favorites: [], learning: emptySchedule() };
let status: 'saved' | 'memory' | 'protected' = 'saved';
let pendingTransfer: string | undefined;
const observationOf = new Map<string, string>();
const imagesOf = new Map<string, string[]>();
const visiblePaths = new Map<string, string>();

function check(condition: unknown): asserts condition {
  if (!condition) throw new Error('Invalid Entomarium learning data');
}

function identifier(value: unknown): asserts value is string {
  check(typeof value === 'string' && /^[A-Za-z0-9_][A-Za-z0-9_.:-]{0,159}$/.test(value));
  check(value !== 'prototype' && !Object.hasOwn(Object.prototype, value));
}

function choice(value: unknown) {
  check(typeof value === 'string' && value.length <= 160 && /^[a-zA-Z0-9 _.:-]*$/.test(value));
  check(value !== 'prototype' && !Object.hasOwn(Object.prototype, value));
}

function shape(value: unknown, keys: string[]): asserts value is Record<string, unknown> {
  check(value && typeof value === 'object' && !Array.isArray(value));
  check(Object.keys(value).length === keys.length && keys.every(k => Object.hasOwn(value, k)));
}

function ids(value: unknown, max = 20_000): asserts value is string[] {
  check(Array.isArray(value) && value.length <= max);
  value.forEach(identifier);
}

function entries<T>(value: Record<string, T>): [string, T][] {
  check(value && typeof value === 'object' && !Array.isArray(value));
  const rows = Object.entries(value);
  check(rows.length <= 10_000);
  rows.forEach(([id]) => identifier(id));
  return rows;
}

function whole(n: number, max = 1_000_000_000) {
  check(Number.isSafeInteger(n) && n >= 0 && n <= max);
}

function count(c: Count) {
  shape(c, ['answered', 'correct']);
  whole(c.answered);
  whole(c.correct, c.answered);
}

function validateProgress(p: Progress) {
  shape(p, ['answered', 'correct', 'streak', 'bestStreak', 'byOrder', 'quizAnswers']);
  whole(p.answered);
  whole(p.correct, p.answered);
  whole(p.bestStreak, p.correct);
  whole(p.streak, p.bestStreak);
  let answered = 0, correct = 0;
  for (const [, c] of entries(p.byOrder)) {
    count(c);
    answered += c.answered;
    correct += c.correct;
  }
  check(answered === p.answered && correct === p.correct);
  let latestRight = 0, latestWrong = 0;
  for (const [, a] of entries(p.quizAnswers)) {
    shape(a, ['correct', 'chosen', 'ts']);
    check(typeof a.correct === 'boolean');
    choice(a.chosen);
    whole(a.ts, 8_640_000_000_000_000 - 30 * DAY);
    if (a.correct) latestRight++; else latestWrong++;
  }
  check(latestRight <= correct && latestWrong <= answered - correct);
}

function validateSchedule(l: Schedule, p: Progress) {
  shape(l, ['schema_version', 'cards', 'transfer', 'mediaIds', 'observationIds']);
  check(l.schema_version === 1);
  ids(l.mediaIds);
  ids(l.observationIds);
  check(new Set(l.mediaIds).size === l.mediaIds.length && new Set(l.observationIds).size === l.observationIds.length);
  count(l.transfer);
  const perOrder: Counts = {};
  let answered = 0, correct = 0, distinct = 0;
  for (const [id, c] of entries(l.cards)) {
    const keys = ['mode', 'order', 'trait', 'run', 'answered', 'correct'];
    if (c?.group !== undefined) { identifier(c.group); keys.push('group'); }
    shape(c, keys);
    identifier(c.mode);
    identifier(c.order);
    if (c.trait !== '') identifier(c.trait);
    whole(c.answered);
    whole(c.correct, c.answered);
    whole(c.run, c.correct);
    const last = p.quizAnswers[id];
    check(last && c.answered > 0 && last.correct === (c.run > 0));
    check(c.correct < c.answered || c.run === c.answered);
    const sum = perOrder[c.order] ??= zero();
    sum.answered += c.answered;
    sum.correct += c.correct;
    const order = p.byOrder[c.order];
    check(order && sum.correct <= order.correct &&
      sum.answered - sum.correct <= order.answered - order.correct);
    answered += c.answered;
    correct += c.correct;
    distinct++;
  }
  check(correct <= p.correct && answered - correct <= p.answered - p.correct);
  check(l.transfer.answered <= distinct && l.transfer.correct <= correct &&
    l.transfer.answered - l.transfer.correct <= answered - correct);
}

function validateFavorites(f: string[]) {
  ids(f);
  check(f.every(id => /^med:[1-9]\d*$/.test(id)));
  check(new Set(f).size === f.length);
}

function parse(text: string) {
  check(typeof text === 'string' && text.length <= MAX_BACKUP_BYTES &&
    new TextEncoder().encode(text).length <= MAX_BACKUP_BYTES);
  return JSON.parse(text);
}

// Write only the keys that changed. Never publish an import to the running
// store unless all writes completed. Roll back earlier writes on quota errors.
function write(next: Backup, keys: string[]) {
  const prior = new Map<string, string | null>();
  try {
    for (const key of keys) {
      const value = key === SESSIONS ? next.sessions : key === LEARNING ? next.learning : key === FAVORITES ? next.favorites : next.progress;
      const serialized = JSON.stringify(value);
      const old = localStorage.getItem(key);
      if (serialized === old) continue;
      localStorage.setItem(key, serialized);
      prior.set(key, old);
    }
  } catch (e) {
    for (const [key, old] of [...prior].reverse()) {
      try {
        if (old === null) localStorage.removeItem(key);
        else localStorage.setItem(key, old);
      } catch { status = 'memory'; }
    }
    throw e;
  }
}

function save(...keys: string[]) {
  if (status === 'protected') return;
  try {
    write(state, status === 'memory' ? [PROGRESS, FAVORITES, LEARNING] : keys);
    status = 'saved';
  } catch { status = 'memory'; }
}

function replace(next: Backup) {
  write(next, next.sessions ? [PROGRESS, FAVORITES, LEARNING, SESSIONS] : [PROGRESS, FAVORITES, LEARNING]);
  if(next.sessions){unsavedJournal=undefined;protectJournal=false;}
  state = {progress:next.progress, favorites:next.favorites, learning:next.learning};
  pendingTransfer = undefined;
  status = 'saved';
}

// Earlier releases only stored the most recent answer per quiz. Restore
// exposure without guessing attempt counts, skills, or a new answer key.
function recoverSeen(data: Backup) {
  const photos = new Set([...data.learning.mediaIds, ...data.favorites]);
  for (const id of Object.keys(data.progress.quizAnswers)) {
    const legacy = /^q:[oc](\d+)$/.exec(id);
    if (legacy) photos.add('med:' + legacy[1]);
    for (const image of imagesOf.get(id) ?? []) photos.add(image);
  }
  const observations = new Set(data.learning.observationIds);
  for (const id of photos) {
    const observation = observationOf.get(id);
    if (observation) observations.add(observation);
  }
  data.learning.mediaIds = [...photos];
  data.learning.observationIds = [...observations];
}

export function initializeLearning(
  media: Pick<Media, 'media_id' | 'source_record_id' | 'files'>[] = [],
  quizzes: Pick<QuizItem, 'quiz_id' | 'media_ids'>[] = [],
) {
  unsavedJournal=undefined;
  protectJournal=false;
  observationOf.clear();
  imagesOf.clear();
  visiblePaths.clear();
  for (const m of media) {
    observationOf.set(m.media_id, m.source_record_id);
    visiblePaths.set(m.files.full_webp, m.media_id);
    visiblePaths.set(m.files.thumb_webp, m.media_id);
  }
  for (const q of quizzes) imagesOf.set(q.quiz_id, q.media_ids);
  status = 'saved';
  pendingTransfer = undefined;
  state = { progress: emptyProgress(), favorites: [], learning: emptySchedule() };
  // Read each key independently, so a damaged record cannot erase favorites.
  function read<T>(key: string, initial: T, validate: (v: T) => void): T {
    let text;
    try { text = localStorage.getItem(key); }
    // A transient read failure must never be followed by overwriting the
    // unread original with an empty snapshot.
    catch { status = 'protected'; return initial; }
    if (text === null) return initial;
    try {
      const parsed: T = parse(text);
      validate(parsed);
      return parsed;
    } catch { status = 'protected'; return initial; }
  }
  state.progress = read(PROGRESS, state.progress, validateProgress);
  state.favorites = read(FAVORITES, state.favorites, validateFavorites);
  state.learning = read(LEARNING, state.learning, v => validateSchedule(v, state.progress));
  recoverSeen(state);
  save(LEARNING);
}

export function exportLearning(): string {
  const sessions=sessionJournal();
  const text=JSON.stringify(protectJournal && !unsavedJournal ? state : {...state,sessions});
  check(new TextEncoder().encode(text).length<=MAX_BACKUP_BYTES);
  return text;
}

export function partialJournalBackup(){
  return protectJournal;
}

function backup(text: string): Backup {
  const candidate = parse(text);
  const current = candidate && Object.hasOwn(candidate, 'learning');
  const journal=current && Object.hasOwn(candidate,'sessions');
  shape(candidate, journal ? ['progress','favorites','learning','sessions'] : current ? ['progress', 'favorites', 'learning'] : ['progress', 'favorites']);
  const data = candidate as unknown as Backup;
  if (!current) data.learning = emptySchedule();
  if (journal) validateJournal(data.sessions!);
  validateProgress(data.progress);
  validateFavorites(data.favorites);
  validateSchedule(data.learning, data.progress);
  recoverSeen(data);
  validateSchedule(data.learning, data.progress);
  return data;
}

export function previewImport(text: string) {
  const data = backup(text);
  return { answered: data.progress.answered, favorites: data.favorites.length };
}

export function importLearning(text: string) { replace(backup(text)); }

export function isUnseen(item:PracticeRef){
  return !alreadyAnswered(item.id) && !item.mediaIds.some(id=>state.learning.mediaIds.includes(id))
    && !item.observationIds.some(id=>state.learning.observationIds.includes(id));
}

export function clearLearning() {
  replace({ progress: emptyProgress(), favorites: [], learning: emptySchedule(), sessions:{saved:[],history:[]} });
}

// Keep the old reset button's semantics. Only the explicit clear-all operation
// on the progress page also clears the collection.
export function resetProgress() {
  const next = { progress: emptyProgress(), favorites: state.favorites, learning: emptySchedule() };
  recoverSeen(next);
  replace(next);
}

export function getProgress(): Progress { return state.progress; }
export function alreadyAnswered(id: string) { return Object.hasOwn(state.progress.quizAnswers, id); }
export function favoriteIds() { return [...state.favorites]; }
export function isFavorite(id: string) { return state.favorites.includes(id); }

export function toggleFavorite(id: string) {
  validateFavorites([id]);
  const on = !isFavorite(id);
  if (on) state.favorites.push(id);
  else state.favorites = state.favorites.filter(f => f !== id);
  remember([id], []);
  save(FAVORITES, LEARNING);
  return on;
}

function remember(mediaIds: string[], observationIds: string[]) {
  const l = state.learning;
  let changed = false;
  for (const id of mediaIds) {
    if (!l.mediaIds.includes(id)) { l.mediaIds.push(id); changed = true; }
    const source = observationOf.get(id);
    if (source && !l.observationIds.includes(source)) { l.observationIds.push(source); changed = true; }
  }
  for (const id of observationIds) {
    if (!l.observationIds.includes(id)) { l.observationIds.push(id); changed = true; }
  }
  return changed;
}

export function markObserved(mediaId: string, observationId: string) {
  identifier(mediaId);
  identifier(observationId);
  if (remember([mediaId], [observationId])) save(LEARNING);
}

// Observe displayed local collection assets, including a second angle of an
// observation, without treating preloads or off-screen tiles as viewed.
export function observeDisplayedMedia(root: HTMLElement) {
  const active = new Set<HTMLImageElement>();
  function record(img: HTMLImageElement) {
    if (!active.has(img) || !img.naturalWidth || !root.contains(img)) return;
    const url = new URL(img.currentSrc || img.src, document.baseURI);
    if (url.origin !== location.origin) return;
    const base = new URL(import.meta.env.BASE_URL, document.baseURI).pathname;
    if (!url.pathname.startsWith(base)) return;
    const id = visiblePaths.get(url.pathname.slice(base.length));
    const observation = id && observationOf.get(id);
    if (id && observation) markObserved(id, observation);
  }
  const observer = new IntersectionObserver(changes => {
    for (const change of changes) {
      const img = change.target as HTMLImageElement;
      if (!change.isIntersecting) { active.delete(img); continue; }
      active.add(img);
      record(img);
    }
  });
  function visit(node: Node, add: boolean) {
    if (!(node instanceof Element)) return;
    const images = node instanceof HTMLImageElement ? [node] : node.querySelectorAll('img');
    for (const img of images) {
      if (add) observer.observe(img);
      else { observer.unobserve(img); active.delete(img); }
    }
  }
  const changes = new MutationObserver(list => {
    for (const change of list) {
      change.removedNodes.forEach(n => visit(n, false));
      change.addedNodes.forEach(n => visit(n, true));
    }
  });
  const loaded = (e: Event) => { if (e.target instanceof HTMLImageElement) record(e.target); };
  root.addEventListener('load', loaded, true);
  changes.observe(root, { childList: true, subtree: true });
  visit(root, true);
  return () => {
    changes.disconnect();
    observer.disconnect();
    root.removeEventListener('load', loaded, true);
    active.clear();
  };
}

function bump(c: Count, correct: boolean) {
  c.answered++;
  if (correct) c.correct++;
}

function answer(id: string, correct: boolean, order: string, chosen: string) {
  identifier(id);
  identifier(order);
  choice(chosen);
  check(typeof correct === 'boolean');
  const p = state.progress;
  p.quizAnswers[id] = { correct, chosen, ts: Date.now() };
  bump(p, correct);
  bump(p.byOrder[order] ??= zero(), correct);
  p.streak = correct ? p.streak + 1 : 0;
  p.bestStreak = Math.max(p.bestStreak, p.streak);
}

export function recordAnswer(quizId: string, correct: boolean, order: string, chosen: string) {
  answer(quizId, correct, order, chosen);
  remember(imagesOf.get(quizId) ?? [], []);
  save(PROGRESS, LEARNING);
}

function validateRef(item: PracticeRef) {
  identifier(item.id);
  identifier(item.mode);
  identifier(item.order);
  if (item.trait !== '') identifier(item.trait);
  if (item.group !== undefined) identifier(item.group);
  check(item.split === 'train' || item.split === 'test');
  ids(item.mediaIds, 64);
  ids(item.observationIds, 64);
}

export function recordPractice(item: PracticeRef, correct: boolean, chosen: string) {
  validateRef(item);
  const { id, mode, order, trait, group } = item;
  answer(id, correct, order, chosen);
  const l = state.learning;
  const card = l.cards[id] ??= { ...zero(), run: 0, mode, order, trait, group };
  bump(card, correct);
  card.run = correct ? card.run + 1 : 0;
  if (pendingTransfer === id && item.split === 'test' && card.answered === 1) bump(l.transfer, correct);
  pendingTransfer = undefined;
  remember(item.mediaIds, item.observationIds);
  save(PROGRESS, LEARNING);
}

function dueAt(id: string, card: Card) {
  const days = card.run ? REVIEW_DAYS[Math.min(card.run, REVIEW_DAYS.length) - 1] : 0;
  return state.progress.quizAnswers[id].ts + days * DAY;
}

export function learningSummary(now = Date.now()) {
  const byTrait: Counts = {}, byGroup: Counts = {}, byMode: Counts = {};
  const l = state.learning;
  let wrong = 0, due = 0, upcoming: number | undefined;
  function add(map: Counts, key: string, card: Card) {
    const c = map[key] ??= zero();
    c.answered += card.answered;
    c.correct += card.correct;
  }
  for (const [id, card] of Object.entries(l.cards)) {
    if (card.trait) add(byTrait, card.trait, card);
    if (card.group) add(byGroup, card.group, card);
    add(byMode, card.mode, card);
    const at = dueAt(id, card);
    if (!card.run) wrong++;
    else if (at <= now) due++;
    else if (!upcoming || at < upcoming) upcoming = at;
  }
  return {
    byTrait, byGroup, byMode, wrong, due, upcoming, transfer: { ...l.transfer }, status,
    seen: l.mediaIds.length, observations: l.observationIds.length, favorites: state.favorites.length,
  };
}

export function evidenceReview(){
  const topics=new Map<string,{attempts:number;misses:number;unresolved:number;overlooked:number}>();
  for(const [id,card] of Object.entries(state.learning.cards)){
    if(card.mode!=='evidence')continue;
    const row=topics.get(card.trait)??{attempts:0,misses:0,unresolved:0,overlooked:0};
    row.attempts+=card.answered;
    row.misses+=card.answered-card.correct;
    if(!state.progress.quizAnswers[id].correct){
      row.unresolved++;
      if(id.endsWith('.visible'))row.overlooked++;
    }
    topics.set(card.trait,row);
  }
  return [...topics].sort(([,a],[,b])=>b.unresolved-a.unresolved||b.misses-a.misses);
}

// Count distinct tasks per concept so repetitions cannot establish transfer.
export function conceptEvidence(){
  const topics=new Map<string,{tasks:number;solved:number;errors:Set<string>}>();
  for(const [id,card] of Object.entries(state.learning.cards)){
    if(!card.trait)continue;
    const topic=topics.get(card.trait)??{tasks:0,solved:0,errors:new Set<string>()};
    topic.tasks++;
    if(state.progress.quizAnswers[id].correct)topic.solved++;
    else topic.errors.add(card.mode);
    topics.set(card.trait,topic);
  }
  return topics;
}

const miss = (c?: Count) => c?.answered ? (c.answered - c.correct) / c.answered : 0;

export function pickPractice<T extends PracticeRef>(items: T[], kind: PracticeKind, avoidId?: string): T | undefined {
  const { progress: p, learning: l } = state;
  const now = Date.now();
  const summary = learningSummary(now);
  const seenPhotos = new Set(l.mediaIds), seenRecords = new Set(l.observationIds);
  const unseen = (v: T) => !v.mediaIds.some(id =>
    seenPhotos.has(id) || seenRecords.has(observationOf.get(id) ?? '')) &&
    !v.observationIds.some(id => seenRecords.has(id));
  pendingTransfer = undefined;
  const eligible = items.filter(v => {
    if (kind === 'transfer') {
      return v.split === 'test' && v.mediaIds.length > 0 && v.observationIds.length > 0 &&
        v.mediaIds.every(Boolean) && v.observationIds.every(Boolean) && unseen(v) && !alreadyAnswered(v.id);
    }
    if (kind === 'review') {
      const card = l.cards[v.id];
      return card && (!card.run || dueAt(v.id, card) <= now);
    }
    return v.split === 'train';
  });
  if (!eligible.length) return;
  const previous = items.find(v => v.id === avoidId);
  const different = eligible.filter(v => v.id !== avoidId);
  const otherImages = previous ? different.filter(v =>
    !v.mediaIds.some(id => previous.mediaIds.includes(id)) &&
    !v.observationIds.some(id => previous.observationIds.includes(id))) : different;
  const pool = otherImages.length ? otherImages : different.length ? different : eligible;
  if (kind === 'review') {
    // Wrong answers first, then the oldest due date. Never review a test
    // photograph that has not already been answered.
    return pool.slice().sort((a, b) => {
      const ca = l.cards[a.id], cb = l.cards[b.id];
      return Number(!!ca.run) - Number(!!cb.run) || dueAt(a.id, ca) - dueAt(b.id, cb);
    })[0];
  }
  if (kind === 'transfer') {
    const item = pool[Math.floor(Math.random() * pool.length)];
    pendingTransfer = item.id;
    return item;
  }

  // Every training item retains a chance. Errors in a confusable group have
  // more influence than general order errors. See the progress page for weights.
  const topics=conceptEvidence();
  const weights = pool.map(v => {
    const topic=topics.get(v.trait);
    const extension=topic && !l.cards[v.id] && unseen(v) ?
      (topic.errors.size ? 3 : topic.tasks>=2 && ['reasoning','blind','differential'].includes(v.mode) ? 2 : 0) : 0;
    const card = l.cards[v.id];
    const priority = !card ? 0 : !card.run ? 4 : dueAt(v.id, card) <= now ? 2 : 0;
    return 1 + extension + Number(unseen(v)) + priority + 2 * miss(p.byOrder[v.order]) +
      3 * miss(summary.byTrait[v.trait]) + 5 * miss(summary.byGroup[v.group ?? '']);
  });
  let draw = Math.random() * weights.reduce((sum, value) => sum + value, 0);
  return pool.find((_, i) => (draw -= weights[i]) < 0) ?? pool[pool.length - 1];
}

