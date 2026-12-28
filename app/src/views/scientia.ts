import visual from '../../../data/morphology/visual-index.json';
import plates from '../../../data/morphology/plates.json';
import museum from '../../../data/morphology/museum.json';
import accounts from '../../../data/morphology/ecology-context.json';
import {compileKey,identify,fuse,stageRelation,observationAxis,type Observation} from '../core/scientia';
import {photoType} from '../core/photo';
import {sample,dimensions,similarity} from '../core/vision';
import {modelPage,modelBytes,semanticScores,semanticHash,tensor} from '../core/semantic';
import {characters} from '../core/diagnosis';
import type {Stage} from '../core/ontology';
import {getDataset,getMedia} from '../core/store';
import {verifiedData} from '../core/verified';
import {t} from '../core/i18n';
import type {Media} from '../core/types';
import type {Ecology,Geography} from './ecology';
import '../styles/scientia.css';
import {familyPanel} from './families';

const tr=(zh:string,en:string)=>t({'zh-CN':zh,en});
const base=import.meta.env.BASE_URL;
function el<K extends keyof HTMLElementTagNameMap>(tag:K,label='',cls=''){
  const node=document.createElement(tag);node.className=cls;node.textContent=label;return node;
}
function link(label:string,url:string){
  const a=el('a',label);a.href=url;
  if(url.startsWith('https://')){a.target='_blank';a.rel='noopener noreferrer';}
  return a;
}
function button(label:string,run:()=>void){
  const b=el('button',label,'chip');b.type='button';b.onclick=run;return b;
}
const stages:Record<Stage,string>={
  adult:'成虫',subimago:'亚成虫',larva:'幼虫',nymph:'若虫',egg:'卵',pupa:'蛹',immature:'未成熟，细分不明',unknown:'虫态未知'
};
function stageName(s:Stage){return tr(stages[s],s);}
export function referencePlates(){
  const panel=el('details','','plates'),grid=el('div','','scientia-grid');
  panel.append(el('summary',tr('比较图版 · 局部结构与虫态','Comparative plates · Structures and stages')),
    el('p',tr('Wikimedia Commons 作者标注，名称按 Catalogue of Life 对齐。图版不计作独立观察。选择局部图可查看全图。',
      'Wikimedia Commons author labels aligned by name to Catalogue of Life. Plates are not counted as independent observations. Select a detail to see the entire frame.')),grid);
  for(const plate of plates){
    const fig=el('figure'),crop=el('button'),img=el('img');
    const trait=getDataset().atlas.traits.find(x=>x.id===plate.trait)!;
    img.alt=plate.species+' · '+t(trait.name);img.loading='lazy';img.src=base+plate.path;
    const [x,y,r]=plate.circle,span=Math.min(plate.width,plate.height,Math.max(115,r*3));
    const shift=(pos:number,size:number)=>Math.min(size-span,Math.max(0,pos-span/2))*100/span;
    img.style.cssText='width:'+plate.width*100/span+'%;left:-'+shift(x,plate.width)+'%;top:-'+shift(y,plate.height)+'%';
    crop.type='button';crop.className='plate-detail';crop.setAttribute('aria-pressed','false');crop.append(img);
    crop.onclick=()=>crop.setAttribute('aria-pressed',String(crop.classList.toggle('whole')));
    fig.append(crop,el('figcaption',img.alt+' · '+stageName(plate.stage as Stage)),
      link(plate.creator,plate.url),' · ',link('CC BY 4.0',plate.license),' · '+plate.changes,
      link(' · CoL '+plate.col,'https://doi.org/'+plate.doi));
    if(plate.crossPostFlag)fig.append(el('small',tr('标有 iNaturalist 来源','Tagged as from iNaturalist')));
    grid.append(fig);
  }
  const specimens=el('div','','scientia-grid');
  panel.append(el('h3',tr('伦敦自然史博物馆 · 同种异色与多视角','Natural History Museum, London · Variation and views')),
    el('p',tr('比对异色瓢虫的两件标本。底色与斑纹会变，仅凭斑点数无法定种。编号相同的图像属于同一标本。分类采用馆方记录。按图切换完整画面。',
      'Compare the two H. axyridis specimens. Ground colour and markings vary. Spot count alone cannot establish species. Repeated numbers show the same specimen. Identifications follow museum records. Select an image for the full frame.')),specimens);
  for(const p of museum){
    const fig=el('figure'),crop=el('button'),img=el('img');
    const view=({dorsal:tr('背面','dorsal'),ventral:tr('腹面','ventral'),oblique:tr('斜侧面','oblique')})[p.view];
    img.alt=p.species+' · '+view;img.loading='lazy';img.src=base+p.path;
    const [x,y,span]=p.window;
    const shift=(pos:number,size:number)=>-Math.min(size-span,Math.max(0,pos-span/2))*100/span;
    img.style.cssText='width:'+144000/span+'%;left:'+shift(x,1440)+'%;top:'+shift(y,1080)+'%';
    crop.type='button';crop.className='plate-detail';crop.setAttribute('aria-pressed','false');crop.append(img);
    crop.onclick=()=>crop.setAttribute('aria-pressed',String(crop.classList.toggle('whole')));
    fig.append(crop,el('figcaption',img.alt),link(p.catalogNumber,p.url),' · ',link('CoL '+p.col,'https://doi.org/'+p.doi),
      el('small',p.creator),link('CC BY 4.0',p.license),' · ',link(p.changes,p.original));
    specimens.append(fig);
  }
  return panel;
}

