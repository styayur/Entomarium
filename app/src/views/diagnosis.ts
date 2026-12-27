import { buildMatrix, characters, diagnose, immatureAxes, type Judgment, matrixVersion } from '../core/diagnosis';
import { orderLabel, t } from '../core/i18n';
import { getDataset } from '../core/store';
import { verifiedData } from '../core/verified';
import type { Ecology, Geography } from './ecology';
import type { Media } from '../core/types';
import '../styles/diagnosis.css';
import { measurements } from './measures';

const tr=(zh:string,en:string)=>t({'zh-CN':zh,en});
function el<K extends keyof HTMLElementTagNameMap>(tag:K,value='',cls=''){
  const e=document.createElement(tag);
  e.textContent=value;e.className=cls;
  return e;
}
function action(name:string,run:()=>void){
  const b=el('button',name,'chip');b.type='button';b.onclick=run;return b;
}
function link(name:string,url:string){
  const a=el('a',name);a.href=url;
  if(url.startsWith('https:')){a.rel='noopener noreferrer';a.target='_blank';}
  return a;
}

function context(){
  const box=el('details','','diagnosis-context');
  box.append(el('summary',tr('按地点、生境或习性找参考记录','Find records by place, habitat or behaviour')));
  box.ontoggle=async()=>{
    if(!box.open||box.children.length>1)return;
    const status=el('p',tr('载入记录…','Loading records…'));box.append(status);
    try{
      const [eco,geo]=await Promise.all([verifiedData<Ecology>('ecology'),verifiedData<Geography>('geography')]);
      const filters=el('div','','matrix-fields');
      const menu=(name:string,options:[string,string][])=>{
        const label=el('label',name);
        const select=el('select');select.add(new Option(tr('不限','All'),''));
        options.forEach(([id,label])=>select.add(new Option(label,id)));
        label.append(select);filters.append(label);return select;
      };
      const place=menu(tr('大洲','Continent'),Object.entries(geo.continents).map(([k,v])=>[k,v.name]));
      const habitat=menu(tr('生境','Habitat'),Object.entries(eco.habitats).map(([k,v])=>[k,t(v)]));
      const topics=new Set(eco.facts.map(f=>f.topic));
      const role=menu(tr('生态资料','Ecology'),Object.entries({diet:tr('食性','Diet'),host:tr('寄主','Host'),
        pollination:tr('传粉','Pollination'),predation:tr('捕食','Predation'),mimicry:tr('拟态','Mimicry'),
        parasitism:tr('寄生','Parasitism'),activity:tr('活动时间','Activity'),seasonality:tr('活动季节','Seasonality'),oviposition:tr('产卵','Oviposition')}).filter(([k])=>topics.has(k)));
      const stage=menu(tr('观察虫态','Observed stage'),[['adult',tr('成虫','Adult')],['larva',tr('幼虫','Larva')],
        ['nymph',tr('若虫','Nymph')],['pupa',tr('蛹','Pupa')],['egg',tr('卵','Egg')]]);
      const list=el('div','','matrix-context-results');
      const documented=new Set([...geo.observations,...eco.facts].map(r=>r.taxon_id));
      const refresh=()=>{
        const located=new Set(geo.observations.filter(o=>String(o.continent)===place.value).map(o=>o.taxon_id));
        const taxa=new Map(getDataset().media.filter(m=>m.species&&documented.has(m.taxon_id)&&(!place.value||located.has(m.taxon_id)))
          .map(m=>[m.taxon_id,m.species]));
        const ds=getDataset();
        const observed=new Set(ds.media.filter(m=>m.life_stage===stage.value&&
          ds.taxonomy.imageObservations?.[m.media_id]?.view!=='trace').map(m=>m.taxon_id));
        const roles=new Set(eco.facts.filter(f=>f.topic===role.value).map(f=>f.taxon_id));
        const habitats=new Set(eco.facts.filter(f=>f.habitats.includes(habitat.value)).map(f=>f.taxon_id));
        const hits=[...taxa].filter(([id])=>(!role.value||roles.has(id))&&(!habitat.value||habitats.has(id))
          &&(!stage.value||observed.has(id)));
        status.textContent=hits.length+tr(' 种有相关记录。地点、习性可能来自不同观察或文献，未记录的种仍保留。',' species with contextual evidence. Localities and habits may come from different records. Missing records cannot exclude a species.');
        list.replaceChildren(...hits.slice(0,8).map(([id,name])=>link(name,'#/ecology?taxon='+encodeURIComponent(id))));
        list.append(link(tr('查看生态档案','Ecology archive'),'#/ecology?'+new URLSearchParams({
          continent:place.value,habitat:habitat.value,topic:role.value})));
      };
      filters.onchange=refresh;box.append(filters,list);refresh();
    }catch{status.textContent=tr('档案暂不可用，仍可使用形态检索。','Records unavailable. Morphological comparisons remain available.');}
  };
  return box;
}

