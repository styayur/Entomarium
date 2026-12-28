import { ontologyBrowser } from './ontology';
import { referencePlates } from './scientia';
import viewpoints from '../../../data/review/viewpoints.json';
import { citation } from '../components/citation';
import { adultKeyApplicable } from '../core/key';
import type { AtlasTrait, Hotspot, Media } from '../core/types';
import { getDataset, getMedia, getTaxon } from '../core/store';
import { createImageViewer, assetUrl } from '../components/imageView';
import { s, t, orderLabel } from '../core/i18n';

const text = (zh: string, en: string) => t({ 'zh-CN': zh, en });
function photoName(m: Media) {
  if (m.species) return m.species;
  const taxon = getTaxon(m.taxon_id);
  if (taxon?.rank === 'complex') return `${taxon.scientific_name} · ${text('复合群', 'complex')}`;
  return `${m.order} #${m.source_record_id}`;
}
// Unresolved determinations never merge separate observations into a species album.
const albumId = (m: Media) => m.species ? m.taxon_id : m.media_id;
function el<K extends keyof HTMLElementTagNameMap>(tag: K, className = '', value = '') {
  const node = document.createElement(tag);
  node.className = className;
  node.textContent = value;
  return node;
}
function button(name: string, action: () => void, style = 'btn') {
  const b = el('button', style, name);
  b.type = 'button';
  b.addEventListener('click', action);
  return b;
}
function external(name: string, url?: string) {
  if (!url?.startsWith('https://')) return el('span', '', name);
  const a = el('a', '', name);
  a.href = url;
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  return a;
}
function fold(title: string) {
  const d = el('details');
  d.append(el('summary', '', title));
  return d;
}

export function credit(m: Media) {
  const d = fold(text('影像来源与许可', 'Photo credit & licence'));
  const { license, attribution } = m;
  d.className = 'wb-credit';
  d.append(el('p', '', attribution.credit_text || attribution.creator),
    external(`${m.source} #${m.source_record_id}`, m.source_page_url), ' · ',
    external(text('照片', 'Photo') + ' #' + (m.source_photo_id || m.media_id), m.source_original_url), ' · ',
    external(`${license.name} ${license.version}`, license.url),
    el('p', '', text('本站缩放并转为 WebP，标注可隐藏。', 'Resized and converted to WebP. Marks are a separate overlay.')));
  return d;
}

function traitNotes(trait: AtlasTrait) {
  const section = el('section', 'wb-definition');
  const title = el('h4', '', t(trait.name));
  const references = fold(text('示例与文献', 'Examples & sources'));
  const grade = trait.grade === 'supporting' ? text('支持鉴定', 'Supporting evidence') : text('辅助特征', 'Auxiliary trait');
  section.append(title, el('p', '', t(trait.definition)),
    el('p', 'wb-scope', grade + ' · ' + t(trait.scope)), el('p', 'caveat', t(trait.limit)));
  if (trait.ontology) {
    const o=trait.ontology;
    section.append(el('p','wb-scope',o.id+' · '+o.version+' · '),external('CC BY 4.0',o.license));
    if(t(trait.definition)!==trait.definition.en)references.append(el('p','',trait.definition.en));
  } else {
  if (trait.aliases.length) references.append(el('p', '', text('别名', 'Aliases') + ' · ' + trait.aliases.join(' / ')));
  references.append(el('p', '', text('正例', 'Example') + ' · ' + t(trait.positive)),
    el('p', '', text('反例', 'Contrast') + ' · ' + t(trait.negative)),
    el('p', '', text('资料已核对', 'Source checked') + ' · ' + trait.id));
  }
  const list = el('ul');
  for (const id of trait.sources) {
    const ref = getDataset().atlas.sources[id];
    const line = el('li');
    line.append(external(ref.title, ref.url));
    list.append(line);
  }
  references.append(list);
  section.append(references);
  return section;
}