let index:Uint8Array|undefined;
// These pairs point to independently marked photographs. A mark documents
// a visible structure on one specimen and does not imply a taxon-wide state.
const pairs=[
  ['Coleoptera','elytra','Hemiptera','hemelytra'],
  ['Coleoptera','elytra','Blattodea','tegmen'],
  ['Odonata','net','Neuroptera','net'],
  ['Megaloptera','crossvein','Neuroptera','crossvein'],
  ['Raphidioptera','prothorax','Mantodea','prothorax'],
  ['Mantodea','raptorial','Neuroptera','raptorial'],
  ['Lepidoptera','club','Neuroptera','club'],
  ['Hymenoptera','waist','Diptera','thorax'],
  ['Dermaptera','forceps','Orthoptera','cerci'],
  ['Blattodea','shield','Hemiptera','shield_outline'],
  ['Orthoptera','femur','Mantodea','raptorial'],
  ['Trichoptera','forewing','Lepidoptera','forewing'],
  ['Plecoptera','forewing','Trichoptera','forewing'],
  ['Mecoptera','antenna','Diptera','compound'],
  ['Coleoptera','club','Lepidoptera','club'],
  ['Hemiptera','vein','Diptera','vein'],
];

// Counterexamples prompt a new observation. They never add a state to the input.
const lookalikes=[
  ['neck:long','foreleg:grasp','Mantispidae','螳蛉也有长前胸和捕捉足。请核对前翅是否全部膜质。','Mantidflies also have a long prothorax and raptorial legs. Inspect the forewing texture.',
    'https://genent.cals.ncsu.edu/insect-identification/order-neuroptera/family-mantispidae/'],
  ['body:waist','wing:membrane','Conopidae','头蝇也有窄腰。请放大翅基，查找平衡棒或翅钩。','Thick-headed flies can also have a narrow waist. Magnify the wing bases to check for halteres or hooks.',
    'https://genent.cals.ncsu.edu/insect-identification/order-diptera/family-conopidae/'],
  ['eyes:large','veins:net','Neuroptera','蝶角蛉也有突出复眼与网状翅脉。核对棒状触角和前缘翅结。','Owlflies also have prominent eyes and lacy wings. Check for antennal clubs and a wing nodus.',
    'https://entnemdept.ufl.edu/projex/gallery/dl/Beneficial_Arthropods_Predators/text/owlflies.htm'],
  ['veins:costal','antenna:long','Megaloptera','广翅目也可有长触角和多条前缘横脉。拍摄展开的后翅基部，检查褶区。','Alderflies and relatives can share these features. Inspect the unfolded hindwing base for pleats.',
    'https://genent.cals.ncsu.edu/insect-identification/megaloptera/'],
  ['body:shield','antenna:long','Plagiometriona clavata','部分龟甲也有遮头的背盾和长触角。核对鞘翅中缝及尾须。','Some tortoise beetles share this outline and long antennae. Inspect the midline seam and the abdominal tip.',
    'https://www.biokids.umich.edu/critters/Plagiometriona_clavata/']
];

