import { matrixPanel } from './diagnosis';
import { scientiaPanel } from './scientia';
import { getDataset, getMedia, mediaByOrder } from '../core/store';
import { s, orderLabel, t } from '../core/i18n';
import { adultKeyApplicable, candidates, type Answer } from '../core/key';
import { createImageViewer } from '../components/imageView';

const tr = (zh: string, en: string) => t({ 'zh-CN': zh, en });
function node<K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, text = '') {
  const el = document.createElement(tag);
  el.className = cls;
  el.textContent = text;
  return el;
}

let active = '';
let trail: Answer[] = [];
let sequence: string[] = [];
export function renderDichotomy(root: HTMLElement) {
  if (active !== location.hash) { active = location.hash; trail = []; sequence = []; }
  const {atlas, orders} = getDataset();
  const key = atlas.key.slice();
  if (sequence.length) key.sort((a,b)=>sequence.indexOf(a.id)-sequence.indexOf(b.id));
  const specimen = getMedia(new URLSearchParams(location.hash.split('?')[1]).get('media') || '');
  const labels: Record<Answer, string> = {yes:tr('是','Yes'), no:tr('否','No'),
    unknown:tr('不确定','Unsure'), hidden:tr('无法观察','Hidden')};
  root.append(node('h2','section-title',s('navKey')),node('p','lede',
    tr('可从照片或可见结构开始。下方的传统检索表只比较 12 个目的典型成虫。跳过看不清的结构，单项冲突不能排除整个目。','Start with a photo or visible features. The traditional key below compares typical adults of 12 orders. Skip hidden structures. A conflict cannot exclude a whole order.')));
  const layout = node('div',specimen ? 'key-layout' : 'key-text');
  root.append(scientiaPanel(specimen));
  if (specimen) layout.append(createImageViewer(specimen, {showFull:true}));
  if (specimen && !adultKeyApplicable(specimen)) {
    layout.append(node('p','key-stage',tr('这张图的材料不适用于成虫检索。','The adult key does not apply to this material.')));
    root.append(layout);
    return;
  }
  const families = node('a','btn key-family',tr('在八个目内比较成虫科别','Compare families within eight orders')+' →');
  families.href = '#/family';
  root.append(families, matrixPanel(specimen));
  const stage = node('section','key-stage');
  const results = node('section','key-result');
  const history = node('ol','key-trail');
  layout.append(stage);
  root.append(layout, results, history);
  function draw(focus = true) {
    const result = candidates(key,trail);
    stage.replaceChildren();
    results.replaceChildren();
    history.replaceChildren();
    const controls = node('div','key-controls');
    const title = node('h3','key-q');
    title.tabIndex = -1;
    const step = key[trail.length];
    if (step) {
      const trait = atlas.traits.find(v => v.id === step.trait_id)!;
      const picker=node('select','key-picker');
      const prompt=tr('从可见特征开始','Start with a visible character');
      picker.setAttribute('aria-label',prompt);
      for(const choice of key.slice(trail.length)){
        const term=atlas.traits.find(v=>v.id===choice.trait_id)!;
        picker.add(new Option(t(term.name),choice.id));
      }
      picker.onchange=()=>{
        const index=key.findIndex(d=>d.id===picker.value);
        key.splice(trail.length,0,...key.splice(index,1));
        sequence=key.map(d=>d.id);
        draw();
      };
      const label=node('label','key-entry',prompt+' ');
      label.append(picker);
      stage.append(label);
      title.textContent = t(step.question);
      stage.append(node('p','micro',String(trail.length+1).padStart(2,'0')+' / '+key.length),
        title, node('p','key-hint',t(step.hint)));
      const bound=specimen && atlas.hotspots.find(h=>h.media_id===specimen.media_id && h.trait_id===trait.id);
      if(bound){
        const inspect=node('a','',tr('查看本图定位','Inspect this marked structure')+' →');
        inspect.href='#/morphology?media='+encodeURIComponent(bound.media_id)+'&trait='+encodeURIComponent(trait.id);
        stage.append(inspect);
      }else if(specimen){
        stage.append(node('p','muted',tr('此图没有该特征的定位证据。看不清时选“无法观察”，不要据此排除。',
          'No verified mark for this character here. Choose Hidden if the view is obstructed.')));
      }
      const examples = node('details','key-details');
      examples.append(node('summary','',tr('例子与依据','Examples and evidence')),
        node('p','',t(trait.definition)), node('p','', '+  '+t(trait.positive)),
        node('p','', '−  '+t(trait.negative)),node('p','caveat',t(trait.limit)));
      for (const id of trait.sources) {
        const a = node('a','',atlas.sources[id].title);
        a.href = atlas.sources[id].url;
        a.rel = 'noopener noreferrer'; a.target = '_blank';
        examples.append(a);
      }
      const spot = atlas.hotspots.find(h=>h.trait_id===trait.id);
      const link = node('a','',tr('在工作台查看术语','Open term in workbench'));
      link.href = '#/morphology?trait='+encodeURIComponent(trait.id)+(spot?'&media='+encodeURIComponent(spot.media_id):'');
      examples.append(link);
      stage.append(examples);
      for (const a of Object.keys(labels) as Answer[]) {
        const b = node('button', 'btn '+(a === 'yes' ? 'btn--yes' : a === 'no' ? 'btn--no' : ''),labels[a]);
        b.dataset.answer = a;
        b.onclick=()=>{trail.push(a); draw();};
        controls.append(b);
      }
    } else {
      title.textContent = result.supported.length === 0 ? tr('没有充分依据','Insufficient evidence') :
        result.supported.length > 1 ? tr('多种形态符合，请复核','Multiple matches. Review the observations.') :
        tr('一个目级候选，仍需复核','One tentative order. Check other structures.');
      stage.append(title,node('p','lede',tr('这条路径不支持科、属或种级结论。','This path cannot establish family, genus or species.')));
    }
    if (trail.length) {
      const back = node('button','btn key-back','↶ '+s('back'));
      back.onclick=()=>{trail.pop();draw();};
      const reset = node('button','btn key-reset',tr('重新检索','Restart'));
      reset.onclick=()=>{trail=[];sequence=[];key.splice(0,key.length,...atlas.key);draw();};
      controls.append(back,reset);
    }
    stage.append(controls);
    function list(names: string[], heading: string, cls: string) {
      if (!names.length) return;
      const block = node('div',cls);
      block.append(node('p','micro',heading+' · '+names.length));
      for (const name of names) {
        const a = node('a','',orderLabel(name,orders.find(o=>o.name===name)!.zh));
        const sample = mediaByOrder(name).find(m=>atlas.hotspots.some(h=>h.media_id===m.media_id)) ?? mediaByOrder(name)[0];
        if (!sample) { block.append(node('span','muted',a.textContent || name)); continue; }
        a.href = '#/morphology?media='+encodeURIComponent(sample.media_id);
        block.append(a);
        if(cls==='key-supported' && getDataset().taxonomy.families.some(f=>f.order===name)) {
          const more=node('button','chip',tr('比较两科','Compare two families'));
          more.onclick=()=>{location.hash='#/family?order='+encodeURIComponent(name)};
          block.append(more);
        }
      }
      results.append(block);
    }
    list(result.supported,tr('有支持的候选目','Supported orders'),'key-supported');
    list(result.unresolved,tr('待观察','Unresolved'),'key-unresolved');
    const excluded=key.filter((_,i)=>trail[i]==='no');
    if(excluded.length) results.append(node('p','muted',tr('已排除的典型形态','Excluded reference forms')+' · '+
      excluded.map(d=>orderLabel(d.order,orders.find(o=>o.name===d.order)!.zh)).join(' / ')));
    trail.forEach((answer,i)=>{
      const item=node('li','trail-step');
      const revise=node('button','chip',String(i+1)+' · '+labels[answer]);
      revise.title=tr('重查此步','Revisit step');
      revise.onclick=()=>{trail.length=i;draw();};
      const detail=node('details','');
      detail.append(node('summary','',t(key[i].question)),node('p','muted',t(key[i].hint)));
      item.append(revise,detail);
      history.append(item);
    });
    if (focus) title.focus({preventScroll:true});
  }
  draw(false);
}