export function matrixPanel(specimen?:Media){
  const ds=getDataset();
  const forms=buildMatrix(ds.atlas,ds.morphology);
  const panel=el('details','','matrix-panel');
  panel.append(el('summary',tr('多入口鉴定 · 比较可见结构','Multi-access key · Compare visible structures')));
  const fields=el('div','','matrix-fields');
  const history=el('div','','matrix-history');
  const status=el('p','','matrix-status');status.setAttribute('role','status');
  const output=el('div','','matrix-output');
  const trail:Judgment[]=[];
  const edits:{axis:string;before:Judgment[]}[]=[];
  const selects=new Map<string,HTMLSelectElement>();
  const name=(order:string)=>orderLabel(order,ds.orders.find(o=>o.name===order)!.zh);
  const hidden=tr('遮挡或未知','Hidden or unknown');
  const choose=(axis:string,value:string)=>{
    edits.push({axis,before:trail.slice()});
    const previous=trail.findIndex(a=>a.axis===axis);
    if(previous>=0)trail.splice(previous,1);
    if(value)trail.push({axis,value,evidence:value==='?'?'unknown':'observed'});
    render();
  };
  for(const [axis,character] of Object.entries(characters)){
    const label=el('label',tr(...character.name));
    const select=el('select');select.dataset.axis=axis;
    select.add(new Option(tr('未记录','Unrecorded'),''));
    for(const [value,text] of Object.entries(character.values))select.add(new Option(tr(...text),value));
    if(axis!=='stage')select.add(new Option(hidden,'?'));
    select.onchange=()=>{
      choose(axis,select.value);
      if(axis==='stage'){
        // Switching to fewer fields can leave the focused control under the sticky header.
        requestAnimationFrame(()=>{
          const bottom=document.querySelector('.topbar')?.getBoundingClientRect().bottom??0;
          if(select.isConnected&&select.getBoundingClientRect().top<bottom+12)
            select.scrollIntoView({block:'start',behavior:'instant'});
        });
      }
    };
    selects.set(axis,select);label.append(select);fields.append(label);
    if(axis==='wing'){
      const hint=el('small',tr('先看清前翅的基部和边缘。只见透明翅、无法区分前后翅时，选“遮挡或未知”。',
        'Check the forewing base and edge. If you only see a clear wing and cannot distinguish it from the hindwing, choose Hidden or unknown.'));
      hint.id='forewing-help';
      select.setAttribute('aria-describedby',hint.id);
      select.setAttribute('aria-label',tr(...character.name));
      label.append(hint);
    }
  }
  function render(){
    const immature=trail.find(item=>item.axis==='stage')?.value==='immature';
    for(const [key,select] of selects){
      select.value=trail.find(item=>item.axis===key)?.value??'';
      select.closest('label')!.hidden=key!=='stage'&&immatureAxes.has(key)!==immature;
    }
    // Preserve drafts and undo history separately from the currently applicable evidence.
    const active=trail.filter(x=>x.axis==='stage'||immatureAxes.has(x.axis)===immature);
    const result=diagnose(forms,active);
    history.replaceChildren();output.replaceChildren();
    for(const item of active){
      const c=characters[item.axis];
      const b=action(tr(...c.name)+' · '+(item.value==='?'?hidden:tr(...c.values[item.value]))+' ×',()=>{
        choose(item.axis,'');focusAxis(item.axis);
      });
      history.append(b);
    }
    if(edits.length)history.append(action(tr('撤销上一步','Undo last'),()=>{
      const edit=edits.pop()!;
      trail.splice(0,trail.length,...edit.before);
      render();focusAxis(edit.axis);
    }));
    if(!result.applicable){
      status.textContent=tr('无法可靠鉴定。请先确认虫态，未成虫或不确定时暂停成虫推理。','Cannot identify reliably. Confirm the stage. Adult comparisons stop for immature or uncertain stages.');
      output.append(link(tr('比较虫态','Compare stages'),'#/ontogeny?observations='+encodeURIComponent(specimen?.taxon_id??'')));
      if(immature){
        output.append(el('p',tr('仅显示未成虫资料。以下线索可能见于多个目，不据此排除或判定分类群。',
          'Immature references only. These clues may occur in several orders and cannot exclude or determine a taxon.')));
        for(const {claim} of result.reading){
          const item=el('p',name(claim.order!)+' · '+t(claim.scope)+' ','matrix-reading');
          for(const ref of claim.sources)item.append(link(ref.title,ref.url),' ');
          output.append(item);
        }
      }
      return;
    }
    status.textContent=(result.tentative?tr('暂定目级候选','Tentative order')+' · '+name(result.tentative):
      tr('无法可靠鉴定','Cannot identify reliably'))+' · '+result.supported.length+tr(' 个形态有支持，',' supported forms, ')+
      (forms.length-result.retained.length)+tr(' 个典型形态有冲突。',' conflicting forms.');
    const n=result.next;
    if(n)output.append(action(tr('建议观察','Inspect next')+' · '+tr(...characters[n.axis].name)+
        ' ('+n.known+tr(' 个形态有记录，',' forms documented, ')+n.states+tr(' 种状态',' states')+')',
      ()=>selects.get(n.axis)?.focus()));
    if(n?.splitPairs){
      const compare=el('div','','matrix-contrast');
      output.append(el('p',tr('这种结构能区分的候选代表型对数','Pairs of supported forms separated by this feature')+' · '+n.splitPairs));
      for(const {order,cell} of n.contrast){
        const item=el('section');
        item.append(el('strong',name(order)),el('p',tr(...characters[n.axis].values[cell.value])),
          el('p',t(cell.claim.scope),'muted'));
        for(const ref of cell.claim.sources)item.append(link(ref.title,ref.url),' ');
        compare.append(item);
      }
      output.append(compare);
    }
    const label=el('p',tr('优先比较有明确相异状态的候选，其次考虑有记录的状态数。只排除与证据冲突的代表型，无法由此确定物种。',
      'Compare distinct states in supported forms first, then consider the number of documented states. Conflicts only exclude reference forms. This key cannot resolve species.'),'muted');
    output.append(label);
    for(const candidate of [...result.supported,...result.candidates.filter(c=>
      !result.supported.includes(c)&&(c.conflicts.length||c.matches.length))]){
      const box=el('details');
      const conflict=candidate.conflicts.length>0;
      const prefix=conflict?tr('冲突','Conflict'):result.supported.includes(candidate)?tr('支持','Support'):tr('生态线索','Context');
      const rank=result.ranked.find(r=>r.order===candidate.order);
      box.append(el('summary',name(candidate.order)+' · '+prefix+(rank?' · '+rank.axes+tr(' 项结构',' structures'):'')));
      for(const cell of [...candidate.conflicts,...candidate.matches]){
        const character=characters[cell.axis];
        const source=cell.claim;
        const para=el('p',(candidate.conflicts.includes(cell)?'× ':'+ ')+tr(...character.name)+' · '+
          tr(...character.values[cell.value])+(cell.evidence==='variable'?tr('（类群内有变化）',' (variable)'):''));
        para.append(el('span',' — '+t(source.scope)+' '));
        for(const ref of source.sources)para.append(link(ref.title,ref.url),' ');
        box.append(para);
      }
      if(candidate.unresolved.length)box.append(el('p',tr('未判定','Unresolved')+' · '+
        candidate.unresolved.map(k=>tr(...characters[k].name)).join(' / ')));
      const mark=ds.atlas.hotspots.find(h=>h.trait_id===candidate.trait&&h.order===candidate.order);
      box.append(link(tr('术语与定位','Term and marked examples'),'#/morphology?trait='+candidate.trait+
        (mark?'&media='+encodeURIComponent(mark.media_id):'')));
      if(!conflict&&ds.taxonomy.families.some(f=>f.order===candidate.order))
        box.append(' · ',link(tr('比较代表科','Compare families'),'#/family?order='+candidate.order));
      if(!conflict&&result.supported.includes(candidate)){
        const pairs=ds.morphology.pairs.filter(p=>[p.left.order,p.right.order].includes(candidate.order));
        for(const pair of pairs){
          const other=pair.left.order===candidate.order?pair.right.order:pair.left.order;
          const entry=el('p',tr('易混对照','Look-alikes')+' · ');
          entry.append(link(tr(pair.zh,pair.en),'#/comparison?pair='+encodeURIComponent(pair.id)));
          if(!forms.some(f=>f.order===other))entry.append(tr('（检索表范围外）',' (outside key)'));
          box.append(entry);
        }
      }
      output.append(box);
    }
    const unknown=result.retained.filter(c=>!c.matches.length);
    if(unknown.length)output.append(el('p',tr('证据不足，保留','Retained without evidence')+' · '+unknown.map(c=>name(c.order)).join(' / '),'muted'));
  }
  function focusAxis(axis:string){
    const field=selects.get(axis)!;
    (field.closest('label')!.hidden?selects.get('stage')!:field).focus();
  }
  panel.append(el('p',tr('按任意顺序记录。只选能确认的状态，文献特征与本次观察分开。','Enter confirmed states in any order. Literature describes reference forms, separate from your observations.')+' · v'+matrixVersion),
    fields,history,status,output,context(),measurements(),
    link(tr('练习判断证据是否充分','Practise judging evidence'),'#/practice?kind=custom&topic=evidence'));
  render();
  return panel;
}
