import { getDataset, getMedia } from '../core/store';
import { t, getMode } from '../core/i18n';
import { tr } from '../core/session';
import { topology } from '../core/phylogeny';
import { assetUrl } from '../components/imageView';
import { credit } from './morphology';
import '../styles/phylogeny.css';

const enc=encodeURIComponent;
function el<K extends keyof HTMLElementTagNameMap>(tag:K,text='',cls=''){
  const node=document.createElement(tag);node.textContent=text;node.className=cls;return node;
}
function button(label:string,run:()=>void,cls=''){
  const b=el('button',label,cls);b.type='button';b.onclick=run;return b;
}
function link(label:string,url:string){
  const a=el('a',label);a.href=url;
  if(url.startsWith('https:')){a.rel='noopener noreferrer';a.target='_blank';}
  return a;
}

export function renderPhylogeny(root:HTMLElement){
  const ds=getDataset(),model=ds.taxonomy.phylogeny;
  const params=new URLSearchParams(location.hash.split('?')[1]);
  let tree=topology(ds.taxonomy,params.get('hypothesis')||'');
  const page=el('article','','evolution'),head=el('header','','learn-head');
  const scheme=el('select'),browser=el('div','','evo-browser'),panel=el('section','','evo-detail');
  const layout=el('div','','evo-layout'),search=el('input'),outline=el('div','','evo-outline');
  const zh=getMode()!=='en';
  const name=(key:string)=>{
    const local=tree.tips.get(key)?.zh||tree.internal.get(key)?.zh;
    return (zh&&local?local+' · ':'')+key;
  };
  const orderNames=[...tree.tips.keys()].sort();
  function choice(id:string,value:string){
    const s=el('select');s.name=id;
    s.setAttribute('aria-label',tr('比较目 ','Compare order ')+id);
    for(const key of orderNames)s.add(new Option(name(key),key));
    const initial=params.get(id)||'';
    s.value=tree.tips.has(initial)?initial:value;
    return s;
  }
  const left=choice('A','Ephemeroptera'),right=choice('B','Odonata');
  if(left.value===right.value)right.value=orderNames.find(n=>n!==left.value)!;
  const ancestor=()=>tree.common(left.value,right.value)!;
  let selected=params.get('branch')||ancestor();
  if(!tree.paths.has(selected))selected=ancestor();
  const opened=new Set(['Dicondylia','Pterygota','Neoptera','Eumetabola','Holometabola']);
  const example=el('select');
  const table=el('section','','evo-case');
  const grades:Record<string,string>={
    partial:tr('局部未展开','Partially resolved'),synthesis:tr('文献综合','Synthesis'),
    favoured:tr('近期综合研究支持','Favoured by recent synthesis'),
    alternative:tr('替代假说','Alternative hypothesis'),
  };
  function references(ids:string[]){
    const d=el('details','','evo-refs');d.append(el('summary',tr('证据与出处','Evidence and sources')));
    for(const id of new Set(ids)){
      const source=model.sources[id],p=el('p');
      p.append(link(source.title,source.url),' · ',source.section);d.append(p);
    }
    return d;
  }
  function saveLocation(){
    const p=new URLSearchParams({hypothesis:tree.hypothesis.id,branch:selected,A:left.value,B:right.value,example:example.value});
    history.replaceState(null,'','#/phylogeny?'+p);
  }
  function reveal(...keys:string[]){
    for(const key of keys)tree.paths.get(key)?.forEach(v=>opened.add(v));
  }
  function refresh(focus=false){
    drawTree();describe();saveLocation();
    if(focus){
      const active=outline.querySelector<HTMLElement>('[aria-current=true]');
      if(active)outline.scrollTop+=active.getBoundingClientRect().top-outline.getBoundingClientRect().top-68;
    }
  }
  function compare(changed:HTMLSelectElement){
    if(left.value===right.value){
      const other=changed===left?right:left;
      other.value=orderNames.find(n=>n!==changed.value)!;
    }
    search.value='';selected=ancestor();reveal(left.value,right.value);refresh(true);
  }
  function drawTree(){
    const query=search.value.trim().toLowerCase();
    const results=new Set<string>();
    for(const [id,route] of tree.paths){
      if(name(id).toLowerCase().includes(query))route.forEach(k=>results.add(k));
    }
    const highlighted=new Set([...(tree.paths.get(left.value)||[]),...(tree.paths.get(right.value)||[])]);
    function branch(id:string):HTMLLIElement{
      const li=el('li'),line=el('div','','evo-row'),kids=tree.children(id);
      const expanded=!!query||opened.has(id);
      if(highlighted.has(id))li.classList.add('connected');
      if(kids.length){
        const toggle=button(expanded?'−':'+',()=>{
          if(expanded)opened.delete(id);else opened.add(id);
          search.value='';drawTree();
          outline.querySelector<HTMLElement>('[data-expand="'+id+'"]')?.focus({preventScroll:true});
        },'evo-toggle');
        toggle.dataset.expand=id;
        toggle.setAttribute('aria-expanded',String(expanded));
        toggle.setAttribute('aria-label',(expanded?tr('折叠 ','Collapse '):tr('展开 ','Expand '))+name(id));
        line.append(toggle);
      }
      const pick=button(name(id),()=>{
        selected=id;
        if(!kids.length&&id!==right.value)left.value=id;
        refresh();
        const target=outline.querySelector<HTMLElement>('[aria-current=true]');
        target?.focus({preventScroll:true});
        if(matchMedia('(max-width: 780px)').matches)panel.scrollIntoView({block:'start'});
      },'evo-node');
      pick.dataset.branch=id;
      if(id===selected)pick.setAttribute('aria-current','true');
      if(id===left.value||id===right.value)pick.append(el('small',id===left.value?' A':' B'));
      line.append(pick);li.append(line);
      if(expanded&&kids.length){
        const ul=el('ul');
        for(const child of kids)if(results.has(child))ul.append(branch(child));
        if(ul.childElementCount)li.append(ul);
      }
      return li;
    }
    const list=el('ul');list.append(branch(model.root));
    const scroll=outline.scrollTop;
    outline.replaceChildren(results.size?list:el('p',tr('未找到对应类群。','No matching lineage.')));
    outline.scrollTop=query?0:scroll;
  }
  function photos(orders:string[],ids:string[]=[]){
    const photos=el('div','','evo-photos');
    for(const [i,order] of orders.entries()){
      const fixed=ids[i]?getMedia(ids[i]):undefined;
      const m=fixed||ds.media.find(v=>v.order===order&&v.adult_key)||ds.media.find(v=>v.order===order);
      const fig=el('figure'),cap=el('figcaption');
      if(m){
        const a=link('','#/study?media='+enc(m.media_id)),img=el('img');
        img.alt=m.species||order;img.src=assetUrl(m.files.thumb_webp);img.loading='lazy';
        a.append(img);fig.append(a);cap.append(el('i',m.species||order),credit(m));
      }else cap.append(el('span',tr('无缓存图片','No cached view')));
      const taxon=tree.tips.get(order)!;
      cap.append(link(name(order)+' →','#/tree?taxon='+enc(taxon.id)));fig.append(cap);photos.append(fig);
    }
    return photos;
  }
  function describe(){
    const clade=tree.internal.get(selected);
    const common=ancestor(), orders=[left.value,right.value];
    const compareLine=el('div','','evo-picks');
    compareLine.append(left,' × ',right);
    const shared=el('p','','evo-mrca');
    shared.setAttribute('aria-live','polite');
    shared.append(tr('图上最近共同节点','Closest shared node')+' · ',
      button(name(common),()=>{selected=common;reveal(common);refresh(true);},'evo-jump'));
    const note=el('div','','evo-note');
    const b=clade??tree.internal.get(tree.paths.get(selected)!.at(-2)!)!;
    note.append(el('h2',name(b.id)),el('small',grades[b.grade]),el('p',t(b.summary)));
    const related=tree.members.get(b.id)!;
    const trace=el('details');trace.append(el('summary',tr('后代类群','Descendant orders')+' · '+related.length),el('p',related.map(name).join(' · ')));
    note.append(trace,references([...b.sources,...tree.internal.get(common)!.sources,...tree.hypothesis.sources]));
    const actions=el('div','','evo-links');
    const m=ds.media.find(v=>v.order===left.value);
    if(m)actions.append(link(tr('知识网络','Evidence network')+' →','#/study?media='+enc(m.media_id)+'&node='+enc('evidence:clade:'+b.id)));
    actions.append(link(tr('限定本支练习','Practise this clade')+' →','#/practice?kind=custom&topic=phylogeny&branch='+b.id+'&hypothesis='+tree.hypothesis.id));
    if(clade&&clade.id!==common){
      const sample=tree.children(clade.id).map(k=>tree.members.get(k)![0]);
      actions.append(button(tr('比较两支代表','Compare representatives'),()=>{
        left.value=sample[0];right.value=sample[1];compare(left);
      },'evo-jump'));
    }
    panel.replaceChildren(compareLine,shared,photos(orders),note,actions);
  }
  function compareTraits(){
    const item=model.comparisons.find(c=>c.id===example.value)!;
    const words=el('div');
    const fixed:Record<string,string[]>={forelegs:['med:777852712','med:777423970'],wings:['med:777983242','med:777923207']};
    const terms=el('div','','evo-links');
    for(const id of item.traits){
      const trait=ds.atlas.traits.find(v=>v.id===id)!;
      terms.append(link(t(trait.name)+' →','#/morphology?trait='+enc(id)));
    }
    words.append(el('p',t(item.summary)),el('small',tr('代表图仅供定位类群，结构可见性以标注为准。','Representative views illustrate taxa. Check marks before inferring visible anatomy.')),
      terms,references(item.sources),button(tr('在树中比较','Compare in tree')+' ↑',()=>{
        [left.value,right.value]=item.orders;compare(left);head.scrollIntoView();
      },'btn'));
    table.replaceChildren(photos(item.orders,fixed[item.id]),words);saveLocation();
  }
  head.append(el('h1',tr('系统发育树','Phylogeny'),'section-title'),link(tr('查看分类树','Taxonomic tree')+' →','#/tree'));
  const controls=el('div','','evo-toolbar');
  const label=el('label',tr('有翅昆虫的早期分支','Early winged lineages')+' ');
  for(const h of model.hypotheses)scheme.add(new Option(h.id,h.id));
  scheme.name='hypothesis';scheme.value=tree.hypothesis.id;label.append(scheme);
  const hypothesisNote=el('p','','muted');
  function explain(){
    const row=tree.internal.get(tree.hypothesis.id)!;
    hypothesisNote.textContent=grades[row.grade]+' · '+t(row.summary);
  }
  scheme.onchange=()=>{
    tree=topology(ds.taxonomy,scheme.value);explain();compare(left);
  };
  explain();controls.append(label,hypothesisNote);
  search.type='search';search.placeholder=tr('搜索目或分支','Find an order or clade');search.setAttribute('aria-label',search.placeholder);
  search.oninput=drawTree;
  const tools=el('div','','evo-search');
  tools.append(search,button(tr('展开全部','Expand all'),()=>{search.value='';reveal(...orderNames);drawTree();},'evo-jump'));
  browser.append(tools,outline);layout.append(browser,panel);
  const cases=el('header','','learn-head');
  for(const c of model.comparisons)example.add(new Option(t(c.title),c.id));
  example.setAttribute('aria-label',tr('选择比较特征','Choose a comparative character'));
  if(model.comparisons.some(c=>c.id===params.get('example')))example.value=params.get('example')!;
  example.onchange=compareTraits;
  cases.append(el('h2',tr('比较形态与发育','Comparative morphology and development')),example);
  left.onchange=()=>compare(left);right.onchange=()=>compare(right);
  page.append(head,el('p',t(model.scope),'muted'),controls,layout,cases,table,
    link(tr('下载系统发育数据','Phylogeny data')+' ↗',import.meta.env.BASE_URL+'api/v1/phylogeny.json'));
  root.append(page);reveal(left.value,right.value,selected);refresh(true);compareTraits();
}
