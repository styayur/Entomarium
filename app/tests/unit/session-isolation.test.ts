import { readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
import { buildSession, type Settings } from '../../src/core/session';
import type { Dataset } from '../../src/core/types';
import type { Bank } from '../../src/views/practice';

const fixture=(key:string)=>JSON.parse(readFileSync('public/data/'+key+'.json','utf8'));
vi.mock('../../src/core/learning',()=>({
  getProgress:()=>({quizAnswers:{}}),learningSummary:()=>({byTrait:{}}),isUnseen:()=>true,
}));
it('custom practice never uses a reserved observation even when requesting unseen images',()=>{
  const ds={media:fixture('media'),quizzes:fixture('quizzes'),atlas:fixture('atlas'),
    taxonomy:fixture('taxonomy')} as Dataset;
  const bank:Bank=fixture('practice'), eco=fixture('ecology');
  const photos=new Map(ds.media.map(m=>[m.media_id,m.source_record_id]));
  const held=new Set(bank.items.filter(q=>q.split==='test').flatMap(q=>q.observationIds));
  for(const q of ds.quizzes.filter(q=>q.split==='test'))for(const id of q.media_ids)held.add(photos.get(id)!);
  expect(held.size).toBeGreaterThan(5);
  for(const topic of ['identify','morphology','evidence']){
    for(const unseen of [true,false]){
      const config:Settings={topic,level:'basic',count:5000,rank:'order',format:'choice',review:'all',unseen,
        form:'',stage:'',hypothesis:'Palaeoptera',branch:'',
        taxa:ds.taxonomy.nodes.filter(n=>n.rank==='species').map(n=>n.id)};
      const items=buildSession(ds,bank,eco.supplement,config,eco.ontogeny);
      expect(items.length).toBeGreaterThan(0);
      expect(items.every(q=>q.split==='train'&&q.observationIds.every(id=>!held.has(id)))).toBe(true);
    }
  }
});
