import '../styles/progress.css';
import { getDataset } from '../core/store';
import { getMode, orderLabel, t } from '../core/i18n';
import {
  MAX_BACKUP_BYTES, REVIEW_DAYS, evidenceReview, conceptEvidence, clearLearning, exportLearning, getProgress, importLearning,
  learningSummary, partialJournalBackup, previewImport, type Count,
} from '../core/learning';

function label(zh: string, en: string) { return t({ 'zh-CN': zh, en }); }
function el<K extends keyof HTMLElementTagNameMap>(tag: K, text = '', cls = '') {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (cls) node.className = cls;
  return node;
}
function rate(c: Count) {
  return c.answered ? Math.round(c.correct * 100 / c.answered) + '%' : '—';
}
function tally(c: Count) {
  return c.correct + ' / ' + c.answered;
}

export function renderProgress(root: HTMLElement) {
  const ds = getDataset(), p = getProgress(), summary = learningSummary();
  const page = el('article', '', 'study-ledger');
  const h = el('header');
  h.append(el('h1', label('学习记录', 'Study journal')),
    el('p', label('记录保存在此浏览器，可离线使用。换设备前请导出备份。',
      'Progress stays in this browser and works offline. Export a backup before switching devices.'), 'muted'));
  page.append(h);
  if (summary.status !== 'saved') {
    const warning = el('p', summary.status === 'memory'
      ? label('浏览器无法保存最近的更改。离开前请导出备份。',
        'This browser could not save your latest changes. Export a backup before leaving.')
      : label('部分本地记录无法读取，原记录已保留。请检查存储权限或备份版本。暂时只在内存中记录，离开前请导出。',
        'Some local records could not be read. Check storage permissions or the backup version. The original is protected. New changes stay in memory, so export before leaving.'), 'study-alert');
    warning.setAttribute('role', 'alert');
    page.append(warning);
  }

  const totals = el('dl', '', 'study-totals');
  function total(title: string, value: string, key: string) {
    const block = el('div'), dd = el('dd', value);
    dd.dataset.total = key;
    block.append(el('dt', title), dd);
    totals.append(block);
  }
  total(label('答对 / 作答', 'Correct / attempts'), tally(p), 'attempts');
  total(label('正确率', 'Accuracy'), rate(p), 'accuracy');
  total(label('当前 / 最佳连对', 'Streak / best'), p.streak + ' / ' + p.bestStreak, 'streak');
  total(label('已见照片', 'Photos seen'), String(summary.seen), 'seen');
  page.append(totals);

  const next = el('section', '', 'study-next');
  next.append(el('h2', label('下一步', 'Up next')));
  const actions = el('div', '', 'study-actions');
  function path(kind: string, title: string, note: string) {
    const a = el('a');
    a.href = '#/practice?kind=' + kind;
    a.append(el('strong', title + ' →'), el('span', note));
    actions.append(a);
  }
  path('train', label('继续练习', 'Continue practice'), label('多练易混类群和薄弱特征', 'Focus on difficult groups and traits'));
  path('review', label('错题与回顾', 'Review'), label(summary.wrong + ' 道错题，' + summary.due + ' 道到期',
    summary.wrong + ' missed · ' + summary.due + ' due'));
  path('transfer', label('新图验证', 'Try unseen photos'), label('首次验证答对 ', 'First attempts correct ') + tally(summary.transfer));
  path('custom', label('自定义练习', 'Custom practice'), label('限定范围、错题或薄弱点', 'Choose scope, missed items or weak topics'));
  next.append(actions);
  const notes = [label('自定义练习请用原配置并选择“上次答错”。复习统计含自定义记录，离线选图限本机缓存。',
    'Counts include custom practice. To revisit custom errors, reuse a preset and select Last missed. Offline photos depend on the cache.')];
  if (summary.upcoming) {
    const date = new Date(summary.upcoming).toLocaleString(getMode() === 'en' ? 'en' : 'zh-CN', { dateStyle: 'medium', timeStyle: 'short' });
    notes.push(label('下次回顾时间为 ' + date + '。', 'Next scheduled review on ' + date + '.'));
  }
  next.append(el('p', notes.join(' '), 'muted'));
  page.append(next);

  const breakdown = el('section', '', 'study-results');
  const top = el('div', '', 'study-row');
  const select = el('select');
  const title = el('label', label('查看维度', 'Group by'));
  const metrics = [
    ['order', label('分类目', 'Order'), p.byOrder],
    ['trait', label('形态特征', 'Trait'), summary.byTrait],
    ['group', label('易混类群', 'Confusable group'), summary.byGroup],
    ['mode', label('练习模式', 'Practice mode'), summary.byMode],
  ] as const;
  for (const [id, name] of metrics) {
    const opt = el('option', name);
    opt.value = id;
    select.append(opt);
  }
  title.append(select);
  top.append(el('h2', label('分项表现', 'Performance')), title);
  const chart = el('div', '', 'study-chart');
  chart.setAttribute('aria-live', 'polite');
  const explanation = el('p', '', 'muted');
  const names = new Map(ds.orders.map(o => [o.name, orderLabel(o.name, o.zh)]));
  const terms = new Map(ds.atlas.traits.map(v => [v.id, t(v.name)]));
  const pairs = new Map(ds.morphology.pairs.map(v => [v.id, label(v.zh, v.en)]));
  const modes = new Map([
    ['evidence',label('观察证据是否充分','Evidence sufficiency')],
    ['phylogeny',label('演化关系','Phylogeny')],['contrast',label('比较形态','Comparative form')],
    ['cycle',label('生活史','Life cycles')],['stage',label('发育阶段','Developmental stages')],
    ['identify',label('分级辨识','Identification by rank')],['taxonomy',label('分类学','Taxonomy')],
    ['morphology',label('形态学','Morphology')],['ecology',label('生态学','Ecology')],
    ['recognition', label('标本辨识', 'Specimen recognition')],
    ['reasoning', label('形态推理', 'Morphological reasoning')],
    ['differential', label('差异辨识', 'Differential identification')],
    ['blind', label('盲检索', 'Blind key')],
    ['discovery', label('特征探索', 'Feature discovery')],
  ]);
  const namesByType = { order: names, trait: terms, group: pairs, mode: modes };

  function draw() {
    const [type, , entries] = metrics[select.selectedIndex];
    chart.replaceChildren();
    explanation.textContent = type === 'order'
      ? label('包含旧版答题。按正确率从低到高排列，右侧为答对数与作答数。',
        'Includes earlier answers. Lowest accuracy comes first. Counts show correct answers out of attempts.')
      : label('仅统计有相应标签的自适应练习。样本少时，正确率还不能说明已经掌握。',
        'Only tagged adaptive exercises count. Accuracy over a few attempts gives limited evidence of mastery.');
    const rows = Object.entries(entries).filter(([, c]) => c.answered)
      .sort(([, a], [, b]) => a.correct / a.answered - b.correct / b.answered || b.answered - a.answered);
    if (!rows.length) {
      chart.append(el('p', label('这一项还没有答题记录。完成练习后会在这里显示。', 'No attempts here yet. Complete a practice exercise to see your results.'), 'study-empty'));
      return;
    }
    const list = el('ul');
    for (const [id, c] of rows) {
      const row = el('li');
      const name = namesByType[type].get(id) ?? id;
      if (type === 'trait' && terms.has(id)) {
        const link = el('a', name + ' ↗');
        link.href = '#/morphology?trait=' + encodeURIComponent(id);
        row.append(link);
      } else row.append(el('span', name));
      const bar = el('div', '', 'study-bar');
      bar.setAttribute('aria-hidden', 'true');
      const ink = el('span');
      ink.style.width = rate(c);
      bar.append(ink);
      row.append(bar, el('b', rate(c)), el('span', tally(c), 'muted'));
      list.append(row);
    }
    chart.append(list);
  }
  select.addEventListener('change', draw);
  breakdown.append(top, explanation, chart);
  draw();
  page.append(breakdown);

  const evidence=evidenceReview();
  if(evidence.length){
    const section=el('section','','study-results');
    section.append(el('h2',label('观察证据复盘','Evidence review')),
      el('p',label('错答按作答次数统计。遗漏只计最近一次未认出已标注结构的题目。',
      'Misses count attempts. Overlooked marks count tasks whose latest answer missed a verified structure.')));
    const list=el('ul');
    for(const [id,v] of evidence){
      const row=el('li'), term=el('a',terms.get(id)??id);
      term.href='#/morphology?trait='+encodeURIComponent(id);
      row.append(term,' · '+label('错答 ','Misses ')+v.misses+' / '+v.attempts+' · '+
        label('遗漏 ','Overlooked ')+v.overlooked+' · '+label('待复习 ','To review ')+v.unresolved);
      list.append(row);
    }
    section.append(list);page.append(section);
  }
  const weak=[...conceptEvidence()].filter(([,topic])=>topic.errors.size)
    .sort(([,a],[,b])=>a.solved/a.tasks-b.solved/b.tasks);
  if(weak.length){
    const focus=el('section','','study-results');
    focus.append(el('h2',label('待复核的知识点','Concepts to revisit')),
      el('p',label('按不同题目的末次作答统计。复习同一题不会增加题数。','Latest response per distinct task. Repeating a task never adds another item.'),'muted'));
    const list=el('ul');
    for(const [trait,topic] of weak){
      const row=el('li');
      const term=el('a',terms.get(trait)??trait);
      if(terms.has(trait))term.href='#/morphology?trait='+encodeURIComponent(trait);
      row.append(term,' · '+topic.solved+' / '+topic.tasks+' · '+
        [...topic.errors].map(mode=>modes.get(mode)??mode).join(' / '));
      list.append(row);
    }
    focus.append(list);page.append(focus);
  }
  const how = el('details', '', 'study-method');
  const intervals = REVIEW_DAYS.join(' / ');
  how.append(el('summary', label('如何安排下一题', 'How the next exercise is chosen')),
    el('p', label('练习题随机抽取，每题起始权重为 1。未见图加 1，上次答错加 4，答对后到期加 2。再加该目、特征和易混组错误率分别乘以 2、3 和 5。同一知识点有错题时，未做过的新图题加 3。已答对至少两道不同题且无待纠正错误时，新图推理、比较或盲检索加 2。',
      'Training uses a weighted draw. Start at 1, add 1 for unseen photos and add 4 for a miss or 2 for a scheduled review. Add the error fractions for order, trait and group multiplied by 2, 3 and 5 respectively. For a new task with unseen photos, add 3 if the concept has unresolved errors, or 2 for reasoning, comparison or blind keys after success on at least two distinct tasks with no current errors.')),
    el('p', label('错题立即进入回顾。连续答对同一题后，间隔依次为 ' + intervals + ' 天，之后保持 30 天。再次答错会重新开始。可选时会避开上一题和同一观察记录。',
      'Misses enter review immediately. Successive correct answers schedule the same item after ' + intervals + ' days, then every 30 days. A miss resets the interval. When possible, the previous item and observation are skipped.')),
    el('p', label('新图验证仅用预留题，排除本机已显示的照片及同一观察记录中的其他照片。旧存档只能从已答题和收藏恢复已见记录，无法追溯此前所有浏览。清除或更换设备也会影响判定。',
      'Transfer uses held-out items and excludes displayed photos and other views from the same observation. Older saves can only recover exposure from answers and favorites. Clearing records or changing devices affects this check.')));
  page.append(how);

  const data = el('section', '', 'study-backup');
  data.append(el('h2', label('本地备份', 'Local backup')),
    el('p', label('包含练习配置、最近练习、答题、回顾时间、已见记录和 ' + summary.favorites + ' 张收藏。导入会替换本机记录。文件只在此浏览器读取。',
      'Includes presets, recent sessions, answers, review dates, seen records and ' + summary.favorites + ' favorites. Import replaces local records. The file is read only in this browser.'), 'muted'));
  const toolbar = el('div', '', 'study-tools');
  const notice = el('p', '', 'study-notice');
  notice.tabIndex = -1;
  notice.setAttribute('role', 'status');
  function message(text: string) {
    notice.textContent = text;
    notice.focus();
  }
  function refreshed(text: string) {
    renderProgress(root);
    const result = root.querySelector<HTMLElement>('.study-notice')!;
    result.textContent = text;
    result.focus();
  }
  function action(name: string, id: string) {
    const b = el('button', name, 'btn');
    b.type = 'button';
    b.dataset.study = id;
    toolbar.append(b);
    return b;
  }
  action(label('导出 JSON', 'Export JSON'), 'export').onclick = () => {
    const a = el('a');
    let backup:string;
    try { backup=exportLearning(); }
    catch { message(label('备份超出限制或无法读取练习记录，未导出。','Backup too large or session records unreadable. Export cancelled.'));return; }
    a.href = URL.createObjectURL(new Blob([backup], { type: 'application/json' }));
    if(partialJournalBackup())message(label('本机练习记录暂时无法读取。备份仅含可读取的内容。','Saved sessions are unreadable. Only accessible data is included.'));
    a.download = (partialJournalBackup()?'entomarium-partial-':'entomarium-') + new Date().toISOString().slice(0, 10) + '.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 30_000);
  };
  const file = el('input');
  file.type = 'file';
  file.accept = '.json,application/json';
  file.hidden = true;
  const restore = action(label('导入备份', 'Import backup'), 'import');
  restore.onclick = () => file.click();
  const failed = label('写入失败。请检查浏览器的存储权限或可用空间。', 'Could not save changes. Check storage permissions and available space.');
  file.onchange = async () => {
    const selected = file.files?.[0];
    file.value = '';
    if (!selected) return;
    if (selected.size > MAX_BACKUP_BYTES) {
      message(label('备份超过 2 MiB，已取消导入。', 'The backup exceeds 2 MiB. Import cancelled.'));
      return;
    }
    restore.disabled = true;
    try {
      const text = await selected.text();
      const preview = previewImport(text);
      if (!page.isConnected) return;
      if (!window.confirm(label('用备份中的 ' + preview.answered + ' 次答题和 ' + preview.favorites + ' 张收藏替换本机记录？若备份含练习配置和历史，也将同时替换。',
        'Replace local records with ' + preview.answered + ' attempts and ' + preview.favorites + ' favorites from this backup? Included presets and session history will also replace local ones.'))) return;
      try { importLearning(text); }
      catch { message(failed); return; }
      refreshed(label('已恢复进度和收藏。', 'Progress and favorites restored.'));
    } catch {
      message(label('备份内容或版本无效，本机记录未改变。', 'Invalid backup or version. Local records are unchanged.'));
    } finally { restore.disabled = false; }
  };
  action(label('清除记录与收藏', 'Clear records and favorites'), 'clear').onclick = () => {
    if (!window.confirm(label('清除此浏览器的所有答题、回顾、已见记录和收藏？清除后只能从备份恢复。',
      'Clear all answers, reviews, seen records and favorites in this browser? Recovery requires a backup.'))) return;
    try { clearLearning(); }
    catch { message(failed); return; }
    refreshed(label('本机记录与收藏已清除。', 'Local records and favorites cleared.'));
  };
  data.append(toolbar, file, notice);
  page.append(data);
  root.replaceChildren(page);
}

