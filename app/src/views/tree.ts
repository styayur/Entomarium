import { getDataset, getTaxon } from '../core/store';
import { s, t } from '../core/i18n';
import { assetUrl } from '../components/imageView';
import type { Media, TaxonomyNode } from '../core/types';

type Node = TaxonomyNode;
const tr = (zh: string, en: string) => t({ 'zh-CN': zh, en });
const normalize = (v: string) => v.normalize('NFKD').replace(/\p{M}/gu, '').trim().toLowerCase().replace(/\s+/g, ' ');
const route = (n: Node) => '#/tree?taxon=' + encodeURIComponent(n.id);

function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', value = '') {
  const result = document.createElement(tag);
  result.className = cls;
  result.textContent = value;
  return result;
}

function action(label: string, run: () => void, style = 'tree-action') {
  const button = el('button', style, label);
  button.type = 'button';
  button.onclick = run;
  return button;
}

function link(label: string, url: string, cls = '') {
  const a = el('a', cls, label);
  if (url.startsWith('#/')) a.href = url;
  else if (url.startsWith('https://')) {
    a.href = url;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
  }
  return a;
}

function rankName(rank: string) {
  const ranks: Record<string, string> = {
    class: tr('纲', 'Class'), order: s('order'), suborder: tr('亚目', 'Suborder'),
    superfamily: tr('总科', 'Superfamily'), family: s('family'), subfamily: tr('亚科', 'Subfamily'),
    tribe: tr('族', 'Tribe'), genus: s('genus'), subgenus: tr('亚属', 'Subgenus'),
    complex: tr('复合群', 'Complex'), species: s('species'), subspecies: tr('亚种', 'Subspecies'),
  };
  return ranks[rank] ?? rank;
}

function statusName(status: string) {
  switch (status) {
    case 'aligned': return tr('名称与谱系相符', 'Name and lineage agree');
    case 'conflicting': return tr('分类有争议', 'Taxonomic conflict');
    case 'review': return tr('有待复核', 'Needs review');
    default: return tr('来源记录', 'Source record');
  }
}

function reviewNote(n: Node) {
  const codes = new Set(n.notes);
  if (codes.has('not_species')) return tr('名录只匹配到较高等级。', 'The checklist returned a higher rank only.');
  if (codes.has('synonym')) return tr('名录有异名用法，需核对命名人。', 'A synonym was found. Check authorship.');
  if (codes.has('distinct_or_unknown_target')) return tr('同名可能对应不同分类单元。', 'The same name may refer to different taxa.');
  if (codes.has('app_order_alias')) return tr('来源的目名与馆藏显示名不同。', 'The source uses another name for this order.');
  if (codes.has('non_exact')) return tr('名录未精确匹配此拼法。', 'No exact match for this spelling.');
  if (codes.has('inaturalist_flag_or_status')) return tr('来源平台仍有未结标记。', 'The source has unresolved flags.');
  return tr('名称或分类关系仍需核对。', 'The name or placement needs checking.');
}

function previousNames(n: Node) {
  const { history = [] } = getDataset().taxonomy.source;
  return history.filter(v => v.id === n.id && v.display === n.name).map(v => v.source);
}

function scientific(n: Node) {
  return el('span', ['genus','subgenus','species','subspecies','complex'].includes(n.rank) ?
    'tree-latin sci' : 'tree-latin', n.name);
}

function common(n: Node) {
  const record = getTaxon(n.id);
  const zh = record?.name_evidence?.[0]?.zh || n.zh || record?.common_names?.['zh-CN']?.value;
  const en = n.en || record?.common_names?.en?.value;
  return tr(zh && zh !== n.name ? zh : '', en && en !== n.name ? en : '');
}