// A lookup never marks a feature on a new photo. Only curated media IDs
// can take a glossary reader into an annotated close-up.
function glossary(openPhoto: (media: Media, trait: string) => void) {
  const { traits, hotspots } = getDataset().atlas;
  const dialog = el('dialog', 'wb-glossary');
  dialog.setAttribute('aria-labelledby', 'wb-glossary-title');
  const head = el('div', 'wb-actions');
  const heading = el('h3', '', text('形态术语', 'Morphology glossary'));
  heading.id = 'wb-glossary-title';
  head.append(heading, button(text('关闭', 'Close'), () => dialog.close()));
  const input = el('input', 'search');
  input.type = 'search';
  input.placeholder = text('中文、英文或别名', 'Chinese, English or alias');
  input.setAttribute('aria-label', input.placeholder);
  input.autofocus = true;
  const results = el('div', 'wb-results');
  const definition = el('div', 'wb-entry');
  definition.setAttribute('aria-live', 'polite');
  const body = el('div', 'wb-lookup');
  body.append(results, definition);
  dialog.append(head, input, body);
  function select(trait: AtlasTrait) {
    definition.replaceChildren(traitNotes(trait));
    const examples = el('div', 'wb-examples');
    for (const spot of hotspots.filter(h => h.trait_id === trait.id)) {
      const media = getMedia(spot.media_id);
      if (!media) continue;
      examples.append(button(photoName(media) + ' · #' + media.source_record_id, () => {
        dialog.close();
        openPhoto(media, trait.id);
      }, 'wb-link sci'));
    }
    if (examples.childElementCount) {
      definition.append(el('h4', '', text('查看标注照片', 'Inspect annotated photos')), examples);
    } else {
      definition.append(el('p', 'muted', text('暂无标注照片。', 'No annotated photo available.')));
    }
    for (const b of results.querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.dataset.id === trait.id));
    definition.scrollTop = 0;
  }
  function search() {
    const needle = input.value.toLowerCase().trim();
    const matches = traits.filter(trait => [trait.id, ...Object.values(trait.name), ...trait.aliases, ...Object.values(trait.definition)]
      .some(name => name.toLowerCase().includes(needle)));
    results.replaceChildren();
    results.scrollTop = 0;
    for (const trait of matches) {
      const b = button(t(trait.name), () => select(trait), 'wb-result');
      b.dataset.id = trait.id;
      results.append(b);
    }
    if (matches.length) select(matches[0]);
    else definition.replaceChildren(el('p', 'muted', text('没有匹配的术语。', 'No matching term.')));
  }
  input.addEventListener('input', search);
  return { dialog, open(id = '') {
    input.value = id;
    search();
    dialog.showModal();
    input.select();
  } };
}

function orderNotes(order: string) {
  const diag = getDataset().morphology.order_diag[order];
  const notes = fold(text('目级特征与例外', 'Order traits & exceptions'));
  if (!diag) return el('div');
  notes.append(el('p', 'muted', text('教学概述。部分特征在照片中不可见。', 'Teaching overview. Some traits may be hidden in the photo.')));
  const list = el('ul', 'feat-list');
  diag.features_zh.forEach((zh, i) => {
    const li=el('li','',text(zh,diag.features_en[i]));
    li.append(citation(c=>c.kind==='order_feature' && c.order===order && c.index===i));
    list.append(li);
  });
  notes.append(list, el('p', 'caveat', text(diag.caveat_zh, diag.caveat_en)),citation(c=>c.kind==='order_caveat' && c.order===order));
  return notes;
}

function legend() {
  const details = fold(text('特征分级速查', 'Trait grades at a glance'));
  details.className = 'wb-legend';
  const grades: Record<string, string> = {
    'common-not-universal': text('常见非普遍', 'Common, with exceptions'),
    'unreliable-alone': text('单独不可靠', 'Unreliable alone'),
    'defining-insect': text('纲级特征', 'Class trait'),
    auxiliary: text('辅助', 'Auxiliary'),
  };
  const groups: Record<string, string> = { wings: '翅', antennae: '触角', legs: '足', body: '身体' };
  for (const [name, traits] of Object.entries(getDataset().morphology.trait_groups)) {
    const group = el('section', 'trait-group');
    group.append(el('h4', '', text(groups[name] || name, name)));
    for (const [key,tr] of Object.entries(traits)) {
      const grade = grades[tr.grade] || (tr.grade.startsWith('defining-supporting')
        ? text('强鉴别', 'Strong support') : text('定义性', 'Defining'));
      const row = el('div', 'trait-row');
      row.append(el('span', 'wb-grade', grade), el('b', '', text(tr.zh, tr.en)), el('span', 'trait-note', text(tr.note_zh, tr.note_en)));
      group.append(row,citation(c=>c.kind==='trait' && c.key===key && c.bucket===name));
    }
    details.append(group);
  }
  return details;
}

