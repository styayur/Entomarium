import { getDataset } from '../core/store';
import { s, orderLabel, getMode } from '../core/i18n';
import type { DichotomyNode } from '../core/types';

export function renderDichotomy(root: HTMLElement) {
  const ds = getDataset();
  const key = ds.morphology.dichotomy_key;
  root.innerHTML = '';
  const head = document.createElement('div'); head.className = 'view-head';
  head.innerHTML = `<h2 class="section-title">${s('navKey')} · Dichotomy</h2>
    <p class="lede">${getMode() === 'en' ? key.intro_en : key.intro_zh}</p>`;
  root.appendChild(head);

  const path: { nodeId: string; answer?: boolean }[] = [];
  const stage = document.createElement('div'); stage.className = 'key-stage'; root.appendChild(stage);
  const controls = document.createElement('div'); controls.className = 'key-controls'; root.appendChild(controls);

  function leafTarget(step: { nodeId: string; answer?: boolean }): string {
    const node = key.nodes[step.nodeId];
    if (!node || step.answer === undefined) return step.nodeId;
    return (step.answer ? node.yes : node.no).goto;
  }

  function draw() {
    controls.innerHTML = '';
    const target = path.length ? leafTarget(path[path.length - 1]) : key.start;
    if (target.startsWith('leaf_')) {
      const order = target.slice(5);
      const diag = ds.morphology.order_diag[order];
      stage.innerHTML = '';
      const res = document.createElement('div'); res.className = 'key-result';
      res.innerHTML = `<div class="micro">结论 result</div><h3>${orderLabel(order, diag?.zh || order)}</h3>
        ${diag ? `<ul class="feat-list">${(getMode() === 'en' ? diag.features_en : diag.features_zh).map((f) => `<li>${f}</li>`).join('')}</ul>
        <p class="caveat">${getMode() === 'en' ? diag.caveat_en : diag.caveat_zh}</p>` : ''}`;
      stage.appendChild(res);
      addBtn(controls, '再来一次 Restart', () => { path.length = 0; draw(); }, 'btn--primary');
    } else {
      const node: DichotomyNode | undefined = key.nodes[target] as DichotomyNode | undefined;
      if (!node) { stage.innerHTML = '<p class="muted">此路径在简化教学检索中未覆盖，请回退或查看标本馆。<br>This path is outside the simplified key — backtrack or browse the collection.</p>'; }
      else {
        stage.innerHTML = '';
        const q = document.createElement('div'); q.className = 'key-node';
        q.innerHTML = `<p class="key-q">${getMode() === 'en' ? node.en : node.zh}</p>
          <p class="key-hint"><span class="micro">观察 hint</span><br>${getMode() === 'en' ? node.hint_en : node.hint_zh}</p>`;
        stage.appendChild(q);
        const yes = () => { path.push({ nodeId: target, answer: true }); draw(); };
        const no = () => { path.push({ nodeId: target, answer: false }); draw(); };
        addBtn(controls, '是 Yes', yes, 'btn--yes');
        addBtn(controls, '否 No', no, 'btn--no');
      }
    }
    if (path.length) addBtn(controls, '↩ 回退 Back', () => { path.pop(); draw(); }, '');
    addBtn(controls, '⟲ 重来 Reset', () => { path.length = 0; draw(); }, '');
    renderTrail();
  }

  function renderTrail() {
    const trail = document.createElement('div'); trail.className = 'key-trail';
    trail.innerHTML = path.map((p) => {
      const node = key.nodes[p.nodeId];
      if (!node) return '';
      return `<span class="trail-step">${getMode() === 'en' ? node.en : node.zh} <b>${p.answer ? 'Yes' : 'No'}</b></span>`;
    }).join(' <span class="faint">›</span> ');
    stage.appendChild(trail);
  }

  function addBtn(host: HTMLElement, label: string, fn: () => void, cls: string) {
    const b = document.createElement('button'); b.className = 'btn ' + cls; b.textContent = label;
    b.addEventListener('click', fn); host.appendChild(b);
  }
  draw();
}