function indexCollection() {
  const { taxonomy: { nodes }, media } = getDataset();
  const byId = new Map(nodes.map(n => [n.id, n]));
  const children = new Map<string, Node[]>();
  const photos = new Map<string, Media[]>();
  const terms = new Map<string, string[]>();
  const top = nodes.find(n => !n.parent)!;
  const sorted = [...nodes].sort((a, b) => a.name.localeCompare(b.name, 'en'));
  for (const n of sorted) {
    if (n.parent) {
      const group = children.get(n.parent) ?? [];
      group.push(n);
      children.set(n.parent, group);
    }
    const record = getTaxon(n.id);
    const names = [n.name, n.zh, n.en, ...n.synonyms, ...previousNames(n), n.accepted, n.id,
      ...Object.values(record?.common_names ?? {}).map(v => v.value),
      ...(record?.name_evidence?.map(v => v.zh) ?? [])];
    terms.set(n.id, [...new Set(names.filter((v): v is string => !!v))]);
  }
  function lineage(n: Node) {
    const path = [n];
    while (n.parent && byId.has(n.parent)) {
      n = byId.get(n.parent)!;
      if (path.includes(n)) break;
      path.unshift(n);
    }
    return path;
  }
  // An order-only observation must never appear in a more specific gallery.
  for (const m of media) {
    const n = byId.get(m.taxon_id);
    if (!n) continue;
    for (const part of lineage(n)) {
      const group = photos.get(part.id) ?? [];
      group.push(m);
      photos.set(part.id, group);
    }
  }
  return { sorted, byId, children, photos, terms, top, lineage };
}

// Preserve work in progress when the app shell re-renders after changing language.
let state: { hash: string; query: string; rank: string; status: string; open: Set<string> } | undefined;

