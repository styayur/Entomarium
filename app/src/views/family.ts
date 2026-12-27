import { getDataset, getMedia } from '../core/store';
import { t, s, orderLabel } from '../core/i18n';
import { createImageViewer } from '../components/imageView';
import { credit } from './morphology';

function el<K extends keyof HTMLElementTagNameMap>(tag:K, value = '', cls = '') {
  const e = document.createElement(tag);
  e.className = cls; e.textContent = value; return e;
}
const tr = (zh:string,en:string)=>t({'zh-CN':zh,en});
export function renderFamily(root:HTMLElement) {
  const { taxonomy, orders } = getDataset();
  const title=el('h2',tr('成虫科级检索','Adult family key'),'section-title');
  const menu=el('nav','','family-menu');
  menu.setAttribute('aria-label',tr('选择目','Choose an order'));
  root.append(title,el('p',tr('先确定目，再比较两种代表型。其他科或形态例外不在本表范围内。','Start with a known order. Compare two adult forms only. Other families and exceptional forms lie outside this key.'),'lede'),menu);
  const genus=new URLSearchParams(location.hash.split('?')[1]).get('genus');
  for(const pair of taxonomy.genera||[]){
    const a=el('a',tr('属级对照','Genus pair')+' · '+pair.family);
    a.href='#/family?genus='+pair.family;root.append(a);
    if(genus!==pair.family)continue;
    title.textContent=tr('属级代表型检索','Genus reference key');
    root.querySelector('.lede')!.textContent=tr('在已知科内，比较两张图的特征。','Within the known family, compare the two photographed forms.');
    const panel=el('div','','family-choice'),out=el('section','','family-outcome');
    out.setAttribute('role','status');out.tabIndex=-1;
    for(const arm of [pair.left,pair.right]){
      const m=getMedia(arm.media_id),pane=el('section');
      if(m){
        pane.append(createImageViewer(m,{showFull:true}),credit(m));
        const pick=el('button',tr('符合此型','Matches this form'),'btn');
        pick.onclick=()=>{
          const link=el('a',arm.genus+' · '+arm.species+' →');
          link.href='#/study?media='+encodeURIComponent(arm.media_id);
          out.replaceChildren(link,el('p',t(pair.limit)));out.focus();
        };
        pane.append(el('p',t(arm.features)),pick);
      }else pane.append(el('p',tr('照片未缓存','View unavailable offline')));
      panel.append(pane);
    }
    const unsure=el('button',tr('无法判断，保留科级','Uncertain · retain family'),'btn');
    unsure.onclick=()=>{out.replaceChildren(el('strong',pair.family));out.focus();};
    root.append(el('p',t(pair.limit),'family-limit'),panel,unsure,out);
    for(const ref of pair.sources){const a=el('a',ref.title);a.href=ref.url;root.append(el('br'),a);}
  }
  const selected=new URLSearchParams(location.hash.split('?')[1]).get('order');
  const key=genus ? undefined : selected ? taxonomy.families.find(f=>f.order===selected) : taxonomy.families[0];
  for(const f of taxonomy.families) {
    const a=el('a',orderLabel(f.order,orders.find(o=>o.name===f.order)!.zh),'chip');
    a.href='#/family?order='+encodeURIComponent(f.order);
    if(f===key) a.setAttribute('aria-current','page');
    menu.append(a);
  }
  const back=el('a','← '+s('navKey'),'btn');
  back.href='#/key';
  if(genus){root.append(back);return;}
  if(!key) {
    root.append(el('p',tr('该目没有经过核验的科级分支。','No verified family branch for this order.'),'family-limit'),back);
    return;
  }
  const block=el('div','','family-choice');
  const options=el('div','','family-actions');
  const outcome=el('div','','family-outcome');
  outcome.tabIndex=-1;
  outcome.setAttribute('role','status');
  function choose(side:'left'|'right'|null) {
    if(!key) return;
    outcome.replaceChildren();
    const answer=side && key[side];
    if(answer) {
      const taxon=taxonomy.nodes.find(n=>n.rank==='family' && n.name===answer.family)!;
      const link=el('a',answer.family+' →');
      link.href='#/tree?taxon='+encodeURIComponent(taxon.id);
      outcome.append(el('p',tr('仅在这两个代表型内暂列为候选。其他科仍有可能，请复查其余结构。','Tentative match within this pair. Other families remain possible. Check additional structures.')),link,el('p',t(answer.features)));
    } else {
      outcome.append(el('strong',key.order),el('p',tr('信息不足，停在目级。两种形态都不能排除，也可能属于其他科。','Retain the order. Both forms and other families remain possible.')));
    }
    const undo=el('button','↶ '+s('back'),'btn');
    undo.onclick=()=>{outcome.replaceChildren();block.hidden=options.hidden=false;block.querySelector('button')?.focus()};
    outcome.append(undo);
    block.hidden=options.hidden=true;
    outcome.focus();
  }
  for(const side of ['left','right'] as const) {
    const ref=key[side];
    const pane=el('section');
    const media=getMedia(ref.media_id);
    if(media) {
      pane.append(createImageViewer(media,{showFull:true}),credit(media));
      const inspect=el('a',tr('观察原图','Examine photo')+' →');
      inspect.href='#/morphology?media='+encodeURIComponent(ref.media_id);
      pane.append(inspect);
    } else pane.append(el('p',tr('参考图未在本机保存。','Reference image unavailable offline.')));
    const chooseRef=el('button',side==='left'?tr('符合描述 A','Matches A'):tr('符合描述 B','Matches B'),'btn btn--primary');
    chooseRef.dataset.arm=side;
    chooseRef.onclick=()=>choose(side);
    pane.append(el('p',t(ref.features)),chooseRef);
    block.append(pane);
  }
  for(const label of [tr('无法观察','Hidden'),tr('不确定或两者均不符合','Unsure or neither')]){
    const button=el('button',label,'btn');button.onclick=()=>choose(null);options.append(button);
  }
  const refs=el('details');
  refs.append(el('summary',tr('检索依据','References')));
  for(const ref of key.sources) {
    const a=el('a',ref.title);
    a.href=ref.url;a.target='_blank';a.rel='noopener noreferrer';
    const row=el('p');row.append(a);refs.append(row);
  }
  root.append(el('p',t(key.limit),'family-limit'),outcome,block,options,refs,back);
}
