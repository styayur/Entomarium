import type { Dataset } from './types';
import type { Bank } from '../views/practice';
import type { Task } from './session';
import { t } from './i18n';
import { tr, shuffled } from './session';

// Only issue a task for a marked training image. Withhold the entire
// observation if any other view is reserved by either exercise system.
export function evidenceTasks(ds:Dataset,bank:Bank,advanced:boolean,add:(q:Task)=>void){
  const photos=new Map(ds.media.map(m=>[m.media_id,m]));
  const withheld=new Set(bank.items.filter(q=>q.split==='test').flatMap(q=>q.observationIds));
  for(const item of ds.quizzes.filter(q=>q.split==='test')){
    for(const id of item.media_ids){
      const m=photos.get(id);
      if(m)withheld.add(m.source_record_id);
    }
  }
  const marked=new Set(bank.items.filter(q=>q.split==='train'&&q.mode==='discovery').map(q=>q.spot));
  const terms=new Map(ds.atlas.traits.map(r=>[r.id,r]));
  const answers:[string,string][]=[
    ['visible',tr('标注位置有直接图像依据','Supported by the marked structure')],
    ['unresolved',tr('视角不足，仍然未知','Cannot tell from this view')],
    ['overreach',tr('超出了单张照片的证据范围','Beyond the evidence of one photograph')],
  ];
  for(const h of ds.atlas.hotspots){
    const m=photos.get(h.media_id),term=terms.get(h.trait_id);
    if(!term||!m||!marked.has(h.id)||withheld.has(m.source_record_id)||!m.species||
      h.full_sha256!==m.files.full_sha256||h.verification!=='visual-checked')continue;
    const name=t(term.name);
    const statements=[
      {answer:'visible',prompt:tr('这张图的标注区域显示了“'+name+'”。','The marked region shows '+name+'.')},
      {answer:'unresolved',prompt:tr('假如这一结构被完全遮住，只看遮挡处能否判断它是否存在？',
        'Suppose this region were completely covered. Could you determine whether the structure was present from that region alone?')},
      {answer:'overreach',prompt:tr('只凭这处“'+name+'”，就能排除所有近似种并确定物种。',
        'This example of '+name+' alone rules out all similar species and establishes a species identification.')},
    ];
    const choice=Number(m.source_photo_id)%3;
    const item=statements[(choice+(advanced?1:0))%3];
    const prompt=tr('判读证据。','Evaluate the evidence. ')+item.prompt;
    const detail=tr('图中核过的结构为“'+name+'”。遮挡会使判断未知，单个标注不支持种级定论。',
      'The verified mark identifies '+name+'. Occlusion leaves the character unknown. One mark cannot establish the species.');
    add({id:'evidence.'+h.id+'.'+item.answer,mode:'evidence',trait:h.trait_id,order:m.order,
      taxa:[m.taxon_id],spot:h.id,split:'train',observationIds:[m.source_record_id],mediaIds:[m.media_id],
      prompt,answer:item.answer,options:shuffled(answers),detail:detail+' '+t(term.limit),
      refs:term.sources.map(id=>ds.atlas.sources[id])});
  }
}