function comparisons(key:ReturnType<typeof compileKey>){
  const {atlas}=getDataset(),panel=el('details'),body=el('div'),field=el('select');
  panel.append(el('summary',tr('并列比较成虫结构','Compare adult structures')),field,body);
  field.setAttribute('aria-label',tr('对照组','Comparison pair'));
  for(const [a,,b] of pairs)field.add(new Option(a+' / '+b));
  function draw(){
    const [a,x,b,y]=pairs[field.selectedIndex];
    const grid=el('div','','scientia-grid');
    const refs=[a,b].map((order,i)=>{
      const trait=i?y:x;
      const spot=atlas.hotspots.find(h=>h.order===order&&h.trait_id===trait&&getMedia(h.media_id)?.life_stage==='adult');
      if(!spot)return;
      const m=getMedia(spot.media_id)!,term=atlas.traits.find(t=>t.id===trait)!;
      const fig=el('figure'),img=el('img');
      const params=new URLSearchParams({media:spot.media_id,trait});
      const dest=link('','#/morphology?'+params);
      img.alt=m.species+' · '+t(term.name);img.src=base+m.files.thumb_webp;dest.append(img);
      fig.append(dest,el('figcaption',img.alt),link(m.attribution.creator,m.source_page_url),' · ',
        link(m.license.name,m.license.url!),el('p',t(term.definition)),el('p',t(term.limit)));
      for(const ref of term.sources){
        const source=atlas.sources[ref];fig.append(link(source.title,source.url),' ');
      }
      grid.append(fig);
      return {media:spot.media_id,trait};
    });
    body.replaceChildren(grid);
    const [first,last]=refs;
    if(first&&last)body.append(link(tr('放大并排核对标注区域','Open marked details side by side'),
      '#/morphology?'+new URLSearchParams({...first,with:last.media,withTrait:last.trait})));
    const table=el('table'),head=el('tr');
    head.append(el('th',tr('典型特征','Typical features')),el('th',a),el('th',b));table.append(head);
    const rows=key.rules.filter(r=>r.stage==='adult'&&[a,b].includes(r.order)&&!r.sex&&!r.scope);
    for(const axis of new Set(rows.map(r=>r.feature.split(':')[0]))){
      const line=el('tr');
      const label=characters[axis]?.name??key.labels.get(axis)!;
      line.append(el('th',tr(label[0],label[1])));
      for(const order of [a,b]){
        const cell=el('td');
        for(const r of rows.filter(r=>r.feature.split(':')[0]===axis&&r.order===order)){
          const [zh,en]=key.labels.get(r.feature)!;
          cell.append(link(tr(zh,en)+(r.variable?tr('（可变）',' (variable)'):''),r.sources[0].url),' ');
          if(r.conditions)cell.append(el('small',t(r.conditions)));
        }
        if(!cell.childElementCount)cell.textContent=tr('未知','Unknown');
        line.append(cell);
      }
      if(line.children[1].textContent===line.children[2].textContent)line.className='shared-state';
      table.append(line);
    }
    body.append(el('p',tr('底纹标出共有状态。未知表示本表缺少资料。图中个体可能偏离典型形态。点击状态查阅来源。',
      'Shading marks shared states. Unknown means the key lacks a record. Individuals may vary. Select a state to read its source.')),table);
  }
  panel.ontoggle=()=>{if(panel.open&&!body.childElementCount)draw();};
  field.onchange=draw;
  return panel;
}
async function loadIndex(){
  if(index)return index;
  const response=await fetch(base+'visual.bin');
  if(!response.ok)throw Error('Index unavailable');
  const bytes=await response.arrayBuffer();
  const hash=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes));
  if(visual.keys.length*dimensions!==bytes.byteLength||
    Array.from(hash,v=>v.toString(16).padStart(2,'0')).join('')!==visual.sha256)throw Error('Wrong visual index');
  index=new Uint8Array(bytes);return index;
}

async function saveForComparison(media:Media[],version:string,semantic:boolean){
  if(!navigator.serviceWorker?.controller||!window.caches)throw Error('No active offline shell');
  const names=(await caches.keys()).filter(n=>n.startsWith('entomarium-v'+version+'-'));
  if(names.length!==1)throw Error('Shell changing');
  const cache=await caches.open(names[0]);
  const files=media.flatMap(({files:f})=>[
    [f.full_webp,f.full_sha256],[f.thumb_webp,f.thumb_sha256]
  ]);
  if(semantic){
    files.push(['semantic.bin',semanticHash]);
    const assets=(await cache.keys()).map(r=>new URL(r.url).pathname.slice(base.length));
    const wasm=assets.find(p=>/^assets\/ort-wasm-simd-threaded-[\w-]+\.wasm$/.test(p));
    const worker=assets.find(p=>/^assets\/semantic\.worker-[\w-]+\.js$/.test(p));
    if(!worker||!wasm||!(await cache.match(base+worker,{ignoreVary:true}))?.ok)throw Error('Missing runtime');
    files.push([wasm,'4b884c203b0fa48d057be3332c65513ff85aa3c5bddd6946acc0fab7ecda001d']);
  }else files.push(['visual.bin',visual.sha256]);
  for(const [path,expected] of files){
    const url=base+path;
    let stored=await cache.match(url,{ignoreVary:true});
    if(!stored){
      const response=await fetch(url);
      if(!response.ok)throw Error('Unavailable image');
      await response.arrayBuffer();
      // The worker commits runtime images in sequence and limits the cache.
      for(let i=0;i<40&&!stored;i++){
        await new Promise(resolve=>setTimeout(resolve,50));
        stored=await cache.match(url,{ignoreVary:true});
      }
    }
    if(!stored)throw Error('Offline save incomplete');
    const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',await stored.arrayBuffer()));
    if(Array.from(digest,b=>b.toString(16).padStart(2,'0')).join('')!==expected){
      await cache.delete(url,{ignoreVary:true});
      throw Error('Invalid cached bytes');
    }
  }
  const saved=new Set((await cache.keys()).map(r=>new URL(r.url).pathname));
  if(files.some(([path])=>!saved.has(base+path)))throw Error('Cache changed');
}

