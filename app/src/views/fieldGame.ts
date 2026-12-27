import { createImageViewer } from '../components/imageView';
import { t } from '../core/i18n';
import { getDataset, getMedia } from '../core/store';
import type { LocalizedText, Media } from '../core/types';
import { credit } from './morphology';
import '../styles/fieldGame.css';

interface Species { taxon_id: string; scientific_name: string }
interface Account extends Species {
  id: string;
  summary: LocalizedText;
  region: LocalizedText;
  limit: LocalizedText;
  sources: string[];
  stages?: string[];
  trait_ids?: string[];
  hotspot_ids?: string[];
  from?: Species;
  to?: Species;
}
interface Exercise {
  id: string;
  mode: string;
  record_ids: string[];
  prompt: LocalizedText;
  options: { id: string; label: LocalizedText }[];
  answer_id: string;
  explanation: LocalizedText;
  sources: string[];
  media_id?: string;
  hotspot_ids?: string[];
  trait_ids?: string[];
}
export interface Supplement {
  sources: Record<string, { title: string; url: string; section: string }>;
  records: Account[];
  exercises: Exercise[];
}

const tr = (zh: string, en: string) => t({ 'zh-CN': zh, en });
function el<K extends keyof HTMLElementTagNameMap>(tag: K, text = '', cls = '') {
  const node = document.createElement(tag);
  node.className = cls;
  node.textContent = text;
  return node;
}
function link(text: string, url: string, cls = '') {
  const a = el('a', text, cls);
  a.href = url;
  if (url.startsWith('https://')) {
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
  }
  return a;
}
function button(label: string, onClick: () => void, cls = 'btn') {
  const b = el('button', label, cls);
  b.type = 'button';
  b.onclick = onClick;
  return b;
}
function shuffled<T>(items: T[]) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

// Keep the same options and answer when toggling languages, including a
// partially assembled life cycle. Each round belongs to this open tab.
interface Round {
  queue: Exercise[];
  index: number;
  chosen?: string;
  missed: Exercise[];
  stages: Map<string, { order: string[]; picks: string[] }>;
}
const rounds = new Map<string, Round>();
function begin(mode: string, pool: Exercise[], start?: string) {
  const queue = shuffled(pool).map(q => ({ ...q, options: shuffled(q.options) }));
  const pos = queue.findIndex(q => q.id === start);
  if (pos > 0) queue.unshift(...queue.splice(pos, 1));
  const round: Round = { queue, index: 0, missed: [], stages: new Map() };
  rounds.set(mode, round);
  return round;
}

function stageExercise(record: Account, round: Round) {
  const labels: Record<string, string> = {
    egg: tr('卵', 'Egg'), larva: tr('幼虫', 'Larva'), pupa: tr('蛹', 'Pupa'),
    nymph: tr('若虫', 'Nymph'), adult: tr('成虫', 'Adult'),
  };
  const stages = record.stages!;
  const box = el('section', '', 'field-cycle');
  const title = el('h4', tr('按发育顺序选择', 'Select in developmental order') + ' · ');
  title.append(el('i', record.scientific_name, 'sci'));
  const controls = el('div', '', 'field-stage-options');
  const result = el('p', '', 'field-sequence');
  result.setAttribute('role', 'status');
  const undo = button(tr('撤销上一步', 'Undo last'), () => { picks.pop(); refresh(); }, 'btn field-undo');
  if (!round.stages.has(record.id)) {
    const order = shuffled(stages);
    if (order.every((id, i) => id === stages[i])) order.reverse();
    round.stages.set(record.id, { order, picks: [] });
  }
  const { order, picks } = round.stages.get(record.id)!;
  for (const stage of order) {
    const b = button(labels[stage], () => {
      if (picks.includes(stage)) return;
      picks.push(stage);
      refresh();
    });
    b.dataset.stage = stage;
    controls.append(b);
  }
  function refresh() {
    for (const b of controls.querySelectorAll('button')) b.disabled = picks.includes(b.dataset.stage!);
    undo.disabled = !picks.length;
    const sequence = picks.map(s => labels[s]).join(' → ');
    const full = picks.length === stages.length;
    const match = full && stages.every((s, i) => s === picks[i]);
    result.dataset.status = full ? (match ? 'correct' : 'retry') : 'pending';
    result.textContent = (sequence || tr('从卵开始', 'Start with the egg')) + ' · ' +
      (full ? (match ? tr('顺序正确', 'Correct order') : tr('请撤销后重排', 'Undo and try again')) :
        picks.length + ' / ' + stages.length);
    if (box.isConnected) (controls.querySelector<HTMLButtonElement>('button:enabled') ?? undo).focus();
  }
  refresh();
  box.append(title, controls, result, undo);
  return box;
}

