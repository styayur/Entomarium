import {compareFamilies,terms,profiles,type Measures,type ReviewState} from '../core/families';
import type {Key,Observation} from '../core/scientia';
import type {Stage} from '../core/ontology';
import {t} from '../core/i18n';
import {getDataset} from '../core/store';

const tr=(zh:string,en:string)=>t({'zh-CN':zh,en});
function el<K extends keyof HTMLElementTagNameMap>(tag:K,text=''){
  const node=document.createElement(tag);node.textContent=text;return node;
}
const numeric=/^(a\d+|pronotumRatio|wingAngle)/;
export function familyPanel(key:Key,refresh:()=>void){
  const references=new Map<string,string>();
  for(const m of getDataset().media)if(m.family&&m.life_stage==='adult'&&!references.has(m.family))
    references.set(m.family,m.media_id);
  const box=el('details'),list=el('div'),inputs=el('div'),filter=el('input'),hint=el('p');
  const observed=new Map<string,ReviewState>();
  const name=(f:string)=>{
    const [zh,en]=terms.get(f)??key.labels.get(f)!;
    return tr(zh,en);
  };
  const search=el('label',tr('按科名或结构查找','Find a family or structure'));
  filter.type='search';search.append(filter);
  inputs.className='matrix-fields';
  const measures:Measures={};
  const fields=([['segments',tr('单根触角节数','Antennomeres')],
    ['ratio',tr('前胸背板宽 / 含眼头宽','Pronotum / head width')],
    ['angle',tr('前翅后角（度）','Forewing posterior angle (°)')]] as const).map(([key,title])=>{
    const field=el('input'),label=el('label',title);
    field.placeholder=key==='segments'?'10–12':key==='angle'?'115–125':'1.7–1.9';
    field.onchange=()=>{
      const text=field.value.trim();
      const match=/^(\d+(?:\.\d+)?)\s*(?:[-–]\s*(\d+(?:\.\d+)?))?$/.exec(text);
      if(!text)delete measures[key];
      else measures[key]={min:Number(match?.[1]),max:Number(match?.[2]??match?.[1])};
      refresh();
    };
    label.append(field);inputs.append(label);return field;
  });
  const metric=el('details');
  metric.append(el('summary',tr('测量值或区间','Measurements or ranges')),inputs);
  box.append(el('summary',tr('科级结构比较','Compare family traits')+' · '+profiles.length),
    el('p',tr('限成虫。按照片和已记录结构提示可比较的科。完整吻合也只供核对，未列出的科仍有可能。',
      'Adults only. Photographs and observations suggest families to inspect. Even complete matches need verification. Other families remain possible.')),
    search,metric,hint,list);
  const choices:[ReviewState|'',string][]=[['',tr('未记录','Unrecorded')],['confirmed',tr('已核实','Confirmed')],
    ['uncertain',tr('不确定','Uncertain')],['hidden',tr('被遮挡','Hidden')],['variable',tr('有变异','Variable')],
    ['inapplicable',tr('不适用','Inapplicable')],['contradiction',tr('记录矛盾','Contradictory records')]];
  let draw=()=>{};
  filter.oninput=()=>draw();
  box.ontoggle=()=>{if(box.open)draw();};
  function update(stage:Stage,order:string|null,visual:string[],facts:Observation[]){
    const evidence=new Map(observed);
    for(const o of facts)if(o.quality==='confirmed')evidence.set(o.feature,'confirmed');
    const r=compareFamilies(stage,order,visual,evidence,measures);
    draw=()=>{
      const previous=new Set([...list.querySelectorAll('details[open]')].map(x=>x.id));
      list.replaceChildren();
      hint.textContent=r.invalid?tr('请核对数值、单位和区间顺序。','Check values, units and interval order.'):
        r.conflict?tr('观察有矛盾，先复查记录。','Resolve contradictory observations first.'):
        r.next?tr('可区分的结构','Compare')+' · '+r.next.features.map(name).join(' / '):'';
      const q=filter.value.trim().toLowerCase();
      for(const row of r.rows){
        if(q&&![row.order,row.family,...row.checks.map(name)].join(' ').toLowerCase().includes(q))continue;
        const line=el('details');line.id='family-'+row.family;line.open=previous.has(line.id);
        const state=!row.compatible?tr('目级冲突','Order conflict'):row.different.length?tr('与参考型有差异','Differs'):
          row.complete?tr('参考型吻合','Profile matched'):row.proposed?tr('图像候选','Visual candidate'):row.order;
        line.append(el('summary',row.family+' · '+state+' · '+row.matches.length+'/'+row.checks.length));
        const checks=el('div');checks.className='matrix-fields';
        for(const f of row.checks){
          const label=el('label',name(f));
          if(numeric.test(f)||key.labels.has(f)){
            label.append(el('small',row.matches.includes(f)?tr('已记录','Recorded'):row.different.includes(f)?
              tr('有差异','Different'):row.uncertain.includes(f)?tr('不确定','Uncertain'):numeric.test(f)?
              tr('请在测量栏填写','Use measurements'):tr('请在可见结构中填写','Use visible structures')));
          }else{
            const select=el('select');
            for(const [value,text] of choices)select.add(new Option(text,value));
            select.value=observed.get(f)??'';
            select.onchange=()=>{
              if(select.value)observed.set(f,select.value as ReviewState);else observed.delete(f);
              refresh();
              document.getElementById(line.id)?.querySelector('summary')?.focus();
            };
            label.append(select);
          }
          checks.append(label);
        }
        const a=el('a','NC State · '+row.order+' / '+row.family);
        a.href=row.url;a.target='_blank';a.rel='noopener noreferrer';
        line.append(checks,a);
        const id=row.localTaxon&&references.get(row.family);
        if(id){
          const local=el('a',tr('查看馆藏成虫及署名','Inspect an adult and its attribution'));
          local.href='#/morphology?media='+encodeURIComponent(id);
          line.append(' · ',local);
        }else if(!row.localTaxon)line.append(el('small',tr('本地分类表尚无对应科。','No match in the local family list.')));
        list.append(line);
      }
      if(!list.childElementCount)list.append(el('p',tr('暂无匹配的参考型。','No reference forms match.')));
    };
    if(box.open)draw();
    return r;
  }
  function reset(){
    observed.clear();filter.value='';list.replaceChildren();
    for(const k of Object.keys(measures))delete measures[k as keyof Measures];
    for(const field of fields)field.value='';
  }
  return {box,reset,update,notes:()=>({observed:Object.fromEntries(observed),measures})};
}
