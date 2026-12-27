import { t } from '../core/i18n';
import { adultKeyApplicable } from '../core/key';
import { getDataset, getMedia } from '../core/store';
import { verifiedData } from '../core/verified';
import type { LocalizedText } from '../core/types';
import type { Supplement } from './fieldGame';
import '../styles/network.css';

const text = (zh: string, en: string) => t({ 'zh-CN': zh, en });
const kinds = {
  Taxon: ['分类单元', 'Taxon'], Specimen: ['观察对象', 'Specimen'],
  Media: ['照片', 'Photograph'], Observation: ['观察记录', 'Observation'],
  Morphology: ['形态结构', 'Morphology'], DiagnosticRule: ['检索依据', 'Key step'],
  Habitat: ['生境', 'Habitat'], Ecology: ['生态资料', 'Ecology'],
  ConfusionGroup: ['易混类群', 'Comparison'], LearningItem: ['练习', 'Exercise'],
  Evidence: ['证据', 'Evidence'], License: ['许可', 'Licence'],
} as const;
export type Kind = keyof typeof kinds;
export interface Node {
  id: string; kind: Kind; label: string; zh?: string; source: string;
  confidence: string; digest: string; url?: string;
}
export interface Edge { source: string; relation: string; target: string }
export interface Graph { schema_version: number; version: string; nodes: Node[]; edges: Edge[] }

const relations: Record<string, [string, string, string, string]> = {
  parent: ['上级', 'Parent', '下级', 'Child'],
  classified_as: ['归入', 'Filed under', '馆藏对象', 'Specimen'],
  observed_in: ['观察来源', 'Recorded in', '记录对象', 'Observed subject'],
  depicts: ['照片对象', 'Depicts', '相关照片', 'View'],
  licensed_under: ['适用许可', 'Licence', '授权条目', 'Licensed material'],
  annotated_by: ['可见局部', 'Visible detail', '局部所在照片', 'Photograph'],
  shows: ['标注结构', 'Shows', '对应标注', 'Marked example'],
  cites: ['依据', 'Cites', '引用此证据', 'Cited by'],
  candidate: ['候选类群', 'Candidate', '对应检索', 'Key step'],
  scope: ['适用类群', 'Scope', '适用检索', 'Key within this group'],
  uses_trait: ['相关结构', 'Uses trait', '涉及该结构', 'Uses this trait'],
  example: ['示例照片', 'Example', '照片用途', 'Used as example by'],
  about: ['涉及类群', 'Subject', '相关条目', 'Related entry'],
  counterpart: ['关系另一方', 'Other taxon', '参与关系', 'Interaction'],
  habitat: ['记录生境', 'Reported habitat', '生境依据', 'Habitat account'],
  uses_media: ['配图', 'Exercise image', '相关练习', 'Exercise'],
  compares: ['对照类群', 'Compares', '辨析练习', 'Comparison exercise'],
  uses_rule: ['检索步骤', 'Uses key', '检索练习', 'Key exercise'],
  uses_account: ['相关资料', 'Uses account', '生态练习', 'Field exercise'],
  illustration: ['物种示例', 'Illustration', '物种资料', 'Species account'],
  describes: ['描述的关系', 'Describes', '关系说明', 'Additional account'],
};
const confidence: Record<string, [string, string]> = {
  source: ['沿用来源分类', 'Source classification'], aligned: ['名称与谱系吻合', 'Name and lineage matched'],
  conflicting: ['分类存在争议', 'Contested classification'], review: ['名称待复核', 'Name under review'],
  research_grade: ['来源为研究级观察', 'Research-grade source'], order_only: ['仅确认到目', 'Order only'],
  species_unconfirmed: ['种级身份未确认', 'Species unresolved'], photo_checked: ['已核照片来源', 'Photo source checked'],
  recorded: ['已记录观察', 'Recorded occurrence'], source_only: ['仅保留出处', 'Source link only'],
  supporting: ['支持性线索', 'Supporting character'], auxiliary: ['辅助观察', 'Auxiliary character'],
  adult_order: ['仅限典型成虫', 'Typical adults only'], moderate: ['仅比较两个科的代表型', 'Two representative forms only'],
  source_checked: ['已核对资料', 'Source checked'], visual_checked: ['已核对图像', 'Visually checked'],
  authority: ['机构采用名', 'Institutional usage'], regional: ['地区名', 'Regional name'],
  literature: ['文献用名', 'Name in literature'], published: ['文献来源', 'Published source'],
  textbook: ['教材概述', 'Textbook account'], name_and_lineage: ['名称与谱系', 'Name and lineage'],
  cross_checked: ['已交叉核对', 'Cross-checked'], source_report: ['资料记载', 'Reported in source'],
  teaching: ['教学示例', 'Teaching example'], 'curated-teaching': ['教学示例', 'Teaching example'],
  index: ['生境索引', 'Habitat index'], license_terms: ['许可条款', 'Licence terms'],
};
const modes: Record<string, [string, string]> = {
  recognition: ['标本辨识', 'Recognition'], reasoning: ['形态推理', 'Reasoning'],
  differential: ['差异辨识', 'Compare'], blind: ['盲检索', 'Blind key'], discovery: ['特征探索', 'Discovery'],
};

