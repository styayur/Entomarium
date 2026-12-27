import frozen from '../../../data/review/transfer-v1.json';
import { customPractice } from './custom';
import { t, orderLabel } from '../core/i18n';
import { getDataset, getMedia } from '../core/store';
import type { LocalizedText, Media } from '../core/types';
import { pickPractice, recordPractice, type PracticeKind, type PracticeRef } from '../core/learning';
import { createImageViewer } from '../components/imageView';
import { credit } from './morphology';

interface Exercise extends PracticeRef { answer:string; options:string[]; spot?:string }
interface Side {media_id:string; trait_id:string; visible:LocalizedText; prompt:LocalizedText}
interface Pair {group:string; left:Side; right:Side; limit:LocalizedText}
export interface Bank {schema_version:1; items:Exercise[]; pairs:Pair[]}
import { verifiedData } from '../core/verified';
const tr=(zh:string,en:string)=>t({'zh-CN':zh,en});
function el<K extends keyof HTMLElementTagNameMap>(tag:K,text='',cls=''){
  const n=document.createElement(tag);n.textContent=text;n.className=cls;return n;
}
function action(label:string,run:()=>void,cls='btn') {
  const b=el('button',label,cls);b.onclick=run;return b;
}
function link(label:string,href:string,cls=''){
  const a=el('a',label,cls);a.href=href;
  if(href.startsWith('https://')){a.rel='noopener noreferrer';a.target='_blank';}
  return a;
}
function shuffle<T>(values:T[]){
  const list=values.slice();
  for(let i=list.length-1;i>0;--i){
    const j=Math.floor(Math.random()*(i+1));[list[i],list[j]]=[list[j],list[i]];
  }
  return list;
}
export function renderPractice(root: HTMLElement){
  const params=new URLSearchParams(location.hash.split('?')[1]);
  const kind: PracticeKind=params.get('kind')==='transfer'?'transfer':params.get('kind')==='review'?'review':'train';
  const fixed=kind==='train' ? params.get('media') : null;
  const modes:Record<string,string>={
    recognition:tr('标本辨识','Recognition'), reasoning:tr('形态推理','Reasoning'),
    differential:tr('差异辨识','Compare'),blind:tr('盲检索','Blind key'),discovery:tr('特征探索','Discovery'),
  };
  const requested=params.get('mode')||'';
  const mode=Object.hasOwn(modes,requested)?requested:kind==='train'&&!fixed?'recognition':'';
  const head=el('div','','learn-head');
  head.append(el('h2',tr('辨识练习','Practice'),'section-title'),link(tr('学习进度','Progress')+' →','#/progress'));
  head.append(link(tr('自定义练习','Custom practice')+' →','#/practice?kind=custom','btn btn--primary'));
  if(params.get('kind')==='custom'){customPractice(root);return;}
  const tabs=el('nav','','learn-tabs');
  tabs.setAttribute('aria-label',tr('练习模式','Exercise mode'));
  for(const [id,label] of Object.entries(modes)){
    const a=link(label,'#/practice?mode='+id,'chip');
    if(mode===id) a.setAttribute('aria-current','page');
    a.dataset.mode=id;tabs.append(a);
  }
  for(const [id,label] of [['review',tr('错题与到期复习','Review')],['transfer',tr('未见观察','Unseen observations')]]){
    const a=link(label,'#/practice?kind='+id,'chip');
    if(kind===id)a.setAttribute('aria-current','page');tabs.append(a);
  }
  const frame=el('section',tr('正在读取题目…','Loading exercises…'),'learn-stage');
  root.append(head,tabs,frame);
  verifiedData<Bank>('practice').then(data=>{
    if(!frame.isConnected)return;
    const reserved=new Set(frozen.map(row=>row.item.id));
    if(kind==='transfer'){
      root.insertBefore(el('p',tr('本组冻结了五条不同观察，每个知识点只出现一次。已见记录会跳过，小样本不能证明掌握程度。',
        'Five frozen observations, one per concept. Seen records are skipped. This small set cannot establish mastery.'),'muted'),frame);
    }
    const items=data.items.filter(q=>(kind!=='transfer'||reserved.has(q.id)) && (!mode||q.mode===mode) && (!fixed||(q.split==='train' && q.mediaIds.includes(fixed))) && q.mediaIds.every(id=>!!getMedia(id)));
    const linked = shuffle(items.filter(i=>i.mode==='discovery'));
    let index=0;
    function next(previous?:string){
      const q=fixed ? linked[index++ % linked.length] ?? items[0] : pickPractice(items,kind,previous);
      frame.replaceChildren();
      if(!q) {
        frame.append(el('p',kind==='review'?tr('目前没有错题或到期练习。','No missed or due items right now.'):
          kind==='transfer'?tr('没有合适的未见观察。已看过的同次观察也会排除。','No unseen observations available. Other views of a seen observation are excluded too.'):
          tr('没有适用的已保存题图。','No eligible pictures available.')),link(tr('常规练习','Practice'),'#/practice'));
        return;
      }
      present(frame,data,q,modes[q.mode],()=>next(q.id));
      if(previous) frame.querySelector('h3')?.focus();
    }
    next();
  }).catch(()=>{frame.textContent=tr('无法核验题库，请联网刷新。','Could not verify exercises. Reconnect and reload.');});
}

