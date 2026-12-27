import { topology } from '../core/phylogeny';
import { forms, stages } from '../core/cycles';
import { getDataset, getMedia } from '../core/store';
import { recordPractice, sessionJournal, saveJournal, type Journal } from '../core/learning';
import { ancestry, buildSession, ranks, tr, type Settings, type Task } from '../core/session';
import { verifiedData } from '../core/verified';
import type { Bank } from './practice';
import type { Ecology } from './ecology';
import { createImageViewer } from '../components/imageView';
import { credit } from './morphology';
import '../styles/custom.css';

function el<K extends keyof HTMLElementTagNameMap>(tag:K,text='',cls='') {
  const node=document.createElement(tag);
  node.textContent=text;node.className=cls;
  return node;
}
function button(label:string,click:()=>void,cls='btn') {
  const node=el('button',label,cls);node.type='button';node.onclick=click;return node;
}
function link(label:string,href:string){
  const a=el('a',label);a.href=href;return a;
}
export function customPractice(root:HTMLElement) {
  const ds=getDataset(), paths=ancestry(ds.taxonomy.nodes);
  const box=el('section','','session'), header=el('header','','learn-head');
  header.append(el('h2',tr('自定义练习','Custom practice'),'section-title'),link(tr('辨识练习','Practice'),'#/practice'),link(tr('学习记录','Progress'),'#/progress'));
  const status=el('p','','muted');status.setAttribute('role','status');
  const form=el('div','','session-grid'), tree=el('div','','scope'), controls=el('div','','settings');
  const list=el('div','','scope-tree'), search=el('input'), scopeCount=el('b');
  search.type='search';search.placeholder=tr('搜索学名、中文名','Search scientific or Chinese names');
  search.setAttribute('aria-label',search.placeholder);
  const selection=new Set(paths.keys());
  const nodes=ds.taxonomy.nodes.filter(n=>n.count>0);
  const children=new Map<string,typeof nodes>();
  const descendants=new Map<string,string[]>();
  for(const node of nodes){
    if(!node.parent)continue;
    const branch=children.get(node.parent)??[];
    branch.push(node);
    children.set(node.parent,branch);
  }
  for(const [id,path] of paths)for(const n of path.values()){
    const ids=descendants.get(n.id)??[];
    ids.push(id);
    descendants.set(n.id,ids);
  }
  const rows:{box:HTMLInputElement;ids:string[]}[]=[];
  function sync(){
    scopeCount.textContent=selection.size+' / '+paths.size+' '+tr('种','species');
    for(const {box,ids} of rows){
      const n=ids.filter(id=>selection.has(id)).length;
      box.checked=n===ids.length;box.indeterminate=n>0&&n<ids.length;
    }
  }
  function addBranch(id:string,parent:HTMLElement){
    for(const n of children.get(id)??[]){
      const ids=descendants.get(n.id)??[];
      if(!ids.length)continue;
      const line=el('div','','scope-line'), box=el('input'), label=el('label');
      const title=[n.zh,n.name].filter(Boolean).join(' · ');
      box.type='checkbox';box.dataset.taxon=n.id;
      box.onchange=()=>{for(const k of ids)if(box.checked)selection.add(k);else selection.delete(k);sync();};
      rows.push({box,ids});label.append(box,title);
      line.append(label);parent.append(line);
      if(n.rank!=='species'){
        const group=el('div');group.hidden=true;
        const toggle=button('＋',()=>{group.hidden=!group.hidden;toggle.textContent=group.hidden?'＋':'−';toggle.setAttribute('aria-expanded',String(!group.hidden));},'scope-toggle');
        toggle.setAttribute('aria-label',title);toggle.setAttribute('aria-expanded','false');
        line.prepend(toggle);parent.append(group);addBranch(n.id,group);
      }
    }
  }
  addBranch(nodes.find(n=>n.rank==='class')!.id,list);
  search.oninput=()=>{
    const query=search.value.toLowerCase().trim();
    for(const row of list.querySelectorAll<HTMLElement>('.scope-line')){
      const parent=row.parentElement!;
      if(parent!==list)parent.hidden=true;
      row.hidden=!!query;
      const toggle=row.querySelector('button');
      if(toggle){toggle.setAttribute('aria-expanded','false');toggle.textContent='＋';}
    }
    if(!query)return;
    for(const line of list.querySelectorAll<HTMLElement>('.scope-line')){
      if(!line.textContent?.toLowerCase().includes(query))continue;
      line.hidden=false;
      for(let group=line.parentElement!;group!==list;group=group.parentElement!){
        group.hidden=false;
        const above=group.previousElementSibling as HTMLElement;
        above.hidden=false;const toggle=above.querySelector('button')!;
        toggle.textContent='−';toggle.setAttribute('aria-expanded','true');
      }
      const children=line.nextElementSibling;
      if(children&&!children.matches('.scope-line'))children.querySelectorAll<HTMLElement>('.scope-line').forEach(item=>item.hidden=false);
    }
  };
  tree.append(scopeCount,button(tr('全选','All'),()=>{paths.forEach((_,id)=>selection.add(id));sync();}),
    button(tr('清空','Clear'),()=>{selection.clear();sync();}),search,list);
  sync();
  const fields=new Map<string,HTMLSelectElement>();
  function select(key:string,title:string,values:Record<string,string>){
    const label=el('label',title), node=el('select');node.name=key;
    for(const [id,text] of Object.entries(values))node.add(new Option(text,id));
    label.append(node);controls.append(label);fields.set(key,node);
    return node;
  }
  const topics={evidence:tr('观察证据是否充分','Evidence sufficiency'),identify:tr('标本辨识','Identification'),taxonomy:tr('分类学','Taxonomy'),morphology:tr('形态学','Morphology'),ecology:tr('生态学','Ecology'),stage:tr('虫态辨识','Stages'),cycle:tr('生命周期','Life cycles'),phylogeny:tr('演化关系','Phylogeny'),contrast:tr('比较形态','Comparative form'),mixed:tr('混合','Mixed')};
  const topic=select('topic',tr('内容','Topic'),topics);
  const rank=select('rank',tr('辨识层级','Identify to'),ranks());
  const format=select('format',tr('题型','Format'),{any:tr('自动','Automatic'),sequence:tr('排序','Sequence'),choice:tr('单选','Choice'),typed:tr('学名填答','Scientific name')});
  const level=select('level',tr('难度','Difficulty'),{basic:tr('基础','Basic'),advanced:tr('进阶','Advanced')});
  const review=select('review',tr('选题','Selection'),{all:tr('全部','All'),errors:tr('上次答错','Last missed'),weak:tr('薄弱点 < 75%','Weak topics < 75%')});
  const stageFilter=select('stage',tr('发育阶段','Stage'),{'':tr('不限','Any'),...stages()});
  const formFilter=select('form',tr('变态类型','Development'),{'':tr('不限','Any'),...forms()});
  const params=new URLSearchParams(location.hash.split('?')[1]);
  if(params.get('topic')==='evidence')topic.value='evidence';
  if(params.get('topic')==='cycle'){
    topic.value='cycle';
    const tid=params.get('taxon');
    if(tid&&paths.has(tid)){selection.clear();selection.add(tid);sync();}
  }
  const model=ds.taxonomy.phylogeny;
  const hypothesis=select('hypothesis',tr('有翅类假说','Wing hypothesis'),Object.fromEntries(model.hypotheses.map(v=>[v.id,v.id])));
  const branch=select('branch',tr('演化分支','Clade'),{});
  function choices(selected:string){
    branch.replaceChildren(new Option(tr('不限','Any'),''));
    const phy=topology(ds.taxonomy,hypothesis.value);
    for(const [id] of phy.paths)if(phy.internal.has(id))branch.add(new Option(id,id));
    branch.value=selected;
    if(branch.selectedIndex===-1)branch.value='';
  }
  hypothesis.onchange=()=>choices(branch.value);
  if(params.get('topic')==='phylogeny')topic.value='phylogeny';
  if(model.hypotheses.some(h=>h.id===params.get('hypothesis')))hypothesis.value=params.get('hypothesis')!;
  choices(params.get('branch')||'');
  const count=el('input'),unseen=el('input'),name=el('input');
  count.type='number';count.min='1';count.max='100';count.value='10';count.name='count';
  unseen.type='checkbox';unseen.name='unseen';
  const qty=el('label',tr('题数','Questions')),fresh=el('label','','wide');
  qty.append(count);fresh.append(unseen,tr('仅未见的训练观察（排除同次观察的其他角度和迁移题）','Unseen training observations only, excluding other views and transfer items'));
  name.placeholder=tr('为配置命名','Preset name');name.maxLength=55;name.setAttribute('aria-label',name.placeholder);
  function settings():Settings{
    return {branch:branch.value,hypothesis:hypothesis.value,stage:stageFilter.value,form:formFilter.value,taxa:[...selection],topic:topic.value,rank:rank.value as Settings['rank'],level:level.value,
      format:format.value,review:review.value,unseen:unseen.checked,count:count.valueAsNumber};
  }
  function restore(c:Settings){
    selection.clear();for(const k of c.taxa)if(paths.has(k))selection.add(k);
    for(const [key,input] of fields)input.value=String(c[key as keyof Settings]??input.options[0].value);
    choices(c.branch||'');
    count.value=String(c.count);unseen.checked=c.unseen;sync();
    form.scrollIntoView({block:'nearest'});
  }
  let journal:Journal={saved:[],history:[]};
  let protectedJournal=false;
  try { journal=sessionJournal(); }
  catch { protectedJournal=true;status.textContent=tr('旧记录无法读取，已保护原件。','Previous sessions unavailable. Original records protected.'); }
  const history=el('div','','session-history');
  function save(){
    if(protectedJournal){
      status.textContent=tr('旧记录已保护，本次仅在内存中保存。','Original sessions protected. Current changes stay in memory.');
      records();return;
    }
    if(!saveJournal(journal))status.textContent=tr('存储不可用，本次记录暂存内存。','Storage unavailable. Session kept in memory.');
    records();
  }
  function records(){
    history.replaceChildren();
    for(const entry of journal.saved){
      const row=el('div');
      row.append(button(entry.name,()=>{restore(entry.settings);name.value=entry.name;}),
        button(tr('删除','Delete'),()=>{journal.saved=journal.saved.filter(v=>v!==entry);save();}));
      history.append(row);
    }
    if(journal.history.length){
      const past=el('details');
      past.append(el('summary',tr('最近练习 · 点击复用','Recent sessions · select to reuse')));
      for(const h of journal.history)past.append(button(new Date(h.date).toLocaleString()+' · '+h.score+' / '+h.total,()=>restore(h.settings)));
      history.append(past);
    }
  }
  records();
  const start=button(tr('开始练习','Start')+' →',async()=>{
    if(!count.reportValidity()||!count.value)return;
    const config=settings();start.disabled=true;
    try{
      const [bank,eco]=await Promise.all([verifiedData<Bank>('practice'),verifiedData<Ecology>('ecology')]);
      const queue=buildSession(ds,bank,eco.supplement,config,eco.ontogeny);
      if(!box.isConnected)return;
      status.textContent=queue.length<config.count?
        tr('符合条件的题目不足，仅有 '+queue.length+' 道。可调整范围、层级或题型。','Only '+queue.length+' eligible questions. Adjust scope, rank or format.'):'';
      if(!queue.length)return;
      again.hidden=false;form.hidden=true;history.hidden=true;
      let index=0,score=0;
      function next(){
        stage.replaceChildren();
        if(index===queue.length){
          journal.history.unshift({settings:config,date:Date.now(),score,total:index});
          journal.history.length=Math.min(journal.history.length,30);save();
          status.textContent=tr('完成 · 答对 ','Completed · correct ')+score+' / '+index;
          again.hidden=true;form.hidden=false;history.hidden=false;start.focus();return;
        }
        const q=queue[index++];
        stage.append(el('h3',index+' / '+queue.length+' · '+topics[q.mode as keyof typeof topics]));
        showTask(stage,q,ok=>{score+=Number(ok);next();});
      }
      next();
    }catch(err){console.error(err);status.textContent=tr('无法核验题库，请联网刷新。','Unable to verify exercises. Reconnect and reload.');}
    finally{start.disabled=false;}
  },'btn btn--primary session-start');
  const stage=el('div');
  const again=button(tr('调整范围','Change scope'),()=>{
    stage.replaceChildren();form.hidden=false;history.hidden=false;again.hidden=true;
    status.textContent='';start.focus();
  });
  again.hidden=true;
  controls.append(qty,fresh,el('small',tr('进阶要求近缘四选一、结构推理或关系判断。填答仅用于标本和分类，分类题请选择种以上层级。','Advanced uses four close relatives, anatomical reasoning or relationships. Type names for identification and taxonomy. For taxonomy choose a rank above species.'),'wide'),
    start, name,button(tr('保存配置','Save preset'),()=>{
      if(!name.value.trim()||!count.reportValidity()||!count.value){name.focus();return;}
      journal.saved=[{name:name.value.trim(),settings:settings()},...journal.saved.filter(v=>v.name!==name.value.trim())].slice(0,20);
      save();
    }));
  form.append(tree,controls);box.append(header,status,form,history,stage,again);root.append(box);
}