function element<K extends keyof HTMLElementTagNameMap>(tag: K, value = '', cls = '') {
  const n = document.createElement(tag);
  n.className = cls;
  n.textContent = value;
  return n;
}
function anchor(value: string, href: string) {
  const n = element('a', value);
  n.href = href;
  if (href.startsWith('https://')) {
    n.rel = 'noopener noreferrer';
    n.target = '_blank';
  }
  return n;
}
const kindName = (k: Kind) => text(kinds[k][0], kinds[k][1]);
function display(n: Node) {
  if (n.id.startsWith('learn:') && Object.hasOwn(modes, n.label)) return text(...modes[n.label]);
  // Always show a taxon's scientific name. Community names keep their source
  // status in the taxonomy view and never stand in for an accepted name here.
  if (n.kind === 'Taxon') return n.label;
  return n.zh ? text(n.zh, n.label) : n.label;
}
interface Connection { node: Node; relation: string; reverse: boolean }
function meaning(edge: Connection) {
  const words = relations[edge.relation];
  if (!words) return edge.relation;
  return edge.reverse ? text(words[2], words[3]) : text(words[0], words[1]);
}
function indexGraph(graph: Graph) {
  const byId = new Map(graph.nodes.map(n => [n.id, n]));
  const neighbors = new Map<string, Connection[]>();
  function index(id: string, target: string, relation: string, reverse: boolean) {
    const node = byId.get(target);
    if (!node) return;
    const group = neighbors.get(id) || [];
    group.push({ node, relation, reverse });
    neighbors.set(id, group);
  }
  for (const e of graph.edges) {
    index(e.source, e.target, e.relation, false);
    index(e.target, e.source, e.relation, true);
  }
  const search = graph.nodes.map(node => {
    const extra = node.id.startsWith('learn:') && Object.hasOwn(modes, node.label) ? modes[node.label] : [];
    return { node, haystack: [node.id, node.label, node.zh, ...extra].join(' ').toLowerCase() };
  });
  return { byId, neighbors, search };
}
type Index = ReturnType<typeof indexGraph>;
const indices = new WeakMap<Graph, Index>();
const enc = encodeURIComponent;
const photoURL = (id: string) => '#/morphology?media=' + enc(id);
const ecoURL = (taxon: string) => '#/ecology?taxon=' + enc(taxon);
type Practice = { schema_version: number; items: {id: string; mediaIds: string[]; split: string}[] };
type Note = {id: string; region: LocalizedText; limit: LocalizedText};
type Accounts = { schema_version: number; facts: Note[]; relationships: Note[]; supplement: Supplement };

