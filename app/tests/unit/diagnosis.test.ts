import { expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { buildMatrix, diagnose, type Judgment } from '../../src/core/diagnosis';
const source=(name:string)=>JSON.parse(readFileSync('public/data/'+name+'.json','utf8'));
const forms=buildMatrix(source('atlas'),source('morphology'));
const fact=(axis:string,value:string):Judgment=>({axis,value,evidence:'observed'});
const adult=fact('stage','adult');

it('suggests documented contrasts between supported forms before broad coverage',()=>{
  const inputs=[adult,fact('surface','scales'),fact('mouth','sponge')];
  const result=diagnose(forms,inputs);
  expect(result.next).toMatchObject({axis:'pairs',splitPairs:1});
  expect(result.next?.contrast.map(c=>c.order).sort()).toEqual(['Diptera','Lepidoptera']);
  expect(result.next?.contrast.every(c=>c.cell.claim.sources.length)).toBe(true);
  expect(diagnose(forms,[...inputs,{...fact('pairs','?'),evidence:'unknown'}]).next?.axis).not.toBe('pairs');
  expect(diagnose(forms,[...inputs,fact('pairs','one')]).next?.contrast).toEqual([]);
  expect(diagnose(forms,[adult,fact('wing','half'),fact('wing','covers')]).next).toBeUndefined();
});

it('connects larval structures only to scoped literature and never eliminates adult forms',()=>{
  const clue=fact('prolegs','present');
  const result=diagnose(forms,[fact('stage','immature'),clue,fact('wing','half')]);
  expect(result.reading.map(c=>c.claim.order)).toEqual(['Lepidoptera']);
  expect(result.retained).toHaveLength(12);
  expect(result.supported).toHaveLength(0);
  expect(result.tentative).toBeNull();
  for(const trail of [[clue],[adult,clue],[fact('stage','immature'),{...clue,evidence:'unknown' as const}]]){
    expect(diagnose(forms,trail).reading).toEqual([]);
  }
});

it('binds reviewed statements, distinguishes representative forms and preserves unknowns',()=>{
  expect(forms.length).toBe(12);
  const wing=fact('wing','covers');
  const result=diagnose(forms,[wing,adult]);
  expect(result.supported.map(c=>c.order)).toEqual(['Coleoptera']);
  expect(result.tentative).toBeNull();
  expect(result.retained.map(c=>c.order)).toContain('Hemiptera');
  expect(result.retained.map(c=>c.order)).not.toContain('Orthoptera');
  expect(result.candidates.find(c=>c.order==='Orthoptera')!.conflicts[0].claim.sources.length).toBeGreaterThan(0);
  expect(diagnose(forms,[adult,wing])).toEqual(result);
  expect(result.next?.known).toBeGreaterThan(1);
  const combination=diagnose(forms,[adult,wing,fact('mouth','chew')]);
  // Chewing alone is shared. Rigid covers conflict with the cited membranous
  // forewings of both the odonate and winged hymenopteran reference forms.
  expect(diagnose(forms,[adult,fact('mouth','chew')]).tentative).toBeNull();
  for(const order of ['Hymenoptera','Odonata']){
    expect(combination.candidates.find(c=>c.order===order)?.conflicts.map(c=>c.value)).toContain('membrane');
  }
  expect(combination.tentative).toBe('Coleoptera');
  expect(diagnose(forms,[adult]).retained.length).toBe(12);
});
it('does not apply adult comparisons to missing, disputed, mixed or invalid evidence',()=>{
  const leg=fact('hindleg','jump');
  for(const trial of [[leg],[leg,fact('stage','immature')],[adult,fact('wing','other')],
    [adult,fact('prolegs','present'),fact('eyes','triangle'),fact('foreleg','grasp')],
    [adult,fact('wing','covers'),fact('wing','membrane')],[adult,fact('__proto__','x')]]){
    const result=diagnose(forms,trial);
    expect(result.applicable).toBe(false);
    expect(result.retained).toHaveLength(12);
    expect(result.supported).toHaveLength(0);
  }
  for(const evidence of ['unknown','disputed','inapplicable'] as const){
    expect(diagnose(forms,[adult,{...leg,evidence}]).supported).toHaveLength(0);
  }
  expect(diagnose(forms,[adult,fact('habit','predator')]).supported).toHaveLength(0);
});
it('keeps membrane-winged alternatives and ranks positive structural evidence only',()=>{
  const result=diagnose(forms,[adult,fact('wing','membrane'),fact('coupling','hooks')]);
  expect(result.ranked[0]).toEqual({order:'Hymenoptera',axes:2});
  expect(result.ranked.map(c=>c.order)).toContain('Diptera');
  expect(result.tentative).toBeNull();
});
it('requires the stated reference for every character',()=>{
  const morphology=source('morphology');
  morphology.claims=morphology.claims.slice(1);
  expect(()=>buildMatrix(source('atlas'),morphology)).toThrow('Unbound character');
});