function showTask(root:HTMLElement,q:Task,next:(correct:boolean)=>void){
  const panel=el('div','',q.mediaIds.length?'learn-panel':''),controls=el('div','','learn-controls');
  const m=getMedia(q.mediaIds[0]);
  if(m){
    const spot=getDataset().atlas.hotspots.find(h=>h.id===q.spot);
    const photo=createImageViewer(m,{showFull:true,marks:spot?[{...spot,label:tr('观察此处','Inspect here')}]:[]});
    photo.querySelector('img')!.alt=tr('待辨识标本','Unidentified specimen');
    panel.append(photo);
  }
  const prompt=el('h3',q.prompt,'learn-prompt'),answers=el('div','','learn-options'),feedback=el('div','','learn-feedback');
  controls.append(prompt,answers,feedback);panel.append(controls);root.append(panel);prompt.tabIndex=-1;prompt.focus();
  function submit(id:string){
    const right=id===q.answer;
    const label=(key:string)=>q.options.find(([k])=>k===key)![1];
    recordPractice(q,right,id);
    answers.replaceChildren();
    const result=el('h3',(right?tr('正确','Correct'):tr('再看一次','Look again'))+' · '+(q.sequence?q.sequence.map(label).join(" → "):label(q.answer)));
    result.dataset.correct=String(right);result.tabIndex=-1;
    feedback.append(result,el('p',q.detail));
    if(m)feedback.append(credit(m),link(tr('标本工作台','Specimen study'),'#/study?media='+encodeURIComponent(m.media_id)));
    for(const source of q.refs)feedback.append(el('br'),link(source.title,source.url));
    feedback.append(el('br'),button(tr('继续','Continue')+' →',()=>next(right),'btn learn-next'));result.focus();
  }
  if(q.sequence){
    const order:string[]=[];
    const draw=()=>{
      const line=el('p',order.map(k=>stages()[k]).join(' → '));
      line.setAttribute('aria-live','polite');answers.replaceChildren(line);
      for(const [id,label] of q.options){
        if(!order.includes(id))answers.append(button(label,()=>{order.push(id);draw();},'btn sequence-step'));
      }
      if(order.length===q.options.length)answers.append(button(tr('核对顺序','Check order'),()=>submit(order.join('.')),'btn sequence-submit'));
      if(order.length)answers.append(button(tr('撤回一步','Undo'),()=>{order.pop();draw();}));
      answers.querySelector('button')?.focus({preventScroll:true});
    };
    draw();
  }else if(q.typed){
    const input=el('input');input.placeholder=tr('输入拉丁学名','Scientific name');input.setAttribute('aria-label',input.placeholder);
    const check=()=>submit(q.options.find(([,v])=>v.toLowerCase()===input.value.trim().toLowerCase())?.[0]||'unknown');
    input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)check();};
    answers.append(input,button(tr('核对','Check'),check));
  }else for(const [id,label] of q.options)answers.append(button(label,()=>submit(id),'btn learn-choice'));
}