function shortcuts(n: Node, index: Index, mediaId: string, note: HTMLElement, links: HTMLElement) {
  const ds = getDataset();
  const around = index.neighbors.get(n.id) ?? [];
  const outgoing = (relation: string) => around.filter(e => !e.reverse && e.relation === relation).map(e => e.node);
  const action = (label: string, href: string) => links.append(anchor(label + ' →', href));
  function unavailable() {
    if (note.isConnected) note.append(element('p', text('当前资料不可用。联网后刷新。', 'Record unavailable. Reconnect and reload.')));
  }
  if (n.id.startsWith('evidence:clade:')) {
    const branch=n.id.split(':')[2];
    const hypothesis=ds.taxonomy.phylogeny.hypotheses.find(h=>h.id===branch);
    action(text('系统发育树','Phylogeny'),'#/phylogeny?branch='+enc(branch)+(hypothesis?'&hypothesis='+enc(branch):''));
  }
  if (n.id.startsWith('evidence:comparison:')) {
    action(text('比较形态','Comparative form'),'#/phylogeny?example='+enc(n.id.split(':')[2]));
  }
  if (n.id.startsWith('claim.')) {
    const data = ds.morphology as {claims?: {id: string; scope: LocalizedText}[]};
    const record = data.claims?.find(c => c.id === n.id);
    if (record) note.append(element('p', t(record.scope)));
  }
  if (n.kind === 'Media') {
    const m = getMedia(n.id);
    if (m) {
      note.append(element('p', m.attribution.credit_text));
      action(text('观察照片', 'Inspect photo'), photoURL(n.id));
      action(text('查看分类', 'Locate in tree'), '#/tree?taxon=' + enc(m.taxon_id));
    } else unavailable();
  }
  if (n.kind === 'Specimen') {
    note.append(element('p', text('同次观察中的照片未必属于同一个体。', 'Views from one observation may show different individuals.')));
  }
  if (n.kind === 'Taxon') {
    action(text('查看分类', 'Locate in tree'), '#/tree?taxon=' + enc(n.id));
    if (around.some(e => e.node.kind === 'Ecology' && e.relation === 'about')) {
      action(text('物种生态', 'Species ecology'), ecoURL(n.id));
    }
  }
  if (n.kind === 'Morphology' || n.id.startsWith('spot.')) {
    const marks = ds.atlas.hotspots.filter(m => n.id === m.id || n.id === 'trait:' + m.trait_id);
    const mark = marks.find(m => m.media_id === mediaId) || marks[0];
    const trait = ds.atlas.traits.find(t => n.id === 'trait:' + t.id);
    if (trait) note.append(element('p', t(trait.definition)), element('p', t(trait.limit)));
    if (mark && getMedia(mark.media_id)) {
      action(mark.media_id === mediaId ? text('查看当前图的标注', 'Inspect this mark') : text('查看标注示例', 'Inspect marked example'),
        photoURL(mark.media_id) + '&trait=' + enc(mark.trait_id));
    }
  }
  if (n.kind === 'DiagnosticRule') {
    const family = ds.taxonomy.families.find(f => f.id === n.id);
    const photo = getMedia(mediaId);
    if (family) {
      note.append(element('p', t(family.limit)));
      action(text('比较两科', 'Compare families'), '#/family?order=' + enc(family.order));
    } else {
      action(text('成虫检索', 'Adult key'), photo && adultKeyApplicable(photo) ? '#/key?media=' + enc(mediaId) : '#/key');
    }
  }
  if (n.kind === 'ConfusionGroup') {
    const photos = outgoing('example').filter(m => getMedia(m.id));
    if (photos.length === 2) {
      action(text('并排观察', 'Compare photographs'), photoURL(photos[0].id) + '&with=' + enc(photos[1].id));
    }
  }
  if (n.kind === 'Habitat') action(text('探索生境', 'Explore this habitat'), '#/ecology?habitat=' + enc(n.id.slice(8)));
  if (n.kind === 'Ecology') {
    const id = outgoing('about')[0]?.id;
    if (id) action(text('查看物种资料', 'Species account'), ecoURL(id));
    verifiedData<Accounts>('ecology').then(d => {
      if (!note.isConnected) return;
      const row = d.facts.find(r => r.id === n.id)
        ?? d.relationships.find(r => 'relation:' + r.id === n.id)
        ?? d.supplement.records.find(r => 'field:' + r.id === n.id);
      if (row) note.append(element('p', t(row.region)), element('p', t(row.limit)));
    }).catch(unavailable);
  }
  if (n.id.startsWith('fieldquiz:')) {
    verifiedData<Accounts>('ecology').then(d => {
      if (!links.isConnected) return;
      const item = d.supplement.exercises.find(r => 'fieldquiz:' + r.id === n.id);
      if (item && (!item.media_id || getMedia(item.media_id))) {
        action(text('开始这道练习', 'Open this exercise'), '#/ecology?game=' + enc(item.mode) + '&item=' + enc(item.id));
      } else unavailable();
    }).catch(unavailable);
  }
  if (n.id.startsWith('learn:')) {
    verifiedData<Practice>('practice').then(bank => {
      if (!links.isConnected) return;
      const item = bank.items.find(q => q.id === n.id);
      if (!item || !item.mediaIds.every(id => getMedia(id))) return unavailable();
      if (item.split !== 'train') {
        note.append(element('p', text('此观察保留给迁移练习，不能定向选取。', 'Held-out observations cannot be chosen for targeted practice.'), 'net-held'));
        return;
      }
      const id = item.mediaIds.includes(mediaId) ? mediaId : item.mediaIds[0];
      action(text('用关联照片练习', 'Practise with this photo'), '#/practice?media=' + enc(id));
    }).catch(unavailable);
  }
}


