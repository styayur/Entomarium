import reference from '../../../data/morphology/odontraits.json' with {type:'json'};
import { tr } from '../core/session';
import { getDataset } from '../core/store';

export function intervalMatches(length:number, tolerance:number, stage:'adult_mm'|'exuvia_mm'){
  if(!Number.isFinite(length)||length<=0||!Number.isFinite(tolerance)||tolerance<0||tolerance>=length)return [];
  return reference.rows.filter(r=>{
    const interval=r[stage];
    return interval && interval[0]<=length+tolerance && length-tolerance<=interval[1];
  });
}

export function measurements(){
  const panel=document.createElement('details');
  panel.className='measure-context';
  const title=document.createElement('summary');
  title.textContent=tr('蜻蜓与豆娘 · 比较欧洲量度记录','Dragonflies and damselflies · European size records');
  const control=document.createElement('div');
  control.className='matrix-fields';
  const stage=document.createElement('select');
  stage.add(new Option(tr('成虫体长','Adult body length'),'adult_mm'));
  stage.add(new Option(tr('末龄蜕壳总长','Final exuvia length'),'exuvia_mm'));
  const size=document.createElement('input'),margin=document.createElement('input');
  for(const input of [size,margin]){
    input.type='number';input.step='any';input.min='0';input.inputMode='decimal';
  }
  margin.value='0';
  const field=(name:string,input:HTMLElement)=>{
    const label=document.createElement('label');label.append(name,input);control.append(label);
  };
  field(tr('量度对象','Measure'),stage);field(tr('长度（毫米）','Length (mm)'),size);
  field(tr('测量误差 ±（毫米）','Uncertainty ± (mm)'),margin);
  const note=document.createElement('p'),summary=document.createElement('p'),list=document.createElement('div');
  summary.setAttribute('role','status');
  note.textContent=tr('限欧洲参考记录。豆娘蜕壳总长含尾鳃。只列出与测量范围相交的文献区间，不能据此判定或排除物种。',
    'European reference data. Damselfly exuviae include caudal lamellae. Overlapping ranges cannot confirm or exclude a species.');
  const names=new Map(getDataset().taxonomy.nodes.map(n=>[n.id,n]));
  const show=()=>{
    list.replaceChildren();
    const key=stage.value==='adult_mm'?'adult_mm':'exuvia_mm';
    const n=size.valueAsNumber, err=margin.valueAsNumber;
    const rows=intervalMatches(n,err,key);
    const missing=reference.rows.filter(r=>!r[key]).length;
    if(!Number.isFinite(n)||n<=0||!(err>=0&&err<n)){
      summary.textContent=tr('输入正长度和小于长度的非负误差。','Enter a positive length and a non-negative uncertainty smaller than the length.');return;
    }
    summary.textContent=rows.length+tr(' 个参考区间重叠，缺测 ',' overlapping ranges. No data for ')+missing+
      tr(' 种。未命中时请核对量度对象与单位。',' species. If none match, check the structure and units.');
    for(const row of rows){
      const item=document.createElement('p'),link=document.createElement('a');
      const node=names.get(row.taxon)!;
      const genus=names.get(node.parent!)!;
      link.href='#/ecology?taxon='+encodeURIComponent(row.taxon);
      link.textContent=row.name;
      item.append(names.get(genus.parent!)!.name+' · ',link,' · '+row[key]!.join('–')+' mm');
      list.append(item);
    }
  };
  const ref=document.createElement('a');ref.href=reference.source;ref.target='_blank';ref.rel='noopener noreferrer';
  ref.textContent=reference.title+' · De Knijf et al. · CC BY 4.0';
  control.oninput=show;panel.append(title,control,note,summary,list,ref);show();
  return panel;
}
