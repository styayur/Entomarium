import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  MAX_BACKUP_BYTES, REVIEW_DAYS, alreadyAnswered, clearLearning, exportLearning, favoriteIds,
  getProgress, importLearning, initializeLearning, isFavorite, learningSummary, markObserved,
  pickPractice, previewImport, recordAnswer, recordPractice, resetProgress, toggleFavorite,
  sessionJournal, saveJournal, partialJournalBackup, type PracticeRef,
} from '../../src/core/learning';
import * as store from '../../src/core/store';

const day = 86_400_000;
const media = ['20', '20', '30'].map((source_record_id, index) => ({
  media_id: 'med:' + (index + 1), source_record_id,
  files: { thumb_webp: 'thumb-' + index, full_webp: 'full-' + index },
}));
const legacy = {
  answered: 5, correct: 3, streak: 1, bestStreak: 2,
  byOrder: { Lepidoptera: { answered: 5, correct: 3 } },
  quizAnswers: { 'q:old': { correct: true, chosen: 'Lepidoptera', ts: 1234 } },
};
const oldQuizzes = [{ quiz_id: 'q:old', media_ids: ['med:1'] }];
function card(n: number, changes: Partial<PracticeRef> = {}): PracticeRef {
  return {
    id: 'learn:reasoning:' + n + '.elytral-suture', mode: 'reasoning', order: 'Coleoptera',
    trait: 'elytral_suture', group: 'beetle_vs_bug', mediaIds: ['med:' + n],
    observationIds: [n <= 2 ? '20' : String(n * 10)], split: 'train', ...changes,
  };
}
const test = (i: number) => card(i, { split: 'test' });

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(Date.UTC(2026, 4, 1));
  localStorage.clear();
  initializeLearning(media, oldQuizzes);
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe('migration and one live store', () => {
  it('preserves legacy snapshots byte for byte, including old order answers and missing media', () => {
    const original = JSON.stringify(legacy);
    localStorage.setItem('ema.progress', original);
    localStorage.setItem('ema.favorites', '["med:3","med:999"]');
    initializeLearning(media, oldQuizzes);
    expect(localStorage.getItem('ema.progress')).toBe(original);
    expect(store.getProgress()).toEqual(legacy);
    expect(learningSummary().byTrait).toEqual({});
    expect(learningSummary().wrong).toBe(0);
    expect(pickPractice([test(1), test(2), test(3)], 'transfer')).toBeUndefined();
    expect(favoriteIds()).toEqual(['med:3', 'med:999']);
    expect(pickPractice([card(1)], 'review')).toBeUndefined();
  });

  it('keeps both formats writable across a rollback and never regrades a quiz', () => {
    store.recordAnswer('q:old', true, 'Lepidoptera', 'Lepidoptera');
    store.toggleFavorite('med:2');
    expect(JSON.parse(localStorage.getItem('ema.favorites')!)).toEqual(['med:2']);
    expect(JSON.parse(localStorage.getItem('ema.progress')!).answered).toBe(1);
    localStorage.setItem('ema.progress', JSON.stringify(legacy));
    initializeLearning(media, oldQuizzes);
    expect(getProgress().answered).toBe(5);
    expect(store.isFavorite('med:2')).toBe(true);
    recordPractice(card(3), false, 'Hemiptera');
    expect(store.getProgress().answered).toBe(6);
    expect(store.getProgress().quizAnswers['q:old']).toEqual(legacy.quizAnswers['q:old']);
    expect(alreadyAnswered(card(3).id)).toBe(true);
  });

  it('restores reviews, seen photos, counters and favorites immediately, then after startup', () => {
    recordPractice(card(1), false, 'unknown');
    recordPractice(card(3), true, 'left');
    toggleFavorite('med:3');
    const snapshot = exportLearning();
    expect(previewImport(snapshot)).toEqual({ answered: 2, favorites: 1 });
    localStorage.setItem('ema.theme', 'dark');
    clearLearning();
    expect(store.getProgress().answered).toBe(0);
    expect(store.isFavorite('med:3')).toBe(false);
    expect(localStorage.getItem('ema.theme')).toBe('dark');
    importLearning(snapshot);
    expect(store.getProgress().answered).toBe(2);
    expect(store.isFavorite('med:3')).toBe(true);
    expect(pickPractice([card(1), card(3)], 'review')).toEqual(card(1));
    initializeLearning(media, oldQuizzes);
    expect(exportLearning()).toEqual(snapshot);
    resetProgress();
    expect(getProgress().answered).toBe(0);
    expect(learningSummary().wrong).toBe(0);
    expect(isFavorite('med:3')).toBe(true);
  });

  it('imports a pre-schedule backup and reconstructs historical photo IDs without a current quiz', () => {
    const progress = { ...legacy, quizAnswers: { 'q:c1': legacy.quizAnswers['q:old'] } };
    importLearning(JSON.stringify({ progress, favorites: ['med:3'] }));
    expect(getProgress()).toEqual(progress);
    expect(pickPractice([test(2), test(3)], 'transfer')).toBeUndefined();
  });
});