function references(bank: Supplement, q: Exercise, records: Account[]) {
  const refs = el('details', '', 'field-references');
  refs.append(el('summary', tr('文献与核对位置', 'Sources and sections')));
  const ids = new Set([...q.sources, ...records.flatMap(r => r.sources)]);
  for (const id of ids) {
    const source = bank.sources[id];
    const p = el('p');
    p.append(link(source.title, source.url), el('span', ' · ' + source.section, 'muted'));
    refs.append(p);
  }
  return refs;
}

function photoPanel(q: Exercise, photo: Media) {
  const atlas = getDataset().atlas;
  const marks = (q.hotspot_ids ?? []).map(id => {
    const spot = atlas.hotspots.find(h => h.id === id && h.media_id === photo.media_id)!;
    return { ...spot, label: t(atlas.traits.find(t => t.id === spot.trait_id)?.name) };
  });
  const box = el('figure', '', 'field-photo');
  const image = createImageViewer(photo, { showFull: true, marks });
  const caption = el('figcaption');
  caption.append(el('i', photo.species, 'sci'), ' · ',
    link(tr('观察标本', 'Inspect photo'), '#/morphology?media=' + encodeURIComponent(photo.media_id) +
      (marks.length ? '&trait=' + encodeURIComponent(marks[0].trait_id) : '')));
  box.append(image, caption);
  if (!marks.length) box.append(el('p', tr(
    '同种馆藏照片。题中的虫态、环境和行为请以文献为准。',
    'Collection example of this species. Check the cited account for the stage, habitat and behaviour.'), 'muted'));
  box.append(credit(photo));
  return box;
}