function specimenInfo(media: Media, study: boolean) {
  const labels: Record<string, string> = {
    adult: '成虫', larva: '幼虫', nymph: '若虫', pupa: '蛹', egg: '卵', juvenile: '幼体', immature: '未成熟',
    male: '雄', female: '雌', unknown: '未知', teneral: '初羽化', subimago: '亚成虫',
  };
  const tags = [media.family, ...[media.life_stage, media.sex].map(v => v && text(labels[v] || v, v))];
  const info = el('div', 'wb-meta');
  info.append(el('p', 'muted', tags.filter(Boolean).join(' · ')), el('h3', 'sci', photoName(media)));
  const common = text(media.common_zh || '', media.common_en || '');
  if (media.species && common) info.append(el('p', 'muted', common + ' · ' + text('社区名，待核验', 'Unverified community name')));
  const evidence = getTaxon(media.taxon_id)?.name_evidence;
  if (media.species && evidence?.length) {
    const details = fold(text('中文名出处','Chinese name sources'));
    for (const n of evidence) {
      const grade = n.grade==='authority' ? text('机构采用名','Institutional usage') :
        n.grade==='regional' ? text('地区名','Regional') : text('文献名','Literature');
      const row = el('p','muted',n.zh+' · '+n.region+' · '+grade+' · ');
      row.append(external(n.source,n.url));
      details.append(row);
    }
    info.append(details);
  }
  if (!media.species) info.append(el('p', 'muted', text('种级身份未确认。', 'Species unresolved.')));
  const tree = el('a','wb-tree',text('查看分类位置','Locate in tree')+' →');
  tree.href = '#/tree?taxon='+encodeURIComponent(media.taxon_id);
  info.append(tree);
  if(media.species) {
    const eco=el('a','wb-eco',text('生态与观察','Ecology & records')+' →');
    eco.href='#/ecology?taxon='+encodeURIComponent(media.taxon_id)+'&media='+encodeURIComponent(media.media_id);
    info.append(' · ',eco);
  }
  if(!study){
    const learn = el('a','wb-study',text('标本工作台','Study this specimen')+' →');
    learn.href='#/study?media='+encodeURIComponent(media.media_id);
    info.append(' · ',learn);
  }
  return info;
}