describe('selection and measurement', () => {
  it('round-trips all shipped item formats without exceeding the backup limit', () => {
    const items: (PracticeRef & { answer: string })[] =
      JSON.parse(readFileSync('public/data/practice.json', 'utf8')).items;
    expect(new Set(items.map(i => i.mode)).size).toBeGreaterThanOrEqual(5);
    for (const item of items) recordPractice(item, true, item.answer);
    const snapshot = exportLearning();
    expect(new TextEncoder().encode(snapshot).length).toBeLessThan(MAX_BACKUP_BYTES);
    clearLearning();
    importLearning(snapshot);
    expect(getProgress().answered).toBe(items.length);
    expect(pickPractice(items, 'transfer')).toBeUndefined();
    expect(pickPractice(items, 'review')).toBeUndefined();
    vi.advanceTimersByTime(day);
    expect(learningSummary().due).toBe(items.length);
  });

  it('filters unseen test photos and all other views of an observed record', () => {
    const unknown = { ...test(4), observationIds: [] };
    const duplicate = { ...test(5), mediaIds: ['med:1'], observationIds: ['99'] };
    const pair = { ...test(6), mediaIds: ['med:6', 'med:2'], observationIds: ['60', '20'] };
    markObserved('med:1', '20');
    markObserved('med:1', '20');
    const items = [test(1), test(2), pair, card(8), duplicate, unknown, test(3)];
    expect(pickPractice(items, 'transfer')).toEqual(test(3));
    markObserved('med:3', '30');
    recordPractice(test(3), false, 'right');
    expect(pickPractice(items, 'transfer')).toBeUndefined();
    expect(pickPractice(items, 'train')).toEqual(card(8));
    expect(pickPractice(items, 'review')).toEqual(test(3));
    recordPractice(test(3), true, 'left');
    expect(learningSummary()).toMatchObject({ seen: 2, observations: 2, transfer: { answered: 1, correct: 0 } });
  });

  it('records exposure from old questions and does not count an old answer as a transfer result', () => {
    recordAnswer('q:old', false, 'Lepidoptera', 'Coleoptera');
    expect(pickPractice([test(2)], 'transfer')).toBeUndefined();
    expect(learningSummary().transfer.answered).toBe(0);
  });

  it('checks the catalogue record even if the supplied observation list is incomplete', () => {
    markObserved('med:1', '20');
    const pair = { ...test(3), mediaIds: ['med:2', 'med:3'], observationIds: ['30'] };
    expect(pickPractice([pair], 'transfer')).toBeUndefined();
  });

  it('avoids another angle of the preceding observation and preserves extra item data', () => {
    const pool = [card(1), card(2), card(3)].map(v => ({ ...v, detail: 'visible' }));
    expect(pickPractice(pool, 'train', card(1).id)).toBe(pool[2]);
    expect(pickPractice([], 'train')).toBeUndefined();
    expect(pickPractice([test(2)], 'train')).toBeUndefined();
    expect(pickPractice([card(1)], 'train', card(1).id)).toEqual(card(1));
  });

  it('weights a group with misses more heavily even on a fresh item', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.62);
    const first = card(3);
    const other = card(4, { group: 'different' });
    expect(pickPractice([first, other], 'train')).toBe(other);
    recordPractice(card(1, { trait: 'different', order: 'Diptera' }), false, 'left');
    expect(pickPractice([first, other], 'train')).toBe(first);
    expect(learningSummary().byGroup.beetle_vs_bug).toEqual({ answered: 1, correct: 0 });
  });

  it('schedules repeated retrieval at the exact boundary and resets after a miss', () => {
    const v = card(1);
    recordPractice(v, false, 'unknown');
    expect(pickPractice([v], 'review')).toBe(v);
    for (const days of [...REVIEW_DAYS, 30]) {
      recordPractice(v, true, 'elytral_suture');
      vi.advanceTimersByTime(days * day - 1);
      expect(pickPractice([v], 'review')).toBeUndefined();
      vi.advanceTimersByTime(1);
      expect(pickPractice([v], 'review')).toBe(v);
    }
    recordPractice(v, false, 'left');
    recordPractice(v, true, 'right');
    expect(learningSummary().upcoming).toBe(Date.now() + day);
    expect(learningSummary().byTrait.elytral_suture).toEqual({ answered: 9, correct: 7 });
    expect(learningSummary().byMode.reasoning).toEqual({ answered: 9, correct: 7 });
    expect(getProgress().byOrder.Coleoptera).toEqual({ answered: 9, correct: 7 });
    expect(getProgress().bestStreak).toBe(6);
  });

  it('prioritizes missed questions over due items and keeps untagged attempts out of trait totals', () => {
    const one = card(1), two = card(2, { trait: '', group: undefined });
    recordPractice(one, true, 'left');
    vi.advanceTimersByTime(day);
    recordPractice(two, false, 'right');
    expect(pickPractice([one, two], 'review')).toBe(two);
    expect(learningSummary()).toMatchObject({ wrong: 1, due: 1 });
    expect(Object.keys(learningSummary().byTrait)).toEqual(['elytral_suture']);
  });
});