export function renderFieldGame(root: HTMLElement, bank: Supplement, initialMode: string) {
  const modes = new Map([
    ['habitat', tr('生境推断', 'Habitat')],
    ['morphology_function', tr('形态与功能', 'Form and function')],
    ['life_cycle', tr('生命周期', 'Life cycle')],
    ['relationship', tr('种间关系', 'Species interactions')],
  ]);
  const mode = modes.has(initialMode) ? initialMode : 'habitat';
  const ds = getDataset();
  const taxa = new Map(ds.taxonomy.nodes.filter(n => n.status === 'aligned').map(n => [n.id, n.name]));
  const verified = (s: Species) => taxa.get(s.taxon_id) === s.scientific_name;
  const cited = (id: string) => bank.sources[id]?.url.startsWith('https://');
  const index = new Map(bank.records.filter(r => verified(r) && (!r.from || verified(r.from)) &&
    (!r.to || verified(r.to)) && r.sources.length && r.sources.every(cited)).map(r => [r.id, r]));
  const pool = bank.exercises.filter(q => {
    if (q.mode !== mode || !q.sources.length || !q.sources.every(cited) ||
        !q.record_ids.length || !q.record_ids.every(id => index.has(id))) return false;
    if (!q.media_id) return !q.hotspot_ids?.length;
    // A photograph used as evidence is mandatory. Never substitute another view.
    const media = getMedia(q.media_id);
    return !!media && !!q.hotspot_ids?.length &&
      q.record_ids.some(id => index.get(id)!.taxon_id === media.taxon_id) &&
      q.hotspot_ids.every(id => ds.atlas.hotspots.some(h => h.id === id &&
        h.media_id === media.media_id && h.verification === 'visual-checked' && q.trait_ids?.includes(h.trait_id)));
  });

  const page = el('section', '', 'field-game');
  const head = el('div', '', 'learn-head');
  head.append(el('h2', tr('生态练习', 'Field exercises'), 'section-title'),
    link(tr('回到生态馆', 'Explore ecology') + ' →', '#/ecology'));
  const nav = el('nav', '', 'learn-tabs');
  nav.setAttribute('aria-label', tr('生态练习模式', 'Field exercise mode'));
  for (const [key, label] of modes) {
    const a = link(label, '#/ecology?game=' + key, 'chip');
    if (mode === key) a.setAttribute('aria-current', 'page');
    nav.append(a);
  }
  const score = el('p', '', 'field-score muted');
  score.setAttribute('role', 'status');
  const stage = el('div', '', 'field-stage');
  page.append(head, nav, score, stage);
  root.append(page);
  const item = new URLSearchParams(location.hash.split('?')[1]).get('item') ?? '';
  if (!pool.length || (item && !pool.some(q => q.id === item))) {
    stage.append(el('p', tr('当前题目或所需的标注照片不可用。联网后请刷新，或选择其他练习。',
      'The exercise or its marked image is unavailable. Reconnect and reload, or choose another exercise.')),
      link(tr('重新选择', 'Choose another'), '#/ecology?game=' + mode));
    return;
  }

  const prior = rounds.get(mode);
  let round = prior && prior.queue.every(c => pool.some(q => q.id === c.id)) &&
    (!item || prior.queue[prior.index]?.id === item) ? prior : begin(mode, pool, item);
  function advance() {
    const id = round.queue[round.index]?.id;
    history.replaceState(history.state, '', '#/ecology?game=' + mode + (id ? '&item=' + encodeURIComponent(id) : ''));
    draw();
    stage.querySelector('h3')?.focus();
  }
  function tally() {
    const n = round.index + Number(!!round.chosen);
    const right = n - round.missed.length;
    const rate = n ? Math.round(100 * right / n) + '%' : '—';
    score.textContent = tr('本轮答对', 'Correct this round') + ' ' + right + ' / ' + n +
      ' · ' + tr('正确率', 'Accuracy') + ' ' + rate + ' · ' +
      tr('本轮仅在当前页面计分', 'Round scores stay on this page');
  }
  function draw() {
    tally();
    const q = round.queue[round.index];
    stage.replaceChildren();
    const title = el('h3', '', 'field-heading');
    title.tabIndex = -1;
    stage.append(title);
    const count = round.queue.length;
    if (!q) {
      title.textContent = tr('本轮答对', 'Correct this round') + ' · ' + (count - round.missed.length) + ' / ' + count;
      const again = (questions: Exercise[]) => { round = begin(mode, questions); advance(); };
      if (round.missed.length) stage.append(button(tr('重试错题', 'Retry missed items'),
        () => again(round.missed), 'btn btn--primary field-retry'));
      stage.append(button(tr('再练一轮', 'New round'), () => again(pool), 'btn field-restart'));
      return;
    }
    title.textContent = modes.get(mode) + ' · ' + (round.index + 1) + ' / ' + count;
    const records = q.record_ids.map(id => index.get(id)!);
    const panel = el('div', '', 'field-panel');
    panel.dataset.exercise = q.id;
    // Only show a contextual image if the question already names the species.
    const illustrative = records.find(r => q.prompt.en.includes(r.scientific_name) &&
      q.prompt['zh-CN'].includes(r.scientific_name));
    const photo = q.media_id ? getMedia(q.media_id) : ds.media.find(m => m.taxon_id === illustrative?.taxon_id);
    if (photo) panel.append(photoPanel(q, photo));
    else panel.classList.add('field-text');
    const controls = el('div');
    const choices = el('div', '', 'learn-options field-options');
    controls.append(el('p', t(q.prompt), 'learn-prompt'), choices);
    panel.append(controls);
    const feedback = el('section', '', 'field-feedback');
    feedback.tabIndex = -1;
    stage.append(panel, feedback);
    for (const option of q.options) {
      const b = button(t(option.label), () => {
        if (round.chosen) return;
        round.chosen = option.id;
        if (option.id !== q.answer_id) round.missed.push(q);
        reveal();
        feedback.focus();
      });
      b.dataset.option = option.id;
      choices.append(b);
    }
    function reveal() {
      tally();
      const correct = round.chosen === q.answer_id;
      for (const b of choices.querySelectorAll('button')) {
        b.disabled = true;
        if (b.dataset.option === q.answer_id) b.classList.add('learn-correct');
        else if (b.dataset.option === round.chosen) b.classList.add('learn-missed');
      }
      const result = el('h3', (correct ? tr('答对了', 'Correct') : tr('正确答案', 'Correct answer')) + ' · ' +
        t(q.options.find(o => o.id === q.answer_id)!.label));
      result.dataset.correct = String(correct);
      feedback.append(result, el('p', t(q.explanation)));
      for (const record of records) {
        const row = el('section', '', 'field-evidence');
        const line = el('h4');
        const taxonLink = (s: Species) => link(s.scientific_name, '#/ecology?taxon=' + encodeURIComponent(s.taxon_id), 'sci');
        line.append(taxonLink(record));
        if (record.to) line.append(' · ', taxonLink(record.to));
        row.append(line, el('p', t(record.region), 'micro'), el('p', t(record.summary)),
          el('p', t(record.limit), 'caveat'));
        if (q.mode === 'life_cycle' && record.stages?.length) row.append(stageExercise(record, round));
        feedback.append(row);
      }
      feedback.append(references(bank, q, records));
      const next = round.index + 1 === count ? tr('本轮结果', 'Round results') : tr('下一题', 'Next exercise');
      feedback.append(button(next + ' →', () => {
        round.index++;
        round.chosen = undefined;
        round.stages.clear();
        advance();
      }, 'btn btn--primary field-next'));
    }
    if (round.chosen) reveal();
  }
  draw();
}