export function renderTree(root: HTMLElement) {
  const { sorted, byId, children, photos, terms, top, lineage } = indexCollection();
  const requested = new URLSearchParams(location.hash.split('?')[1]).get('taxon');
  let current = byId.get(requested ?? '') ?? top;
  const ancestors = () => lineage(current).slice(0, -1);
  if (!state || state.hash !== location.hash) {
    state = { hash: location.hash, query: '', rank: '', status: '',
      open: new Set([top.id, ...ancestors().map(n => n.id)]) };
  }
  const view = state;
  const page = el('section', 'tree-page');
  const header = el('header', 'tree-head');
  const warning = el('p', 'tree-warning');
  warning.hidden = !requested || byId.has(requested);
  warning.textContent = tr('此编号不在当前馆藏中，已显示根节点。', 'Unknown taxon. Showing the root of this collection.');
  warning.setAttribute('role', 'status');
  const summary = ['order', 'family', 'genus'].map(rank =>
    sorted.filter(n => n.rank === rank).length + ' ' + rankName(rank)).join('   ·   ');
  header.append(el('h2', 'section-title', tr('分类树', 'Taxonomic tree')), el('p', 'tree-totals', summary));
  header.append(link(tr('系统发育树','Phylogeny')+' →','#/phylogeny'));
  const filter = el('div', 'tree-filter');
  const input = el('input', 'tree-search');
  input.type = 'search';
  input.value = view.query;
  input.setAttribute('aria-label', s('search'));
  input.placeholder = tr('学名、俗名或异名', 'Search names');
  const ranks = new Set(sorted.map(n => n.rank));
  const options = ['class','order','suborder','superfamily','family','subfamily','tribe','genus',
    'subgenus','complex','species','subspecies'];
  function select(cls: string, title: string, list: string[], labels: (key: string) => string, value: string) {
    const pick = el('select', cls);
    pick.setAttribute('aria-label', title);
    pick.add(new Option(title, ''));
    for (const key of list) pick.add(new Option(labels(key), key));
    pick.value = value;
    return pick;
  }
  const rank = select('tree-rank', tr('等级', 'Rank'),
    [...ranks].sort((a,b) => options.indexOf(a) - options.indexOf(b)), rankName, view.rank);
  const shortStatus: Record<string, string> = {
    source: tr('来源', 'Source'), aligned: tr('相符', 'Aligned'),
    review: tr('待核', 'Review'), conflicting: tr('争议', 'Conflict'),
  };
  const status = select('tree-status', tr('状态', 'Status'),
    [...new Set(sorted.map(n => n.status))], key => shortStatus[key], view.status);
  const clear = action(tr('清空', 'Clear'), () => { reset(); draw(current.id); input.focus(); }, 'tree-reset');
  filter.append(input, rank, status, clear);

  const body = el('div', 'tree-body');
  const index = el('section', 'tree-index');
  const tools = el('div', 'tree-tools');
  const counter = el('span', 'tree-counter');
  counter.setAttribute('role', 'status');
  const locate = action(tr('定位所选', 'Locate'), () => {
    reset();
    for (const n of ancestors()) view.open.add(n.id);
    draw(current.id, true);
  }, 'tree-locate');
  const collapse = action(tr('收起分支', 'Collapse'), () => {
    view.open.clear();
    view.open.add(top.id);
    draw(top.id, true);
  }, 'tree-collapse');
  tools.append(counter, locate, collapse);
  const listing = el('div', 'tree-list');
  listing.id = 'tree-list';
  input.setAttribute('aria-controls', listing.id);
  const empty = el('p', 'tree-empty', tr('没有匹配项。请更换关键词或清空筛选。', 'No matches. Try another name or clear the filters.'));
  const help = el('p', 'tree-help');
  help.id = 'tree-help';
  listing.setAttribute('aria-describedby', help.id);
  index.append(tools, listing, empty, help);
  const detail = el('article', 'tree-detail');
  detail.setAttribute('aria-labelledby', 'tree-name');
  body.append(index, detail);
  page.append(header, warning, filter, body);
  root.replaceChildren(page);

  function reset() {
    view.query = input.value = '';
    view.rank = rank.value = '';
    view.status = status.value = '';
  }
  function update() {
    view.query = input.value;
    view.rank = rank.value;
    view.status = status.value;
    draw();
    listing.scrollTop = 0;
  }
  input.oninput = rank.onchange = status.onchange = update;
  input.onkeydown = e => {
    if (e.isComposing) return;
    if (e.key === 'Escape') { e.preventDefault(); clear.click(); }
    if (e.key === 'ArrowDown' || e.key === 'Enter') {
      e.preventDefault();
      const first = listing.querySelector('button');
      if (e.key === 'ArrowDown') first?.focus();
      else first?.click();
    }
  };

  function choose(n: Node, reveal = false) {
    current = n;
    warning.hidden = true;
    if (reveal) reset();
    for (const p of ancestors()) view.open.add(p.id);
    if (children.has(n.id)) view.open.add(n.id);
    view.hash = route(n);
    if (location.hash !== view.hash) history.pushState(history.state, '', view.hash);
    draw(n.id, true);
    describe();
  }

  function draw(focusId = '', focus = false) {
    const q = normalize(view.query);
    const filtered = !!(q || view.rank || view.status);
    clear.disabled = !filtered;
    collapse.hidden = filtered;
    listing.setAttribute('role', filtered ? 'listbox' : 'tree');
    listing.setAttribute('aria-label', filtered ? tr('匹配的分类单元', 'Matching taxa') : tr('分类树', 'Taxonomic tree'));
    help.textContent = filtered
      ? tr('↑↓ 移动，回车查看，定位所选可查看上级。', '↑↓ move, Enter to select. Locate shows ancestors.')
      : tr('↑↓ 移动，←→ 收展，回车查看。', '↑↓ move, ←→ fold or expand, Enter to select.');
    const rows = document.createDocumentFragment();
    const buttons: HTMLButtonElement[] = [];
    let active: HTMLButtonElement | undefined;

    function add(n: Node, depth: number, pos: number, size: number, match?: string) {
      const group = filtered ? undefined : children.get(n.id);
      const expanded = !!group && view.open.has(n.id);
      const row = el('button', 'tree-row');
      row.type = 'button';
      row.dataset.id = n.id;
      row.dataset.rank = n.rank;
      row.dataset.status = n.status;
      row.style.setProperty('--depth', String(depth));
      row.tabIndex = -1;
      row.setAttribute('role', filtered ? 'option' : 'treeitem');
      row.setAttribute('aria-selected', String(n === current));
      row.setAttribute('aria-posinset', String(pos + 1));
      row.setAttribute('aria-setsize', String(size));
      if (!filtered) row.setAttribute('aria-level', String(depth + 1));
      if (group) row.setAttribute('aria-expanded', String(expanded));
      const arrow = el('span', 'tree-arrow', group ? (expanded ? '−' : '+') : '·');
      arrow.setAttribute('aria-hidden', 'true');
      if (group) arrow.title = expanded ? tr('收起', 'Collapse') : tr('展开', 'Expand');
      const text = el('span', 'tree-label');
      const name = common(n);
      text.append(scientific(n));
      if (name) text.append(el('span', 'tree-common', name));
      if (match && ![name, n.name].some(v => normalize(v).includes(q))) {
        text.append(el('span', 'tree-hit', match));
      }
      const meta = el('span', 'tree-row-meta', rankName(n.rank));
      if (n.status === 'review' || n.status === 'conflicting') {
        const caution = el('span', 'tree-alert', n.status === 'review' ? '?' : '!');
        caution.title = statusName(n.status);
        caution.setAttribute('aria-label', caution.title);
        meta.append(caution);
      }
      row.append(arrow, text, meta);
      const toggle = () => {
        if (expanded) view.open.delete(n.id);
        else view.open.add(n.id);
        draw(n.id, true);
      };
      row.onclick = event => {
        if (group && (event.target === arrow || (n === current && expanded))) toggle();
        else choose(n);
      };
      const i = buttons.length;
      row.onfocus = () => {
        if (active) active.tabIndex = -1;
        active = row;
        row.tabIndex = 0;
      };
      row.onkeydown = e => {
        if (e.altKey || e.ctrlKey || e.metaKey) return;
        switch (e.key) {
          case 'ArrowDown': buttons[i+1]?.focus(); break;
          case 'ArrowUp': buttons[i-1]?.focus(); break;
          case 'Home': buttons[0]?.focus(); break;
          case 'End': buttons.at(-1)?.focus(); break;
          case 'ArrowRight':
            if (group && !expanded) toggle();
            else if (expanded) buttons[i+1]?.focus();
            break;
          case 'ArrowLeft':
            if (expanded) toggle();
            else if (!filtered && n.parent) buttons.find(b => b.dataset.id === n.parent)?.focus();
            break;
          case 'Escape': input.focus(); break;
          default: return;
        }
        e.preventDefault();
      };
      if (n.id === (focusId || current.id)) active = row;
      buttons.push(row);
      rows.append(row);
      if (group && expanded) group.forEach((child, j) => add(child, depth + 1, j, group.length));
    }

    if (!filtered) add(top, 0, 0, 1);
    else {
      const matches = sorted.filter(n => (!view.rank || n.rank === view.rank) &&
        (!view.status || n.status === view.status) &&
        (!q || terms.get(n.id)!.some(name => normalize(name).includes(q))));
      matches.forEach((n, i) => add(n, 0, i, matches.length,
        q ? terms.get(n.id)!.find(name => normalize(name).includes(q)) : undefined));
    }
    listing.replaceChildren(rows);
    empty.hidden = !!buttons.length;
    listing.hidden = !buttons.length;
    detail.hidden = !buttons.length;
    counter.textContent = filtered ? tr('匹配', 'Matches') + ' · ' + buttons.length : tr('分类层级', 'Hierarchy');
    const stop = active ?? buttons[0];
    if (stop) {
      stop.tabIndex = 0;
      if (focus) stop.focus({ preventScroll: true });
      if (focusId) {
        const box = listing.getBoundingClientRect();
        const spot = stop.getBoundingClientRect();
        if (spot.top < box.top || spot.bottom > box.bottom)
          listing.scrollTop += spot.top - box.top - (box.height - spot.height) / 2;
        if (focus && (box.bottom < 0 || box.top > innerHeight)) stop.scrollIntoView({block: 'center'});
      }
    }
  }

  function describe() {
    const n = current;
    const branch = lineage(n);
    const order = branch.find(v => v.rank === 'order');
    const shots = photos.get(n.id) ?? [];
    const path = el('nav', 'tree-path');
    path.setAttribute('aria-label', tr('分类路径', 'Taxonomic path'));
    for (const p of branch) {
      if (p !== branch[0]) path.append(el('span', 'tree-divider', '›'));
      if (p === n) {
        const here = el('span', 'tree-here', p.name);
        here.setAttribute('aria-current', 'page');
        path.append(here);
      } else {
        const a = link(p.name, route(p));
        a.title = rankName(p.rank);
        path.append(a);
      }
    }
    const info = el('div', 'tree-info');
    const title = el('h3');
    title.id = 'tree-name';
    title.setAttribute('aria-live', 'polite');
    title.append(scientific(n));
    const caption = el('div', 'tree-caption');
    caption.append(el('span', 'tree-kind', rankName(n.rank)),
      link('iNaturalist #' + n.id.slice(5), 'https://www.inaturalist.org/taxa/' + n.id.slice(5)));
    info.append(caption, title);
    if (common(n)) info.append(el('p', 'tree-alt', common(n)));
    const stateLine = el('p', 'tree-evidence');
    stateLine.dataset.status = n.status;
    stateLine.append(el('strong', '', statusName(n.status)));
    if (n.status === 'conflicting') stateLine.append(' · ' +
      tr('来源对分类界限有分歧，请保留不同意见。', 'Sources disagree on taxon boundaries.'));
    else if (n.status === 'review') stateLine.append(' · ' + reviewNote(n));
    else if (n.status === 'aligned') stateLine.append(' · ' +
      tr('照片中的个体需单独鉴定。', 'Photo identification is assessed separately.'));
    else stateLine.append(' · ' + tr('采用馆藏来源的分类。', 'Placement follows the collection source.'));
    info.append(stateLine);
    const links = el('div', 'tree-links');
    const { taxonomy, atlas } = getDataset();
    if (order && taxonomy.families.some(k => k.order === order.name)) {
      links.append(link(tr('科级检索', 'Family key') + ' →', '#/family?order=' + encodeURIComponent(order.name), 'tree-family'));
    }
    for (const pair of taxonomy.genera || []) {
      if(branch.some(n=>n.rank==='family'&&n.name===pair.family))
        links.append(link(tr('属级对照','Genus pair')+' →','#/family?genus='+pair.family,'tree-family'));
    }
    const signal = atlas.key.find(q => q.order === order?.name);
    if (signal) links.append(link(tr('查看目级形态', 'Order morphology') + ' →',
      '#/morphology?trait=' + encodeURIComponent(signal.trait_id), 'tree-morph'));
    detail.replaceChildren(path, info, gallery(n, shots));
    if (links.childElementCount) detail.append(links);
    detail.append(evidence(n));
    const subs = children.get(n.id);
    if (subs?.length) {
      const sub = el('section', 'tree-sub');
      sub.append(el('h4', '', tr('下级分类', 'Child taxa') + ' · ' + subs.length));
      for (const c of subs) sub.append(action(c.name, () => choose(c, true)));
      detail.append(sub);
    }
  }

  function gallery(n: Node, shots: Media[]) {
    const section = el('section', 'tree-gallery');
    const head = el('div', 'tree-bar');
    const caption = children.has(n.id) ? tr('含下级的照片', 'Photos incl. descendants') : tr('关联照片', 'Linked photos');
    head.append(el('h4', '', caption + ' · ' + shots.length));
    section.append(head);
    if (!shots.length) {
      section.append(el('p', 'tree-empty', n.count > 0 ?
        tr('此节点的照片暂未缓存。', 'No photos cached for this taxon.') :
        tr('馆藏暂未关联照片。', 'No linked photographs in this collection.')));
      return section;
    }
    // Show distinct taxa first, then offer all remaining views of the same taxa.
    const seen = new Set<string>();
    const first: Media[] = [], rest: Media[] = [];
    // The opening plate favours close-ups from different orders, if they are cached.
    const cover = ['med:777984524', 'med:777947305', 'med:777983242'];
    const priority = (m: Media) => cover.includes(m.media_id) ? cover.indexOf(m.media_id) : cover.length;
    const source = n === top ? [...shots].sort((a, b) => priority(a) - priority(b)) : shots;
    for (const m of source) {
      const key = lineage(byId.get(m.taxon_id)!).find(v => v.parent === n.id)?.id ?? m.taxon_id;
      (seen.has(key) ? rest : first).push(m);
      seen.add(key);
    }
    const ordered = [...first, ...rest];
    let start = 0;
    const frame = el('div', 'tree-photos');
    const position = el('span', 'tree-position');
    position.setAttribute('role', 'status');
    const prev = action('←', () => { start -= 3; show(); });
    const next = action('→', () => { start += 3; show(); });
    prev.setAttribute('aria-label', tr('前一组照片', 'Previous photos'));
    next.setAttribute('aria-label', tr('后一组照片', 'Next photos'));
    if (shots.length > 3) head.append(prev, position, next);
    const credit = el('details', 'tree-credit');
    section.append(frame, credit);
    function show() {
      const displayed = ordered.slice(start, start + 3);
      position.textContent = (start + 1) + '–' + (start + displayed.length);
      prev.disabled = !start;
      next.disabled = start + 3 >= ordered.length;
      frame.replaceChildren();
      credit.replaceChildren(el('summary', '', tr('照片署名与许可', 'Photo credits and licences')));
      for (const m of displayed) {
        const item = byId.get(m.taxon_id)!;
        const label = m.species || (item.rank === 'complex' ? item.name + ' · ' + rankName(item.rank) :
          m.order + ' · ' + tr('仅到目', 'Order only'));
        const a = link('', '#/morphology?media=' + encodeURIComponent(m.media_id), 'tree-shot');
        const img = el('img');
        img.src = assetUrl(m.files.thumb_webp);
        img.alt = tr('在工作台观察', 'Open in workbench') + ' · ' + label + ' #' + (m.source_photo_id || m.media_id);
        a.append(img, el('span', '', label + ' ↗'));
        frame.append(a);
        const row = el('p');
        row.append(link(tr('标本工作台','Study specimen'),'#/study?media='+encodeURIComponent(m.media_id)), ' · ',
          link('#' + (m.source_photo_id || m.media_id), m.source_page_url), ' · ',
          m.attribution.credit_text || m.attribution.creator, ' · ', m.license.url ?
            link(m.license.name + ' ' + m.license.version, m.license.url) : m.license.name);
        credit.append(row);
      }
      credit.append(el('p', '', tr('原图已缩放并转换为 WebP。', 'Resized and converted to WebP.')));
    }
    show();
    return section;
  }

  function evidence(n: Node) {
    const data = getTaxon(n.id);
    const block = el('section', 'tree-names');
    block.append(el('h4', '', tr('名称与依据', 'Names and evidence')));
    function line(label: string, value: string) {
      const p = el('p');
      p.append(el('span', 'tree-field', label), value);
      block.append(p);
    }
    if (n.accepted) line(tr('名录接受名', 'Checklist accepted name'), n.accepted);
    const previous = previousNames(n);
    if (previous.length) line(tr('来源原名', 'Original source name'), previous.join(' · '));
    if (n.synonyms.length) {
      const synonyms = el('details', 'tree-synonyms');
      synonyms.open = n.synonyms.length <= 4 || !!view.query &&
        n.synonyms.some(name => normalize(name).includes(normalize(view.query)));
      synonyms.append(el('summary', '', tr('已收录异名', 'Recorded synonyms') + ' · ' + n.synonyms.length));
      const list = el('ul');
      for (const name of n.synonyms) list.append(el('li', '', name));
      synonyms.append(list);
      block.append(synonyms);
    }
    const names = new Set([n.zh, n.en, ...Object.values(data?.common_names ?? {}).map(v => v.value)]);
    const community = [...names].filter(v => v && v !== n.name && !data?.name_evidence?.some(e => e.zh === v));
    if (community.length) line(n.rank === 'species' ? tr('社区名，待核验', 'Unverified common names') :
      tr('来源名称', 'Source names'), community.join(' · '));
    for (const ref of data?.name_evidence ?? []) {
      const grade = ref.grade === 'authority' ? tr('机构采用名', 'Institutional usage') :
        ref.grade === 'regional' ? tr('地区名', 'Regional usage') : tr('文献名', 'Literature');
      const p = el('p', 'tree-citation');
      p.append(el('span', 'tree-field', grade), ref.zh + ' · ' + ref.region + ' · ', link(ref.source, ref.url));
      block.append(p);
    }
    if (n.reference) block.append(link(n.authority || tr('名称来源', 'Name reference'), n.reference, 'tree-ref'));
    else if (n.authority) line(tr('依据', 'Reference'), n.authority);
    if (data?.status_source && data.status_source !== n.reference)
      block.append(link(tr('分类修订文献', 'Taxonomic revision'), data.status_source, 'tree-ref'));
    block.append(el('p', 'tree-note', tr('名称依据仅适用于分类记录。照片鉴定、署名和许可见各自的工作台。',
      'Name evidence applies to the taxon record. Open a photo for its identification, credit and licence.')));
    const source = getDataset().taxonomy.source;
    const refs = el('details', 'tree-source');
    refs.append(el('summary', '', tr('分类数据来源与许可', 'Taxonomy sources and licence')),
      el('p', '', tr('分类层级取自 iNaturalist。馆方选取部分名录记录，核对名称和祖先，并标注核查状态。',
        'The hierarchy follows iNaturalist. Entomarium selected checklist records, compared names and ancestors and assigned review status.')),
      el('p', '', source.citation),
      link('Catalogue of Life · ' + source.release, 'https://doi.org/' + source.doi), ' · ',
      link('CC BY 4.0', source.license), ' · GBIF · ', source.retrieved.slice(0, 10));
    block.append(refs);
    return block;
  }

  draw(current.id);
  describe();
}
