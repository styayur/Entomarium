import type { Decision, Media } from './types';

export function adultKeyApplicable(media: Media) {
  return media.adult_key === true && (!media.life_stage || ['adult','teneral'].includes(media.life_stage));
}

export type Answer = 'yes' | 'no' | 'unknown' | 'hidden';

// The negative branch tests the next adult form. A yes is evidence for
// a candidate. Continuing checks the remaining forms for conflicts.
export function candidates(key: Decision[], trail: Answer[]) {
  if (trail.length > key.length || new Set(key.map(d => d.order)).size !== key.length)
    throw new Error('Inconsistent key');
  const supported: string[] = [], unresolved: string[] = [];
  key.forEach((d, i) => {
    if (trail[i] === 'yes') supported.push(d.order);
    else if (trail[i] !== 'no') unresolved.push(d.order);
  });
  return { supported, unresolved, complete: key.length === trail.length };
}