describe('untrusted files and storage failures', () => {
  it('rejects corrupt, oversized, dangerous, or inconsistent imports without changing memory or storage', () => {
    recordPractice(card(1), false, 'unknown');
    toggleFavorite('med:3');
    const original = exportLearning();
    const progress = JSON.parse(original).progress;
    const bad = [
      'not JSON', 'null', '[]', '{"schema_version":4}', ' '.repeat(MAX_BACKUP_BYTES + 1),
      original.replace('"schema_version":1', '"schema_version":2'),
      original.replace('"run":0', '"run":1'), original.replace('"answered":1', '"answered":-1'),
      original.replace('"order":"Coleoptera"', '"order":"Diptera"'),
      original.replace('"answered":1', '"answered":1.25'), original.replace('"chosen":"unknown"', '"chosen":"<script>"'),
      original.replace('"byOrder":{', '"byOrder":{"__proto__":{"polluted":true},'),
      original.replace('"Coleoptera"', '"constructor"'), original.replace('"elytral_suture"', '"toString"'),
      original.replace('"ts":', '"extra":true,"ts":'), original.replace('"med:3"', '"prototype"'),
      JSON.stringify({ progress, favorites: ['med:3', 'med:3'] }), JSON.stringify({ progress, favorites: [45] }),
      JSON.stringify({ progress, favorites: ['not-a-media-id'] }),
    ];
    for (const text of bad) {
      expect(() => importLearning(text)).toThrow();
      expect(exportLearning()).toBe(original);
    }
    expect(Object.hasOwn({}, 'polluted')).toBe(false);
    initializeLearning(media, oldQuizzes);
    expect(exportLearning()).toBe(original);
  });

  it('retries a protected journal read before exporting the full v0.9 session backup',()=>{
    localStorage.setItem('ema.sessions',JSON.stringify({saved:[],history:[]}));
    const store=localStorage;
    vi.stubGlobal('localStorage',{
      getItem:vi.fn((key:string)=>store.getItem(key)).mockImplementationOnce(()=>{throw Error('Temporary read failure');}),
      setItem:store.setItem.bind(store),
    });
    expect(JSON.parse(exportLearning()).sessions).toBeUndefined();
    expect(partialJournalBackup()).toBe(true);
    expect(JSON.parse(exportLearning()).sessions).toEqual({saved:[],history:[]});
    expect(partialJournalBackup()).toBe(false);
    expect(saveJournal(sessionJournal())).toBe(true);
  });

  it('restores session presets and history, preserves them on legacy import and rejects malformed data',()=>{
    const settings={taxa:['inat:48484'],count:4,review:'all',level:'basic',topic:'cycle',
      rank:'species',unseen:false,format:'sequence',stage:'',form:'complete',hypothesis:'Palaeoptera',branch:''};
    const sessions={saved:[{name:'Life cycles',settings}],history:[{date:12345,total:3,score:2,settings}]};
    localStorage.setItem('ema.sessions',JSON.stringify(sessions));
    const text=exportLearning();
    clearLearning();
    expect(JSON.parse(localStorage.getItem('ema.sessions')!).saved).toHaveLength(0);
    importLearning(text);
    importLearning(JSON.stringify({progress:legacy,favorites:[]}));
    expect(JSON.parse(exportLearning()).sessions).toEqual(sessions);
    const before=exportLearning();
    expect(()=>importLearning(text.replace('"score":2','"score":4'))).toThrow();
    expect(exportLearning()).toBe(before);
  });

  it('preserves unrecognized storage and still reads independently valid favorites', () => {
    localStorage.setItem('ema.progress', 'invalid');
    localStorage.setItem('ema.favorites', '["med:3"]');
    initializeLearning(media, oldQuizzes);
    recordAnswer('q:old', false, 'Lepidoptera', 'Coleoptera');
    expect(isFavorite('med:3')).toBe(true);
    expect(localStorage.getItem('ema.progress')).toBe('invalid');
    expect(learningSummary().status).toBe('protected');
    clearLearning();
    expect(learningSummary().status).toBe('saved');
  });

  it('does not overwrite unread data after a transient privacy or access error', () => {
    localStorage.setItem('ema.progress', JSON.stringify(legacy));
    localStorage.setItem('ema.favorites', '["med:3"]');
    const real = localStorage;
    const write = vi.fn(real.setItem.bind(real));
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => {
        if (key === 'ema.progress') throw new DOMException('Access denied', 'SecurityError');
        return real.getItem(key);
      },
      setItem: write,
    });
    initializeLearning(media, oldQuizzes);
    expect(learningSummary().status).toBe('protected');
    expect(isFavorite('med:3')).toBe(true);
    recordPractice(card(2), true, 'left');
    expect(JSON.parse(exportLearning()).progress.answered).toBe(1);
    expect(write).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
    initializeLearning(media, oldQuizzes);
    expect(getProgress()).toEqual(legacy);
  });

  it('remains usable in memory on a save failure and flushes the complete state after recovery', () => {
    const real = localStorage;
    vi.stubGlobal('localStorage', {
      getItem: real.getItem.bind(real),
      setItem: () => { throw new DOMException('Disk full', 'QuotaExceededError'); },
    });
    recordPractice(card(1), false, 'unknown');
    toggleFavorite('med:1');
    expect(learningSummary().status).toBe('memory');
    expect(previewImport(exportLearning())).toEqual({ answered: 1, favorites: 1 });
    vi.unstubAllGlobals();
    markObserved('med:3', '30');
    expect(learningSummary().status).toBe('saved');
    initializeLearning(media, oldQuizzes);
    expect(learningSummary()).toMatchObject({ wrong: 1, favorites: 1, seen: 2 });
    expect(store.getProgress().answered).toBe(1);
  });

  it('cancels clear-all when the last storage write fails and restores both earlier snapshots', () => {
    recordPractice(card(1), false, 'unknown');
    toggleFavorite('med:3');
    const original = exportLearning();
    const real = localStorage;
    vi.stubGlobal('localStorage', {
      getItem: real.getItem.bind(real),
      setItem(key: string, value: string) {
        if (key === 'ema.learning') throw new Error('Write unavailable');
        real.setItem(key, value);
      },
    });
    expect(() => clearLearning()).toThrow();
    expect(exportLearning()).toBe(original);
    vi.unstubAllGlobals();
    initializeLearning(media, oldQuizzes);
    expect(exportLearning()).toBe(original);
  });

  it('rolls back a partial restore on quota failure', () => {
    recordPractice(card(3), true, 'left');
    const prior = exportLearning();
    const old = localStorage.getItem('ema.progress');
    const real = localStorage;
    vi.stubGlobal('localStorage', {
      getItem: real.getItem.bind(real),
      removeItem: real.removeItem.bind(real),
      setItem(key: string, value: string) {
        if (key === 'ema.favorites') throw new Error('Quota exceeded');
        real.setItem(key, value);
      },
    });
    expect(() => importLearning(JSON.stringify({ progress: legacy, favorites: ['med:2'] }))).toThrow();
    expect(localStorage.getItem('ema.progress')).toBe(old);
    expect(exportLearning()).toBe(prior);
  });
});