export function scientiaPanel(specimen?:Media){
  const ds=getDataset(),key=compileKey(ds.atlas,ds.morphology);
  const panel=el('details','','scientia');
  const form=el('div','','matrix-fields'),preview=el('canvas'),results=el('section'),gallery=el('div','','scientia-grid');
  const status=el('p'),message=el('p');
  status.setAttribute('role','status');message.setAttribute('role','status');preview.hidden=true;
  const file=el('input');file.type='file';file.multiple=true;file.accept='image/png,image/jpeg,image/webp';
  const model=el('input');model.type='file';model.accept='.onnx';
  const advanced=el('details'),modelLabel=el('label',tr('本地模型文件','Local model file'));
  modelLabel.append(model);
  advanced.append(el('summary',tr('选用 DINOv2 语义检索（实验）','Optional DINOv2 semantic search (experimental)')),
    el('p',tr('先选择指定的量化模型，再打开照片。首次使用加载本网站的运算组件和馆藏索引。模型和照片仅在当前页面处理。裁剪可能遗漏主体，未经独立校准。清空观察可切回基础检索。',
    'Choose the specified quantized model before opening a photo. The first run loads the local runtime and gallery index from this site. Model and photo stay on this page. Cropping can miss the subject. Uncalibrated. Clear observations to return to basic search.')),
    link('Xenova/dinov2-small · model_quantized.onnx · 24.5 MB',modelPage),' · ',
    link('ONNX Runtime Web · MIT',base+'onnx-notices.txt'),modelLabel);
  let controller:AbortController|undefined;
  const upload=el('label',tr('本地照片 · JPEG / PNG / WebP','Local photograph · JPEG / PNG / WebP'));
  upload.append(file);
  const views=el('div','','scientia-grid');
  const combine=button(tr('确认是同一标本的不同视角并检索','Confirm different views of one specimen and search'),()=>{
    const group=Array.from(file.files??[]);
    if(group.length>=2&&group.length<=4){combine.hidden=true;void lookup(group);}
  });
  combine.hidden=true;
  upload.append(el('small',tr('同一标本可选 1–4 张。每张不超过 16 MB。','Choose 1–4 views of one specimen, up to 16 MB each.')));
  const menus=new Map<string,HTMLSelectElement>();
  function menu(name:string,options:string[][],parent:HTMLElement=form){
    const select=el('select'),label=el('label',name);
    for(const [value,title] of options)select.add(new Option(title,value));
    label.append(select);parent.append(label);return select;
  }
  const stage=menu(tr('虫态','Stage'),['unknown','adult','subimago','larva','nymph','pupa','egg','immature'].map(s=>[s,stageName(s as Stage)]));
  const subject=menu(tr('画面主体','Subject'),[['unsure',tr('尚未确认','Unconfirmed')],['single',tr('单个昆虫，结构清楚','Single insect, structures clear')],
    ['eight',tr('四对步足、两个体区，无触角','Four pairs of legs, two body regions, no antennae')],
    ['other',tr('非昆虫或疑似其他节肢动物','Non-insect or other arthropod')],['mixed',tr('多主体、模糊或被遮挡','Multiple, blurred or obscured')]]);
  const sex=menu(tr('性别','Sex'),[['',tr('未知','Unknown')],['male',tr('雄','Male')],['female',tr('雌','Female')]]);
  const rank=menu(tr('合并相似图','Group matches by'),[['order',tr('目','Order')],['family',tr('科','Family')],
    ['genus',tr('属','Genus')],['species',tr('种','Species')]]) ;
  const observations=el('div','','matrix-fields'),trail=el('div','','matrix-history');
  const more=el('details'),context=el('div','','matrix-fields');
  const macro=menu(tr('观察条件','Observation equipment'),[['macro',tr('可放大','Magnification available')],
    ['field',tr('仅肉眼','Unaided eye')]]);
  const families=familyPanel(key,render);
  const search=el('input'),find=el('label',tr('筛选结构','Filter structures'));
  search.type='search';find.append(search);
  search.oninput=()=>render();
  const hint=el('p');
  const label=(feature:string)=>{const [zh,en]=key.labels.get(feature)!;return tr(zh,en);};
  for(const [feature] of key.labels){
    const axis=observationAxis(feature);
    if(!menus.has(axis)){
      const field=menu(characters[axis]?tr(...characters[axis].name):label(feature),
        [['',tr('未记录','Unrecorded')],['?',tr('遮挡或不确定','Hidden or uncertain')]],observations);
      menus.set(axis,field);
    }
    menus.get(axis)!.add(new Option(characters[axis]?label(feature):tr('确认可见','Confirmed visible'),feature));
  }
  let matches:{media:Media;similarity:number}[]=[],documented=new Set<string>(),serial=0;
  let known:Media|undefined;
  function render(){
    const s=stage.value as Stage,active:Observation[]=[];
    const scope=new Set(key.rules.filter(r=>(s==='unknown'||s===r.stage||s==='immature'&&r.stage!=='adult')&&
      (!r.sex||r.sex===sex.value)).map(r=>r.feature));
    trail.replaceChildren();
    for(const [axis,field] of menus){
      const visible=[...field.options].some(o=>scope.has(o.value));
      for(const option of field.options)option.disabled=option.hidden=!!option.value&&option.value!=='?'&&!scope.has(option.value);
      if(!visible||field.selectedOptions[0]?.disabled)field.value='';
      field.closest('label')!.hidden=!visible||!field.closest('label')!.textContent!.toLowerCase().includes(search.value.trim().toLowerCase());
      if(!visible||!field.value)continue;
      const hidden=field.value==='?';
      const feature=hidden?axis:field.value;
      active.push({feature,quality:hidden?'hidden':'confirmed'});
      trail.append(button((hidden?field.closest('label')!.firstChild!.textContent+' ?':label(feature))+' ×',()=>{
        field.value='';render();field.focus();
      }));
    }
    const r=identify(key,s,active,sex.value||undefined,macro.value==='macro');
    const proposed=[...new Set(matches.slice().sort((a,b)=>b.similarity-a.similarity)
      .map(x=>x.media.family).filter((x):x is string=>!!x))].slice(0,6);
    families.box.hidden=s!=='adult'||['other','mixed','eight'].includes(subject.value);
    const comparison=families.update(s,r.decision,proposed,active);
    const familyConflict=s==='adult'&&(comparison.invalid||comparison.conflict||
      comparison.rows.some(p=>p.family===r.family&&p.different.length));
    if(familyConflict){r.decision=null;r.family=null;r.proof=[];r.followUp=[];}
    const mismatch=known&&((r.decision&&known.order!==r.decision)||(r.family&&known.family&&r.family!==known.family)
      ||stageRelation(s,known.life_stage)==='conflict');
    const clear=subject.value==='single',blocked=['other','mixed','eight'].includes(subject.value);
    status.textContent=blocked?tr('暂停鉴定。请确认单一昆虫主体并补拍清晰照片。','Identification paused. Confirm one insect and obtain a clear view.'):
      familyConflict||r.conflicts.length||r.outside.length||r.invalid?tr('特征相互冲突或超出适用范围，请复核。','Conflicting or out-of-scope evidence. Please recheck.'):
      mismatch?tr('与相同馆藏文件的记录冲突，暂停判断。请复核虫态和结构。','Conflict with the identical gallery file. Recheck stage and structures before identification.'):
      !clear?tr('确认主体后才可给出暂定判断。','Confirm the subject before a tentative decision.'):
      r.decision?tr('暂定目','Tentative order')+' · '+r.decision+(r.family?' / '+tr('限定科级比较','Scoped family comparison')+' · '+r.family:''):
      tr('证据不足，保留判断。','Insufficient evidence. No determination.');
    results.replaceChildren();gallery.replaceChildren();
    if(subject.value==='eight')results.append(
      el('p',tr('与蜘蛛等蛛形纲动物的体形相符。核实四对步足的着生点，勿把触肢算作步足。',
        'Consistent with an arachnid such as a spider. Recheck leg bases without counting palps.')),
      link('UC IPM · Spiders','https://ipm.ucanr.edu/home-and-landscape/spiders/'));
    if(blocked)return;
    const advice:Record<Stage,string>={
      unknown:tr('以下分虫态列出假设。请先核对发育阶段。','Hypotheses are separated by stage. Check development first.'),
      immature:tr('先区分幼虫和若虫，再核对足、翅芽和腹端。','Distinguish larvae from nymphs before checking legs, wing pads and tail.'),
      egg:tr('记录卵壳纹理、排列和附着物。当前没有可靠的卵期检索表。','Record surface, arrangement and substrate. No validated egg key.'),
      pupa:tr('从侧面拍摄附肢鞘与腹端。当前没有可靠的蛹期检索表。','Photograph appendage sheaths and abdominal tip in profile. No validated pupal key.'),
      larva:tr('侧视胸足和腹足，遮挡不可记为缺失。','Inspect thoracic legs and prolegs in profile. Hidden is not absent.'),
      nymph:tr('侧视翅芽、腹鳃和尾须。','Check wing pads, abdominal gills and cerci in profile.'),
      subimago:tr('请记录翅面和尾丝。暂无亚成虫诊断规则。','Record wing surface and caudal filaments. No subimago key.'),
      adult:tr('先辨认翅基和前后翅。透明度不能证明前翅材质。','Trace wing bases first. Transparency alone cannot establish forewing texture.')
    };
    results.append(el('p',advice[s]));
    if(clear&&!mismatch&&r.decision){
      const proof=el('details');
      proof.append(el('summary',tr('核对诊断依据','Inspect diagnostic evidence')));
      for(const p of r.proof){
        const line=el('p',(p.family??p.order)+' · ');
        for(const cell of p.evidence)line.append(link(label(cell.feature),cell.sources[0].url),' ');
        proof.append(line);
      }
      proof.append(el('p',tr('限已核对的成虫组合。相似类群、形态变异与来源范围仍需复核。',
        'Scoped adult combinations only. Recheck lookalikes, variation and source coverage.')));
      results.append(proof);
    }
    if(s==='adult')for(const [one,two,taxon,zh,en,url] of lookalikes){
      if([one,two].every(f=>active.some(o=>o.feature===f&&o.quality==='confirmed'))){
        const example=el('p',tr(zh,en)+' ');
        example.append(link(taxon,url));results.append(example);
      }
    }
    function inspect(field:HTMLSelectElement){
      search.value='';field.closest('label')!.hidden=false;more.open=true;field.focus();
    }
    if(r.next&&!familyConflict){
      const field=menus.get(r.next.axis)!;
      results.append(button(tr('下一步观察','Inspect next')+' · '+field.closest('label')!.firstChild!.textContent+
        (r.next.cost>1?tr('（需微距或放大）',' (macro or magnification)'):''),
        ()=>inspect(field)));
    }
    if(clear&&!mismatch&&r.followUp.length){
      results.append(el('p',tr('科级对照仍缺以下证据。只记录看清的结构，无法观察时选“不确定”。',
        'These scoped family comparisons still need evidence. Record only visible structures. Mark obscured details as uncertain.')));
      for(const comparison of r.followUp){
        const row=el('div',comparison.family+' · ');
        for(const item of comparison.missing)row.append(button(label(item.feature)+
          (item.cost>1?tr('（需放大）',' (magnify)'):''),()=>inspect(menus.get(item.axis)!)));
        results.append(row);
      }
    }
    if(r.supported.length)results.append(el('p',tr('以下仅列局部吻合的特征。展开查看冲突与适用条件。',
      'Partial matches only. Expand to inspect disagreements and scope.')));
    for(const row of r.supported){
      const line=el('details');
      line.append(el('summary',row.order+' · '+stageName(row.stage)+' · '+row.matches.map(c=>label(c.feature)).join(' / ')));
      for(const c of [...row.matches,...row.tensions]){
        const entry=el('p',(row.tensions.includes(c)?tr('与典型形态冲突，请复核','Recheck disagreement with typical form'):
          c.variable?tr('可变','Variable'):tr('吻合','Matches'))+' · '+label(c.feature)+' ');
        if(c.sex)entry.append(el('small',tr('仅限雄虫','Male only')));
        const term=ds.atlas.traits.find(t=>t.id===c.feature);
        if(term)entry.append(el('small',t(term.scope)+' · '+t(term.limit)));
        else if(c.scope)entry.append(el('small',c.scope));
        else if(c.conditions)entry.append(el('small',t(c.conditions)));
        for(const source of c.sources)entry.append(' ',link(source.title,source.url),' ');
        line.append(entry);
      }
      for(const [order,stage,,zh,en] of accounts){
        if(order!==row.order||(stage!=='unspecified'&&stage!==row.stage))continue;
        const url=key.rules.find(rule=>rule.order===order&&rule.sources[0].title==='NC State · ENT 425 · '+order)?.sources[0].url;
        if(!url)continue;
        const field=el('p',tr('目内生态示例，不计分','Ecological example within the order, unscored')+' · '+tr(zh,en)+' ');
        field.append(link('NC State',url));line.append(field);
      }
      results.append(line);
    }
    if(active.length||s==='adult')results.append(button(tr('保存观察笔记（不含照片）','Save field notes without photo'),()=>{
      const note={version:key.version,stage:s,sex:sex.value||null,subject:subject.value,
        evidence:active,conclusion:status.textContent,next:r.next?.axis??null,furtherChecks:r.followUp,
        proof:clear&&!mismatch?r.proof:[],equipment:macro.value,familyChecks:s==='adult'?families.notes():undefined,
        candidates:r.supported.map(row=>({order:row.order,stage:row.stage,
          support:row.matches,conflicts:row.tensions}))};
      const url=URL.createObjectURL(new Blob([JSON.stringify(note,null,2)],{type:'application/json'}));
      const a=link('',url);a.download='entomarium-observation.json';a.click();
      setTimeout(()=>URL.revokeObjectURL(url),1000);
    }));
    const groups=new Set<string>();
    const chosen:Media[]=[];
    for(const item of fuse(mismatch?identify(key,'unknown',[]):r,matches,documented)){
      const m=item.media;
      const group=rank.value==='order'?m.order:rank.value==='family'?m.family:
        rank.value==='genus'?m.species.split(' ')[0]:m.species;
      if(!group||groups.has(group))continue;
      groups.add(group);
      chosen.push(m);
      const fig=el('figure'),image=el('img');image.src=base+m.files.thumb_webp;image.alt=m.species;
      const dest=link('','#/morphology?media='+encodeURIComponent(m.media_id));dest.append(image);
      fig.append(dest,el('figcaption',group+' · '+m.species),el('small',m.order+' / '+m.family),
        link(m.attribution.creator,m.source_page_url),' · ',link(m.license.name,m.license.url!),
        el('p',item.conflict?tr('虫态或形态需复核','Recheck stage or morphology'):item.documented?tr('另有环境记录','Context documented'):''),
        link(tr('核对结构','Inspect'),'#/morphology?media='+encodeURIComponent(m.media_id)),' · ',
        link(tr('生态','Ecology'),'#/ecology?taxon='+encodeURIComponent(m.taxon_id)),' · ',
        link(tr('研习','Study'),'#/study?media='+encodeURIComponent(m.media_id)));
      gallery.append(fig);if(groups.size===6)break;
    }
    if(chosen.length&&navigator.onLine){
      const note=el('p');note.setAttribute('aria-live','polite');
      const save=button(tr('缓存这组对照原图供离线检索','Cache this group in full for offline search'),async()=>{
        save.disabled=true;
        note.textContent=tr('正在下载并校验馆藏图…','Downloading and checking gallery images…');
        try{
          await saveForComparison(chosen,ds.manifest.version,!!model.files?.length);
          note.textContent=tr('已校验缓存。离线仅检索缓存的馆藏。继续浏览或空间不足时可能被替换。',
            'Cache verified. Offline results use cached records only. More browsing or storage pressure may evict them.');
          if(model.files?.length)note.append(tr('重载后请重新选择本地模型。',' Choose the local model again after reload.'));
        }catch{
          note.textContent=tr('缓存未完成。请联网检查存储空间后重试。','Cache incomplete. Check connectivity and storage, then retry.');
          save.disabled=false;
        }
      });
      save.classList.add('save-comparison');
      results.append(save,note);
    }else if(!navigator.onLine&&matches.length)results.append(el('p',tr('离线只检索已缓存的馆藏。','Offline search covers cached records only.')));
  }
  function reset(keepFile=false){
    families.reset();search.value='';combine.hidden=true;views.replaceChildren();
    controller?.abort();
    serial++;known=undefined;matches=[];preview.width=0;preview.hidden=true;message.textContent='';
    if(!keepFile){file.value='';model.value='';}
    for(const select of panel.querySelectorAll('select'))select.selectedIndex=0;
    documented=new Set();render();
  }
  async function lookup(sources:Blob[],exclude?:Media){
    const session=++serial;
    const weights=model.files?.[0];
    const job=controller=new AbortController();
    matches=[];preview.hidden=true;message.textContent=tr('正在本地检索…','Searching locally…');render();
    try{
      const digests=new Set<string>(),mean=new Float64Array(visual.keys.length);
      let matched:Media|undefined;
      for(const source of sources){
        if(!source.size||source.size>16000000)throw Error();
        const raw=await source.arrayBuffer();
        const type=photoType(raw);
        const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',raw)),
          b=>b.toString(16).padStart(2,'0')).join('');
        if(session!==serial)return;
        const exact=ds.media.find(m=>[m.integrity.sha256_original,m.files.thumb_sha256,m.files.full_sha256].includes(digest));
        if(exclude&&exclude.files.thumb_sha256!==digest)throw Error('Unexpected specimen bytes');
        if(digests.has(digest)||exact&&matched&&matched.source_record_id!==exact.source_record_id){
          message.textContent=tr('照片重复或来自不同的馆藏观察，请重新选择。','Duplicate files or different gallery observations. Select again.');
          preview.hidden=true;views.replaceChildren();return;
        }
        digests.add(digest);
        matched??=exact;
        const surface=digests.size===1?preview:el('canvas');
        surface.setAttribute('aria-label',tr('标本视角','Specimen view')+' '+digests.size);
        if(surface!==preview)views.append(surface);
        const bitmap=new Image();
        const url=URL.createObjectURL(new Blob([raw],{type}));
        let vector:Uint8Array|null,semantic:Float32Array|undefined;
        try{
          bitmap.src=url;
          await bitmap.decode();
          if(session!==serial)return;
          if(bitmap.width*bitmap.height>32000000||Math.min(bitmap.width,bitmap.height)<64)throw Error();
          const ratio=Math.min(1,1024/Math.max(bitmap.width,bitmap.height));
          surface.width=Math.round(bitmap.width*ratio);surface.height=Math.round(bitmap.height*ratio);
          const ctx=surface.getContext('2d')!;ctx.drawImage(bitmap,0,0,surface.width,surface.height);
          // Shared low-contrast refusal also applies to the optional semantic path.
          surface.hidden=false;vector=sample(ctx.getImageData(0,0,surface.width,surface.height));
          if(weights&&vector)semantic=tensor(bitmap);
        }finally{URL.revokeObjectURL(url);}
        if(!vector)throw Error();
        const scores=weights&&semantic?await semanticScores(weights,semantic,visual.keys.length,job.signal):undefined;
        const bytes=scores?undefined:await loadIndex();
        if(session!==serial)return;
        for(let i=0;i<mean.length;i++){
          mean[i]+=(scores?scores[i]:similarity(vector,bytes!.subarray(i*dimensions,(i+1)*dimensions)))/sources.length;
        }
      }
      known=matched;
      matches=visual.keys.flatMap((id,i)=>{
        const media=getMedia(id);
        return !media||media.source_record_id===known?.source_record_id?[]:
          [{media,similarity:mean[i]}];
      });
      message.textContent=tr('相似图仅供比较。可能受背景影响，样本也可能不在馆藏中。','Matches are for comparison only. Background can dominate and the subject may be outside the collection.');
      if(weights)message.prepend('DINOv2 Small · ');
      if(sources.length>1)message.prepend(sources.length+tr(' 个视角，按标本合并 · ',' views of one specimen · '));
      if(known)message.append(' ',link(tr('馆藏原文件，同一观察已从结果隐藏','Identical file found. Same observation omitted'),
        '#/morphology?media='+encodeURIComponent(known.media_id)));
      render();
    }catch{
      if(session!==serial)return;
      preview.hidden=true;views.replaceChildren();
      message.textContent=weights?
      tr('语义检索失败。请检查模型版本、网络和照片，或清空观察后用基础检索。','Semantic search failed. Check the model, network and photo, or clear observations to use basic search.'):
      tr('无法检索。请检查索引连接及图像清晰度、格式和大小（≤16 MB）。','Search unavailable. Check index access, contrast, format and size (≤16 MB).');}
  }
  model.onchange=()=>{
    reset(true);file.value='';
    if(model.files?.length)message.textContent=model.files[0].size===modelBytes?
      tr('请选择照片。检索前将校验模型摘要。','Choose a photo. The model digest will be checked before search.'):
      tr('模型大小不符，请重新选择。','Unexpected model size. Choose the indicated file.');
  };
  file.onchange=()=>{
    const group=Array.from(file.files??[]);
    reset(true);
    if(group.length===1)void lookup(group);
    else if(group.length>4)message.textContent=tr('请最多选择四个不同视角。','Select up to four distinct views.');
    else if(group.length>1){
      message.textContent=tr('不同个体请分开检索。只有同一标本才能合并。','Search different individuals separately. Combine only views of one specimen.');
      combine.hidden=false;
    }
  };
  panel.append(el('summary',tr('照片与形态联合检索','Photo and morphology search')),
    el('p',tr('照片只在本机处理。相似度不代表鉴定概率，环境资料只影响排序。','Photos stay on this device. Similarity is not identification probability. Context only affects ranking.')),
    advanced,upload,combine,button(tr('清空观察','Clear observations'),()=>reset()));
  if(specimen)panel.append(button(tr('用当前馆藏图检索','Search with this specimen'),async()=>{
    reset(true);file.value='';const id=serial;
    try{
      const response=await fetch(base+specimen.files.thumb_webp);
      const blob=await response.blob();
      if(id===serial)await lookup([blob],specimen);
    }catch{if(id===serial)message.textContent=tr('图像不可用','Image unavailable');}
  }));
  more.append(el('summary',tr('记录可见结构','Record visible structures')),find,observations);
  form.onchange=observations.onchange=render;
  const extra=el('details');extra.append(el('summary',tr('参考环境记录','Use environmental records')),hint,context);
  extra.ontoggle=async()=>{
    if(!extra.open||context.childElementCount)return;
    try{
      const [geo,eco]=await Promise.all([verifiedData<Geography>('geography'),verifiedData<Ecology>('ecology')]);
      if(context.childElementCount)return;
      const all=['',tr('不限','Any')];
      const area=menu(tr('大洲','Continent'),[all,...Object.entries(geo.continents).map(([k,v])=>[k,v.name])],context);
      const habitat=menu(tr('生境','Habitat'),[all,...Object.entries(eco.habitats).map(([k,v])=>[k,t(v)])],context);
      hint.textContent=tr('地理和生境可来自不同记录。无记录不扣分。','Locality and habitat may come from separate records. Missing records carry no penalty.');
      context.onchange=()=>{
        const local=new Set(geo.observations.filter(o=>String(o.continent)===area.value).map(o=>o.taxon_id));
        documented=habitat.value?new Set(eco.facts.filter(f=>f.habitats.includes(habitat.value)&&
          (!area.value||local.has(f.taxon_id))).map(f=>f.taxon_id)):local;
        render();
      };
    }catch{hint.textContent=tr('环境记录暂不可用','Context unavailable');}
  };
  panel.append(preview,views,message,form,more,trail,extra,status,families.box,results,gallery,comparisons(key));
  render();return panel;
}
