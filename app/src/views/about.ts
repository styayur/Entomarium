import { getDataset, resetProgress, getProgress, favoritesList } from '../core/store';
import { toast } from '../core/ui';
import { s, getMode } from '../core/i18n';

export function renderAbout(root: HTMLElement) {
  const ds = getDataset();
  const man = ds.manifest;
  const m = getMode();
  root.innerHTML = '';
  const head = document.createElement('div'); head.className = 'view-head';
  head.innerHTML = `<h2 class="section-title">${s('navAbout')}</h2>
    <p class="lede">${m === 'en' ? 'Explore real insect observations and the evidence behind them.' : '通过真实昆虫影像，了解标本背后的观察证据。'}</p>`;
  root.appendChild(head);

  const grid = document.createElement('div'); grid.className = 'about-grid';

  const counts = card('数据集 Dataset');
  counts.innerHTML += table([
    ['版本 version', man.version],
    ['目 orders', String(man.counts.orders)],
    ['独立物种 species', String(man.counts.species)],
    ['合规影像 media', String(man.counts.media)],
    ['术语 terms', String(ds.atlas.traits.length)],
    ['局部标注 hotspots', String(ds.atlas.hotspots.length)],
    ['题库 quizzes', String(man.counts.quizzes) + ` (${man.counts.quizzes_train}T/${man.counts.quizzes_test}X)`],
    ['易混淆组 confusable', String(man.counts.confusable_groups)],
    ['生成时间 built', man.generated_at],
  ]);
  const api=document.createElement('a');
  api.href=import.meta.env.BASE_URL+'api/v1/index.json';
  api.textContent=m==='en'?'Open data · v1':'开放数据 · v1';
  counts.append(api);
  grid.appendChild(counts);

  const lic = card('许可 License');
  lic.innerHTML += table(Object.entries(man.license_summary).map(([k, v]) => [k, String(v)])) +
    `<p class="faint small">${m === 'en' ? 'Original structured data CC0; original scientific text CC BY 4.0; third-party media keep their own licenses.' : '原创结构化数据 CC0；原创科学说明 CC BY 4.0；第三方影像保留其原始许可。'}</p>`;
  grid.appendChild(lic);

  const src = card('来源 Sources');
  src.innerHTML += `<ul>${man.sources.map((x) => `<li><b>${x.name}</b> — ${x.note}</li>`).join('')}</ul>
    <p class="faint small">照片许可逐张核验（非仅凭站点声明）。区分实体标本与野外观察。</p>`;
  grid.appendChild(src);

  const gates = card('数据验收 Dataset checks');
  const g = Object.entries(man.gate_status);
  gates.innerHTML += `<div class="gate-grid">${g.map(([k, v]) => `<span class="gate gate--${v}">${v === 'pass' ? '✓' : '✕'} ${k}</span>`).join('')}</div>`;
  if (man.version === '0.20.0') {
    const limits = document.createElement('p');
    limits.className = 'small';
    limits.textContent = m === 'en'
      ? 'Three identification criteria were waived for this release. The key correctly answered 1 of 160 historical cases at order level. It offered no family identification in 49 independent cases, so family precision is unknown. '
      : '本版豁免三项鉴定门禁。历史 160 例中仅 1 例正确实答到目。独立 49 例均未实答到科，科级条件正确率无法计算。';
    const evidence = document.createElement('a');
    evidence.href = 'https://github.com/styayur/Entomarium/blob/v0.20.0/docs/audit/scientia/prospective/gates.json';
    evidence.textContent = m === 'en' ? 'View all 28 criteria' : '查看全部 28 项结果';
    limits.append(evidence);
    gates.append(limits);
  }
  grid.appendChild(gates);

  const sci = card('科学说明 Science');
  sci.innerHTML += `<p class="small">${ds.morphology.verification}</p>
    <div class="micro">参考著作 reference works</div>
    <ul class="refs">${ds.morphology.reference_works.map((r) => `<li>${r}</li>`).join('')}</ul>
    <p class="faint small">${m === 'en' ? 'Community names await review. The tree lists sourced Chinese names separately by region. Where unavailable, we use the scientific name.' : '社区名尚待核验。分类树另列注明出处与地区的中文用名，缺名时显示学名。'}</p>`;
  grid.appendChild(sci);

  const dev = card('设备 Device');
  const prog = getProgress();
  const saved = document.createElement('div');
  saved.textContent = `${s('progressSaved')}。${s('answerd')} ${prog.answered}, ${s('collection')} ${favoritesList().length}.`;
  dev.appendChild(saved);
  dev.insertAdjacentHTML('beforeend', `<div class="dev-actions">
      <button class="btn" id="ema-reset">${s('resetProgress')}</button>
      <button class="btn" id="ema-offline">检查离线缓存 Check cache</button>
    </div>`);
  grid.appendChild(dev);

  root.appendChild(grid);

  const note = document.createElement('p'); note.className = 'disclaimer';
  note.textContent = m === 'en'
    ? 'This educational collection links to open records and literature. Automated checks and AI reviews cover different aspects of the evidence. The collection has no comprehensive human entomologist certification. Suggested identifications apply only to the forms and stages shown. '
    : '本馆用于开放科学教育与辅助鉴定，可追溯至开放观察和文献。科学内容经过程序检查与 AI 辅助复核，尚未获得全面的人类昆虫学专家认证。候选结论只适用于注明的类群和虫态，证据不足时请保留疑问。';
  const feedback=document.createElement('a');
  feedback.href='https://github.com/styayur/Entomarium/issues/new?title=Scientific%20correction%20';
  feedback.textContent=m==='en'?'Report a correction with the record ID and source':'提交科学纠错（请附记录编号和依据）';
  note.append(feedback);
  root.appendChild(note);

  (document.getElementById('ema-reset') as HTMLButtonElement).addEventListener('click', () => { resetProgress(); toast('进度已重置 progress reset'); renderAbout(root); });
  document.getElementById('ema-offline')!.addEventListener('click', async () => {
    const ready = 'caches' in window && await caches.match(import.meta.env.BASE_URL+'data/atlas.json');
    toast(ready ? (m==='en'?'Basic data cached':'基础数据已缓存') : (m==='en'?'Offline cache unavailable':'离线缓存未就绪'));
  });
}

function card(title: string): HTMLElement {
  const c = document.createElement('section'); c.className = 'about-card';
  c.innerHTML = `<h3>${title}</h3>`; return c;
}
function table(rows: [string, string][]): string {
  return `<table class="kv">${rows.map((r) => `<tr><th>${r[0]}</th><td>${r[1]}</td></tr>`).join('')}</table>`;
}