function references(n: Node, around: Connection[], root: HTMLElement) {
  const references = new Map<string, string>();
  function add(ref: Node) {
    if (!ref.url?.startsWith('https://')) return;
    if (ref.kind === 'License') {
      references.set(ref.url, text('许可原文', 'Licence terms') + ' · ' + ref.label);
    } else if (ref.kind === 'Evidence') {
      references.set(ref.url, text('参考资料', 'Reference') + ' · ' + ref.label);
    } else {
      references.set(ref.url, text('来源记录', 'Source record'));
    }
  }
  add(n);
  for (const edge of around) {
    if (!edge.reverse && ['licensed_under', 'cites'].includes(edge.relation)) add(edge.node);
  }
  for (const [url, label] of references) root.append(anchor(label + ' ↗', url));
}

const PAGE = 7;
interface View { subject: string; media: string; query: string; kind: string; page: number }
function navigation(scope: HTMLElement, index: Index, n: Node, around: Connection[], mediaId: string) {
  const path = (id: string) => '#/study?media=' + enc(mediaId) + '&node=' + enc(id);
  const saved: View | undefined = history.state?.studyNetwork;
  const state = saved?.subject === n.id && saved?.media === mediaId
    ? saved : { subject: n.id, media: mediaId, query: '', kind: '', page: 0 };
  const controls = element('div', '', 'net-controls');
  const search = element('input');
  search.type = 'search';
  search.placeholder = text('全馆名称或 ID', 'Find a name or ID');
  search.setAttribute('aria-label', text('搜索整个知识网络', 'Search all records'));
  search.value = state.query;
  const kind = element('select');
  kind.setAttribute('aria-label', text('条目类型', 'Record type'));
  kind.add(new Option(text('全部类型', 'All types'), ''));
  for (const key of Object.keys(kinds) as Kind[]) kind.add(new Option(kindName(key), key));
  kind.value = state.kind;
  controls.append(search, kind);
  const bar = element('div', '', 'net-pager');
  const status = element('span');
  status.setAttribute('role', 'status');
  const back = element('button', '←');
  const more = element('button', '→');
  back.setAttribute('aria-label', text('上一页', 'Previous page'));
  more.setAttribute('aria-label', text('下一页', 'Next page'));
  const clear = element('button', text('清除筛选', 'Reset filters'));
  clear.className = 'net-clear';
  bar.append(status, clear, back, more);
  const list = element('ul', '', 'net-links');
  const near = around.slice().sort((a, b) => Number(b.node.id === mediaId) - Number(a.node.id === mediaId)
    || Number(a.reverse) - Number(b.reverse));
  type Hit = {node: Node; relation?: string; reverse?: boolean};
  function draw() {
    const needle = search.value.trim().toLowerCase();
    const filter = kind.value;
    const matches = (node: Node) => !filter || node.kind === filter;
    const hits: Hit[] = needle
      ? index.search.filter(r => matches(r.node) && r.haystack.includes(needle))
        .sort((a, b) => Number(b.node.id.toLowerCase() === needle) - Number(a.node.id.toLowerCase() === needle))
      : near.filter(edge => matches(edge.node));
    const total = hits.length;
    state.page = Math.max(0, Math.min(state.page, Math.ceil(total / PAGE) - 1));
    const first = state.page * PAGE;
    const end = Math.min(first + PAGE, total);
    status.textContent = (needle ? text('全部结果', 'Search results') : text('直接关系', 'Direct links'))
      + ' · ' + (total ? (first + 1) + '–' + end + ' / ' + total : text('无匹配', 'No matches'));
    back.disabled = first === 0;
    more.disabled = end === total;
    clear.hidden = !needle && !filter;
    list.replaceChildren();
    for (const hit of hits.slice(first, end)) {
      const m = hit.node;
      const item = element('li');
      const a = anchor('', path(m.id));
      a.dataset.target = m.id;
      const rel = hit.relation ? meaning(hit as Connection) : kindName(m.kind);
      if (hit.relation) {
        a.dataset.relation = hit.relation;
        a.dataset.flow = hit.reverse ? 'in' : 'out';
      }
      const value = element('span', display(m), 'net-value');
      if (m.kind === 'Taxon') value.classList.add('sci');
      const info = element('span');
      info.append(value, element('small', m.id));
      a.append(element('span', rel, 'net-relation'), info);
      item.append(a); list.append(item);
    }
  }
  function change(page = 0) {
    state.query = search.value;
    state.kind = kind.value;
    state.page = page;
    draw();
    history.replaceState({ ...history.state, studyNetwork: state }, '');
  }
  search.oninput = () => change();
  search.onkeydown = e => {
    if (e.key === 'Enter' && !e.isComposing) {
      e.preventDefault();
      list.querySelector('a')?.focus();
    }
  };
  kind.onchange = () => change();
  clear.onclick = () => { kind.value = ''; search.value = ''; change(); search.focus(); };
  back.onclick = () => { change(state.page - 1); list.querySelector('a')?.focus(); };
  more.onclick = () => { change(state.page + 1); list.querySelector('a')?.focus(); };
  scope.append(controls, bar, list);
  draw();
}

