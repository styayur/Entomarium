import {indexGraph,relations,type Concept} from '../core/ontology';
import {t} from '../core/i18n';
import graphURL from '../../../data/morphology/knowledge.json?url';

const tr=(zh:string,en:string)=>t({'zh-CN':zh,en});
export function ontologyBrowser(show:(id:string)=>void){
  const panel=document.createElement('details');
  panel.className='ontology-panel';
  const title=document.createElement('summary');
  title.textContent=tr('解剖本体与证据链','Anatomy and evidence');
  const results=document.createElement('div'),detail=document.createElement('div');
  const field=document.createElement('input');
  field.type='search';field.placeholder=tr('结构、英文或 OBO 编号','Structure, English term or OBO ID');
  field.setAttribute('aria-label',field.placeholder);
  const download=document.createElement('a');
  download.href=graphURL;download.download='entomarium.jsonld';
  download.textContent=tr('下载知识图谱','Download graph')+' · JSON-LD';
  panel.append(title,field,results,detail,download);
  const button=(label:string,run:()=>void)=>{
    const b=document.createElement('button');b.className='chip';b.type='button';b.textContent=label;b.onclick=run;return b;
  };
  let loaded=false;
  panel.ontoggle=async()=>{
    if(!panel.open||loaded)return;
    loaded=true;
    try{
      const response=await fetch(graphURL);
      if(!response.ok)throw Error();
      const graph=indexGraph((await response.json())['@graph']);
      const label=(n:Concept)=>n.zh&&n.label?tr(n.zh,n.label):n.label??n.title??n['@id'];
      function select(n:Concept){
        const heading=document.createElement('h4');
        heading.textContent=label(n)+' · '+(n.code??n['@type']);
        detail.replaceChildren(heading,n.definition??'');
        const criteria=[n.order,n.stage,n.sex==='male'?tr('仅雄性','Males only'):n.sex,n.status].filter(Boolean);
        if(criteria.length){
          const p=document.createElement('p');p.textContent=criteria.join(' · ');detail.append(p);
        }
        if(n.statement)detail.append(tr(n.statement.zh??'',n.statement.en??''));
        for(const note of [n.scope,n.limit])if(note){
          const p=document.createElement('p');p.textContent=note;detail.append(p);
        }
        for(const ref of n.citations??[])if(ref.url.startsWith('https://')){
          const a=document.createElement('a');a.href=ref.url;a.textContent=ref.title;detail.append(a);
        }
        if(n.trait)detail.append(button(tr('查阅图解','Open glossary'),()=>show(n.trait!)));
        const mid=n.media??(n['@type']==='Region'?graph.nodes.get(n.source![0])?.media:undefined);
        if(mid){
          const trait=n.depicts&&graph.nodes.get(n.depicts[0])?.trait;
          const a=document.createElement('a');
          a.href='#/morphology?media='+encodeURIComponent(mid)+(trait?'&trait='+encodeURIComponent(trait):'');
          a.textContent=tr('查看馆藏与署名','View credited specimen');detail.append(a);
        }else if(n.url?.startsWith('https://')){
          const a=document.createElement('a');a.href=n.url;a.textContent=n.url;detail.append(a);
        }
        for(const rel of relations){
          const out=(n[rel]??[]).map(id=>graph.nodes.get(id)!);
          const incoming=graph.reverse.get(n['@id'])?.get(rel)??[];
          for(const [direction,list] of [['→',out],['←',incoming]] as const){
            if(!list.length)continue;
            const line=document.createElement('p');line.textContent=direction+' '+rel+' ';
            for(const m of list)line.append(button(label(m),()=>select(m)));
            detail.append(line);
          }
        }
        for(const rel of ['is-a','part-of'] as const){
          const indirect=graph.ancestors(n['@id'],rel).filter(x=>!n[rel]?.includes(x['@id']));
          if(indirect.length)detail.append(tr('间接关系','Indirect')+' · '+rel+' · '+indirect.map(label).join(' / '));
        }
      }
      function search(){
        const needle=field.value.trim().toLowerCase();
        const hits=[...graph.nodes.values()].filter(n=>n.label&&[n.label,n.zh,n.code,n.trait]
          .some(value=>value?.toLowerCase().includes(needle)));
        const exact=(n:Concept)=>Number([n.label,n.zh,n.code,n.trait].some(v=>v?.toLowerCase()===needle));
        hits.sort((a,b)=>exact(b)-exact(a));
        results.replaceChildren(...hits.slice(0,12).map(n=>button(label(n)+' · '+(n.code??n['@type']),()=>select(n))));
        if(hits.length)select(hits[0]);else detail.replaceChildren(tr('未找到术语','No matches'));
      }
      field.oninput=search;search();
    }catch{loaded=false;detail.textContent=tr('本体暂不可用。重新展开以重试。','Graph unavailable. Reopen to retry.');}
  };
  return panel;
}