function present(frame:HTMLElement,bank:Bank,q:Exercise,title:string,next:()=>void) {
  const ds=getDataset(), {atlas}=ds;
  const trait=(id:string)=>atlas.traits.find(v=>v.id===id)!;
  const order=(id:string)=>orderLabel(id,ds.orders.find(o=>o.name===id)!.zh);
  const spot=atlas.hotspots.find(h=>h.id===q.spot);
  const pair=bank.pairs.find(g=>g.group===q.group);
  const sides=pair?[pair.left,pair.right]:[];
  const target=sides.find(i=>i.media_id===q.answer);
  const media=q.mediaIds.map(id=>getMedia(id)!);
  const blind=q.mode==='blind', finding=q.mode==='discovery', reasoning=q.mode==='reasoning';
  const heading=el('h3',title,'learn-title');heading.tabIndex=-1;
  const panel=el('div','','learn-panel');
  const photos=el('div','',pair?'learn-pair':'learn-single');
  const controls=el('div','','learn-controls');
  const output=el('div','','learn-feedback');output.tabIndex=-1;
  panel.append(photos,controls);frame.append(heading,panel,output);
  const shuffled=shuffle(q.options);
  const sorted=pair?shuffled.map(id=>getMedia(id)!):media;
  const alt=tr('待辨识的标本','Unidentified specimen');
  for(const [i,m] of sorted.entries()){
    const box=el('div','','learn-view');
    const local=spot && (finding || reasoning);
    const marks=spot&&local?[{...spot,label:tr('观察此处','Inspect this region')}]:[];
    const view=createImageViewer(m,{showFull:true,marks});
    view.querySelector('img')!.alt=alt+(pair?' '+String.fromCharCode(65+i):'');
    if(pair)box.append(el('b',String.fromCharCode(65+i),'micro'));
    box.append(view);photos.append(box);
    if(finding) requestAnimationFrame(()=>view.focusMark(0));
  }
  const question=el('p',pair?tr('哪一张照片与下面的观察记录相符？','Which image matches this field note?'):
    finding?tr('标注处是哪种结构？','Which structure is marked?'):
    reasoning?tr('哪条观察最能描述标注处，支持进一步检索？','Which observation describes the marked structure and supports a key decision?'):
    blind?tr('依次核对每条线索。看不清时保留疑问。','Test each clue. Keep hidden observations unresolved.'):
    tr('这件标本的记录属于哪个目？','Which order is recorded for this specimen?'),'learn-prompt');
  controls.append(question);
  if(target)controls.append(el('p',t(target.prompt),'learn-evidence'));
  const choices=el('div','','learn-options');
  controls.append(choices);
  let done=false;
  function label(id:string){
    if(pair)return String.fromCharCode(65+shuffled.indexOf(id));
    if(finding)return t(trait(id).name);
    if(reasoning)return t(trait(id).definition);
    return order(id);
  }
  const trail:{id:string;value:'yes'|'no'|'unknown'}[]=[];
  function submit(chosen:string){
    if(done)return;
    done=true;
    const correct=chosen===q.answer;
    recordPractice(q,correct,chosen);
    for(const b of controls.querySelectorAll('button')) b.disabled=true;
    choices.querySelectorAll<HTMLButtonElement>('[data-choice]').forEach(b=>{
      if(b.dataset.choice===q.answer)b.classList.add('learn-correct');
      else if(b.dataset.choice===chosen)b.classList.add('learn-missed');
    });
    const result=el('h3',(correct?tr('判断相符','Correct'):chosen==='unknown'?tr('保留疑问','Unresolved'):tr('再看一次','Look again'))+' · '+label(q.answer));
    result.dataset.correct=String(correct);
    output.append(result);
    if(spot && !finding && !reasoning){
      const detail=createImageViewer(media[0],{showFull:true,marks:[{...spot,label:t(trait(spot.trait_id).name)}]});
      photos.firstElementChild!.replaceChildren(detail);
    }
    const refs=new Set<string>();
    function cite(id:string){trait(id).sources.forEach(k=>refs.add(k));}
    function review(m:Media,tid:string,why:string){
      const detail=el('div','','learn-reason');
      detail.append(el('b',order(m.order)+' · '+t(trait(tid).name)),el('p',why),
        link(tr('工作台','Workbench')+' →','#/morphology?media='+encodeURIComponent(m.media_id)+'&trait='+encodeURIComponent(tid)),
        ' · ',link(tr('关联证据','Linked evidence'),'#/study?media='+encodeURIComponent(m.media_id)),
        ' · ',link(tr('分类位置','In tree'),'#/tree?taxon='+encodeURIComponent(m.taxon_id)),credit(m));
      output.append(detail);cite(tid);
    }
    if(pair){
      for(const m of sorted){
        const side=sides.find(v=>v.media_id===m.media_id)!;
        review(m,side.trait_id,label(m.media_id)+' · '+t(side.visible));
      }
      output.append(el('p',t(pair.limit),'caveat'));
    } else {
      const evidence=trait(q.trait);
      if(!finding && !reasoning) {
        const rule=atlas.key.find(v=>v.order===q.order)!;
        const selected=atlas.key.find(v=>v.order===chosen);
        const clue=trait(rule.trait_id);
        const linked=atlas.hotspots.some(h=>h.media_id===media[0].media_id && h.trait_id===rule.trait_id);
        const why=el('p',linked?
          tr('图中有经过标注的目级支持线索。','The photo has a checked mark for this order-level clue.'):
          tr('已标注的结构并非充分的目级依据。目名依据来源鉴定，以下特征需另行观察。','The marked anatomy alone cannot resolve the order. The reference is the observation record. Check this additional character if visible.'));
        why.append(' ',t(rule.question),' ',t(clue.limit));cite(rule.trait_id);output.append(why);
        if(selected && !correct) {
          output.append(el('p',order(selected.order)+' · '+t(selected.question)+' '+tr('这条线索没有在此图上核验为该目的支持证据。看不见不代表不存在。','This clue has not been verified here as evidence for that alternative. A hidden structure may still be present.')));
        }
      }
      review(media[0],q.trait,t(evidence.definition)+' '+t(evidence.limit));
      output.append(el('p',finding||reasoning?
        tr('此题核对局部结构，不能仅依此确定种。','Only the marked structure is scored. It cannot establish a species.'):
        tr('目名取自来源记录。局部结构只作为观察线索，不能据此确认物种。','The order comes from the source record. A local feature alone cannot identify the species.'),'caveat'));
      const exclude=el('details');exclude.open=!correct;
      exclude.append(el('summary',tr('其余选项如何区分','Distinguishing the alternatives')));
      for(const option of shuffled.filter(v=>v!==q.answer)){
        const tid=finding||reasoning?option:atlas.key.find(k=>k.order===option)!.trait_id;
        cite(tid);
        exclude.append(el('p',(reasoning?t(trait(tid).name):label(option))+' · '+t(trait(tid).definition)+' '+t(trait(tid).limit)));
      }
      output.append(exclude);
    }
    const sources=el('details');
    sources.append(el('summary',tr('科学资料','Scientific sources')));
    for(const id of refs){
      const ref=atlas.sources[id];
      const row=el('p');row.append(link(ref.title,ref.url));sources.append(row);
    }
    output.append(sources,action(tr('下一题','Next exercise')+' →',next,'btn btn--primary learn-next'));
    output.focus();
  }
  function step(){
    choices.replaceChildren();
    if(trail.length<shuffled.length){
      const id=shuffled[trail.length], key=atlas.key.find(v=>v.order===id)!;
      choices.append(el('p',(trail.length+1)+' / '+shuffled.length+' · '+t(key.question)),el('p',t(key.hint),'muted'));
      for(const v of ['yes','no','unknown'] as const){
        const b=action(v==='yes'?tr('符合','Observed'):v==='no'?tr('不符','Does not match'):tr('无法观察','Hidden'),
          ()=>{trail.push({id,value:v});step();});
        b.dataset.branch=v;choices.append(b);
      }
    }else{
      const supported=trail.filter(s=>s.value==='yes');
      const possible=trail.filter(s=>s.value!=='no');
      choices.append(el('p',tr('候选目。可修订路径或保留疑问。','Candidate orders. Revise the path or keep the result unresolved.')));
      for(const entry of possible){
        const b=action((supported.includes(entry)?'✓ ':'? ')+order(entry.id),()=>submit(entry.id));
        b.dataset.choice=entry.id;choices.append(b);
      }
      choices.append(action(tr('无法判断并查看依据','Unresolved · see evidence'),()=>submit('unknown'),'btn learn-unknown'));
    }
    if(trail.length)choices.append(action('↶ '+tr('上一步','Back'),()=>{trail.pop();step()},'btn learn-back'));
    const current=choices.querySelector('p')!;
    current.tabIndex=-1;
    current.setAttribute('aria-live','polite');
    if(frame.isConnected) current.focus({preventScroll:true});
  }
  if(blind){step();return;}
  for(const id of shuffled){
    const b=action(label(id),()=>submit(id),'btn learn-choice');
    b.dataset.choice=id;choices.append(b);
  }
}