/** Render one local neighborhood. The workbench keeps its original photograph. */
export function renderNetwork(root: HTMLElement, graph: Graph, subject: string, mediaId: string) {
  const section = element('section', '', 'study-net');
  section.dataset.network = subject || mediaId;
  section.setAttribute('aria-label', text('知识网络', 'Knowledge network'));
  root.querySelector(':scope > .study-net')?.remove();
  root.append(section);
  let index = indices.get(graph);
  if (!index) { index = indexGraph(graph); indices.set(graph, index); }
  const n = index.byId.get(subject || mediaId);
  const home = anchor(text('回到当前照片', 'Return to current photo'), '#/study?media=' + enc(mediaId) + '&node=' + enc(mediaId));
  if (!n) {
    const message = element('p', text('未找到此知识条目。', 'This record could not be found.'));
    message.setAttribute('role', 'alert');
    section.append(message);
    if (index.byId.has(mediaId)) section.append(home);
    return;
  }
  const around = index.neighbors.get(n.id) ?? [];
  const title = element('h3', display(n));
  title.tabIndex = -1;
  title.className = 'net-title';
  const context = element('div', '', 'net-context');
  const grade = confidence[n.confidence];
  const heading = kindName(n.kind) + (grade ? ' · ' + text(...grade) : '');
  context.append(element('p', heading, 'net-kind'), title);
  const note = element('div', '', 'net-note');
  const links = element('div', '', 'net-actions');
  const refs = element('div', '', 'net-sources');
  references(n, around, refs);
  const details = element('details', '', 'net-data');
  details.append(element('summary', n.id),
    element('p', n.source + ' · v' + graph.version),
    element('p', text('记录摘要', 'Record digest') + ' · SHA-256'),
    element('code', n.digest));
  context.append(note, links, refs, details);
  if (n.id !== mediaId) context.append(home);
  const browse = element('div', '', 'net-browse');
  section.append(context, browse);
  shortcuts(n, index, mediaId, note, links);
  navigation(browse, index, n, around, mediaId);
  if (subject && new URLSearchParams(location.hash.split('?')[1]).get('node') === subject) {
    requestAnimationFrame(() => {
      if (title.isConnected && document.activeElement === document.body) {
        title.focus({preventScroll: true});
        title.scrollIntoView({block: 'nearest'});
      }
    });
  }
}