export function renderMorphology(root: HTMLElement, onStudy?: (m:Media)=>void) {
  const ds = getDataset();
  const params = new URLSearchParams(location.hash.split('?')[1]);
  const traits = new Map(ds.atlas.traits.map(tr => [tr.id, tr]));
  const marks = new Map<string, Hotspot[]>();
  const albums = new Map<string, Media[]>();
  for (const spot of ds.atlas.hotspots) {
    if (!marks.has(spot.media_id)) marks.set(spot.media_id, []);
    marks.get(spot.media_id)!.push(spot);
  }
  for (const m of ds.media) {
    const id = albumId(m);
    if (!albums.has(id)) albums.set(id, []);
    albums.get(id)!.push(m);
  }
  // Show photographed structures first. Prefer a second available photo
  // and a landscape frame for the introductory specimen.
  function score(m: Media) {
    return 4 * Number(marks.has(m.media_id)) + 2 * Number(albums.get(albumId(m))!.length > 1)
      + Number(m.image.width >= m.image.height);
  }
  const ranked = [...ds.media].sort((a, b) => score(b) - score(a));
  const covers = new Map<string, Media>();
  for (const m of ranked) if (!covers.has(albumId(m))) covers.set(albumId(m), m);
  const representatives = [...covers.values()];
  const requested = params.get('media');
  const initialTrait = params.get('trait') || '';
  const example = ds.atlas.hotspots.find(h => h.trait_id === initialTrait);
  const initial = getMedia(requested || example?.media_id || '') || ranked[0];
  const bench = el('section', 'workbench');
  const top = el('div', 'wb-actions');
  const panes = el('div', 'wb-panes');
  root.replaceChildren(bench);
  if (!initial) {
    bench.append(el('p', '', text('暂无影像。', 'No photos available.')));
    return;
  }

  const lookup = glossary((m, id) => primary.show(m, id, 'stage'));
  const compare = button(text('并排比较', 'Compare'), () => {
    if (secondary) {
      secondary.node.remove();
      secondary = undefined;
    } else {
      const m = ranked.find(x => x.order !== primary.current().order);
      if (m) secondary = makePane('B', m);
    }
    update();
  });
  const terms = button(text('查术语', 'Glossary'), () => {
    // Safari does not move focus to a clicked button. Give the native
    // dialog an explicit return target for Escape and Close.
    terms.focus({ preventScroll: true });
    lookup.open();
  });
  top.append(el('h2', 'section-title', onStudy ? text('标本工作台','Specimen study') : s('navMorphology')), terms, compare);
  const views=el('select','select wb-views');
  const prompt=text('按视角或结构观察','Explore views and structures');
  views.setAttribute('aria-label',prompt);
  views.add(new Option(prompt,''));
  for(const row of viewpoints){
    const media=getMedia(row.media_id);
    if(media?.files.full_sha256!==row.full_sha256)continue;
    if(row.trait_id&&!marks.get(row.media_id)?.some(h=>h.trait_id===row.trait_id))continue;
    views.add(new Option(t(row.label),row.media_id+'|'+row.trait_id));
  }
  views.onchange=()=>{
    if(!views.value)return;
    const [mid,trait]=views.value.split('|');
    primary.show(getMedia(mid)!,trait,'stage');
    views.selectedIndex=0;
  };
  if(views.options.length>1)top.append(views);
  bench.append(top, ontologyBrowser(id=>lookup.open(id)), referencePlates(), panes, legend(), lookup.dialog);
  function notice(zh: string, en: string) {
    const note = el('p', 'wb-notice', text(zh, en));
    note.setAttribute('role', 'status');
    panes.before(note);
  }
  if (requested && !getMedia(requested)) notice('找不到所选影像，已显示馆藏示例。', 'Photo not found. Showing a collection example.');

  let ready = false;
  const primary = makePane('A', initial, requested && !getMedia(requested) ? '' : initialTrait);
  const other = getMedia(params.get('with') || '');
  let secondary = other ? makePane('B', other, params.get('withTrait') || '') : undefined;
  ready = true;
  onStudy?.(primary.current());
  setComparison();
  if (initialTrait && !example && traits.has(initialTrait)) lookup.open(initialTrait);

  function setComparison() {
    compare.setAttribute('aria-pressed', String(!!secondary));
    compare.textContent = secondary ? text('退出比较', 'End comparison') : text('并排比较', 'Compare');
    panes.classList.toggle('wb-pair', !!secondary);
  }
  function update() {
    if (!ready) return;
    setComparison();
    const q = new URLSearchParams({ media: primary.current().media_id });
    if (primary.trait()) q.set('trait', primary.trait());
    if (secondary) {
      q.set('with', secondary.current().media_id);
      if (secondary.trait()) q.set('withTrait', secondary.trait());
    }
    if(onStudy)onStudy(primary.current());
    history.replaceState(history.state, '', (onStudy?'#/study?':'#/morphology?') + q);
    bench.querySelectorAll('.wb-notice').forEach(note => note.remove());
  }

  function makePane(side: string, media: Media, initialId = '') {
    const node = el('section', 'wb-pane');
    node.setAttribute('aria-label', text('标本', 'Specimen') + ' ' + side);
    const tools = el('div', 'wb-tools');
    const order = el('select', 'select wb-order');
    order.setAttribute('aria-label', s('order') + ' ' + side);
    for (const o of ds.orders) {
      if (representatives.some(m => m.order === o.name)) order.add(new Option(orderLabel(o.name, o.zh), o.name));
    }
    const species = el('select', 'select wb-species');
    species.setAttribute('aria-label', text('标本', 'Specimen') + ' ' + side);
    const next = button('→', () => {
      species.selectedIndex = (species.selectedIndex + 1) % species.length;
      show(getMedia(species.value)!);
    });
    next.title = s('next');
    next.setAttribute('aria-label', s('next') + ' ' + side);
    tools.append(order, species, next);
    const photo = el('div', 'wb-photo');
    const notes = el('div', 'wb-notes');
    node.append(tools, photo, notes);
    panes.append(node);
    order.addEventListener('change', () => show(representatives.find(m => m.order === order.value)!));
    species.addEventListener('change', () => show(getMedia(species.value)!));
    let focused = '';

    function show(m: Media, traitId = '', focus: 'stage' | 'album' | '' = '') {
      media = m;
      focused = '';
      order.value = m.order;
      if (species.dataset.order !== m.order) {
        species.dataset.order = m.order;
        species.replaceChildren();
        for (const rep of representatives.filter(x => x.order === m.order)) {
          const count = albums.get(albumId(rep))!.length;
          const name = photoName(rep) + (count > 1 ? `  ×${count}` : '');
          species.add(new Option(name, rep.media_id));
        }
      }
      species.value = covers.get(albumId(m))!.media_id;
      const spots = marks.get(m.media_id) ?? [];
      const detail = el('div', 'wb-detail');
      detail.setAttribute('aria-live', 'polite');
      const choices = el('div', 'wb-choices');
      const viewer = createImageViewer(m, {
        showFull: true,
        marks: spots.map(h => ({ ...h, label: t(traits.get(h.trait_id)!.name) })),
        onInspect: i => { display(i); focused = spots[i].trait_id; update(); },
      });
      function display(index: number) {
        detail.replaceChildren(traitNotes(traits.get(spots[index].trait_id)!));
        choices.querySelectorAll('button').forEach((b, i) => b.setAttribute('aria-pressed', String(i === index)));
      }
      spots.forEach((h, i) => {
        const label = `${i + 1} · ${spots.length === 1 ? text('放大局部', 'Inspect detail') : t(traits.get(h.trait_id)!.name)}`;
        choices.append(button(label, () => viewer.focusMark(i), 'wb-link'));
      });
      if (spots.length) display(0);
      else detail.append(el('p', 'muted', text('这张照片暂无经核对的局部标注。', 'No checked marks on this photo.')));
      const key = el('a', 'wb-key', text('用此图检索', 'Key this photo') + ' →');
      if (adultKeyApplicable(m)) {
        key.href = '#/key?media=' + encodeURIComponent(m.media_id);
      } else {
        key.textContent = text('成虫检索不适用于这份材料。', 'The adult key does not apply to this material.');
      }
      const guide = fold(text('缩放帮助', 'Zoom controls'));
      guide.append(el('p', 'muted', text('点选图片后用滚轮或加减键缩放，双指也可缩放。拖拽或用方向键平移，按 0 复位。',
        'Focus the photo and use the wheel or +/− to zoom, or pinch. Drag or use arrow keys to pan. Press 0 to reset.')));
      const footer = el('div', 'wb-foot');
      footer.append(credit(m), guide);
      photo.replaceChildren(viewer);
      const album = albums.get(albumId(m))!;
      if (album.length > 1) {
        const strip = el('div', 'wb-film');
        for (const shot of album) {
          const sameRecord = shot.source === m.source && shot.source_record_id === m.source_record_id;
          const name = sameRecord ? text('同次观察', 'Same record') : text('另次观察', 'Other record');
          const item = button('', () => show(shot, '', 'album'), 'wb-shot');
          const img = el('img');
          img.loading = 'lazy';
          img.src = assetUrl(shot.files.thumb_webp);
          img.alt = `${photoName(shot)} · ${name} #${shot.source_record_id} · ${shot.source_photo_id || shot.media_id}`;
          item.append(img);
          item.title = img.alt + ' · ' + shot.attribution.credit_text;
          item.setAttribute('aria-pressed', String(shot === m));
          strip.append(item);
        }
        const related = album.filter(shot => shot.source === m.source && shot.source_record_id === m.source_record_id);
        const caption = related.length === album.length
          ? text('同次观察', 'Same observation') + ' · #' + m.source_record_id
          : text('不同观察记录可能来自不同个体。', 'Different records may show different individuals.');
        photo.append(strip, el('p', 'wb-album-note', caption));
      }
      photo.append(footer);
      notes.replaceChildren(specimenInfo(m,!!onStudy), choices, detail, orderNotes(m.order), key);
      const index = spots.findIndex(h => h.trait_id === traitId);
      if (index >= 0) viewer.focusMark(index);
      else if (traitId) notice('此图没有对应的标注。', 'No mark for that term on this photo.');
      if (focus === 'album') photo.querySelector<HTMLElement>('.wb-shot[aria-pressed=true]')?.focus({ preventScroll: true });
      if (focus === 'stage') viewer.querySelector<HTMLElement>('.viewer-stage')?.focus();
      update();
    }
    show(media, initialId);
    return { node, show, current: () => media, trait: () => focused };
  }
}
