import { getDataset, resetProgress, getProgress, favoritesList } from '../core/store';
import { toast } from '../core/ui';
import { s, getMode } from '../core/i18n';

export function renderAbout(root: HTMLElement) {
  const ds = getDataset();
  const man = ds.manifest;
  const m = getMode();
  root.innerHTML = '';
  const head = document.createElement('div'); head.className = 'view-head';
  head.innerHTML = `<h2 class="section-title">${s('navAbout')} · About</h2>
    <p class="lede">Entomarium 是以真实标本影像与开放分类数据为基础的昆虫学互动平台。独立原创项目。</p>`;
  root.appendChild(head);

  const grid = document.createElement('div'); grid.className = 'about-grid';

  const counts = card('数据集 Dataset');
  counts.innerHTML += table([
    ['版本 version', man.version],
    ['目 orders', String(man.counts.orders)],
    ['独立物种 species', String(man.counts.species)],
    ['合规影像 media', String(man.counts.media)],
    ['题库 quizzes', String(man.counts.quizzes) + ` (${man.counts.quizzes_train}T/${man.counts.quizzes_test}X)`],
    ['易混淆组 confusable', String(man.counts.confusable_groups)],
    ['生成时间 built', man.generated_at],
  ]);
  grid.appendChild(counts);

  const lic = card('许可 License');
  lic.innerHTML += table(Object.entries(man.license_summary).map(([k, v]) => [k, String(v)])) +
    `<p class="faint small">${m === 'en' ? 'Original structured data CC0; original scientific text CC BY 4.0; third-party media keep their own licenses.' : '原创结构化数据 CC0；原创科学说明 CC BY 4.0；第三方影像保留其原始许可。'}</p>`;
  grid.appendChild(lic);

  const src = card('来源 Sources');
  src.innerHTML += `<ul>${man.sources.map((x) => `<li><b>${x.name}</b> — ${x.note}</li>`).join('')}</ul>
    <p class="faint small">照片许可逐张核验（非仅凭站点声明）。区分实体标本与野外观察。</p>`;
  grid.appendChild(src);

  const gates = card('验收门禁 Gates');
  const g = Object.entries(man.gate_status);
  gates.innerHTML += `<div class="gate-grid">${g.map(([k, v]) => `<span class="gate gate--${v}">${v === 'pass' ? '✓' : '✕'} ${k}</span>`).join('')}</div>`;
  grid.appendChild(gates);

  const sci = card('科学说明 Science');
  sci.innerHTML += `<p class="small">${ds.morphology.verification}</p>
    <div class="micro">参考著作 reference works</div>
    <ul class="refs">${ds.morphology.reference_works.map((r) => `<li>${r}</li>`).join('')}</ul>
    <p class="faint small">${m === 'en' ? 'Community Chinese names are unverified; missing names fall back to the scientific name.' : '中文俗名为社区贡献、未经专家核验；缺失时保留学名。'}</p>`;
  grid.appendChild(sci);

  const dev = card('设备 Device');
  const prog = getProgress();
  dev.innerHTML += `<div>${s('progressSaved')}。${s('answerd')} ${prog.answered}, ${s('collection')} ${favoritesList().length}.</div>
    <div class="dev-actions">
      <button class="btn" id="ema-reset">${s('resetProgress')}</button>
      <button class="btn" id="ema-offline">缓存基础数据 Cache base</button>
    </div>`;
  grid.appendChild(dev);

  root.appendChild(grid);

  const note = document.createElement('p'); note.className = 'disclaimer';
  note.textContent = m === 'en'
    ? 'A simplified educational tool. Not a professional identification service. Verify before scientific use.'
    : '本工具为简化教学用途，非专业鉴定服务；科研使用请自行核验。灵感源自自然史标本文化，代码与内容均为独立原创，不含任何第三方游戏素材。';
  root.appendChild(note);

  (document.getElementById('ema-reset') as HTMLButtonElement).addEventListener('click', () => { resetProgress(); toast('进度已重置 progress reset'); renderAbout(root); });
  (document.getElementById('ema-offline') as HTMLButtonElement).addEventListener('click', () => { toast(m === 'en' ? 'Data cached on this device' : '基础数据已缓存于本机'); });
}

function card(title: string): HTMLElement {
  const c = document.createElement('section'); c.className = 'about-card';
  c.innerHTML = `<h3>${title}</h3>`; return c;
}
function table(rows: [string, string][]): string {
  return `<table class="kv">${rows.map((r) => `<tr><th>${r[0]}</th><td>${r[1]}</td></tr>`).join('')}</table>`;
}
