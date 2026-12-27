import { getDataset } from '../core/store';
import { t } from '../core/i18n';
import type { TeachingClaim } from '../core/types';

const tr=(zh:string,en:string)=>t({'zh-CN':zh,en});

// Provenance belongs to the statement, even where a neighbouring photograph
// happens to show the same structure.
export function citation(matches:(claim:TeachingClaim)=>boolean) {
  const claim=getDataset().morphology.claims.find(matches);
  if(!claim)throw Error('Missing statement evidence');
  const fold=document.createElement('details');
  fold.className='claim-evidence';
  const title=document.createElement('summary');
  title.textContent=tr('教学资料与适用范围','Teaching sources and scope');
  const note=document.createElement('p');
  note.textContent=t(claim.scope)+' '+tr('仅供比较，照片中可能看不到这些特征。',
    'For comparison. These traits may be hidden in the photograph.');
  fold.append(title,note);
  for(const source of claim.sources){
    const a=document.createElement('a');
    a.href=source.url;
    a.rel='noopener noreferrer';
    a.target='_blank';
    a.textContent=source.title+' · '+source.section+' ↗';
    fold.append(a);
  }
  const id=document.createElement('small');
  id.textContent=[claim.id,claim.status,claim.confidence].join(' · ');
  fold.append(id);
  return fold;
}
