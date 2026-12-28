import {expect,it} from 'vitest';
import {compareFamilies,profiles,terms,information} from '../../src/core/families';
import {compileKey,identify,fuse} from '../../src/core/scientia';
import {readFileSync} from 'node:fs';
const load=(name:string)=>JSON.parse(readFileSync('public/data/'+name+'.json','utf8'));
const key=compileKey(load('atlas'),load('morphology'));

it('binds every adult form to a unique source and explicit labels',()=>{
  expect(new Set(profiles.map(r=>r.family)).size).toBe(profiles.length);
  for(const p of profiles){
    expect(p.url).toMatch(/^https:\/\/genent\.cals\.ncsu\.edu\//);
    expect(p.sectionSHA256).toMatch(/^[0-9a-f]{64}$/);
    expect(p.checks.length).toBeGreaterThanOrEqual(2);
    for(const f of p.checks)expect(terms.get(f)??key.labels.get(f)).toHaveLength(2);
  }
});
it('uses strictly bounded ratios and interval counts without treating overlap as confirmation',()=>{
  const find=(min:number,max:number)=>compareFamilies('adult','Hemiptera',[],new Map(),{
    ratio:{min,max},segments:{min:4,max:5}}).rows.find(r=>r.family==='Alydidae')!;
  expect(find(1,1.9).matches).toEqual(['pronotumRatio']);
  expect(find(1,2).uncertain).toEqual(['a4','pronotumRatio']);
  expect(find(2,2).different).toEqual(['pronotumRatio']);
  expect(compareFamilies('adult',null,[],new Map(),{segments:{min:2.3,max:4}}).invalid).toBe(true);
});
it('keeps an unobserved alternative alive, flags contradictory and uncertain character states',()=>{
  const r=compareFamilies('adult','Orthoptera',['Gryllidae'],new Map([['tarsi3','confirmed'],['foreleg_tympanum','hidden']]));
  expect(r.rows.find(p=>p.family==='Gryllidae')).toMatchObject({complete:false,proposed:true,matches:['tarsi3']});
  expect(r.rows.find(p=>p.family==='Tettigoniidae')?.different).toContain('fourTarsi');
  expect(r.rows.length).toBe(profiles.length);
  expect(compareFamilies('adult',null,[],new Map([['ocelli','confirmed'],['noOcelli','confirmed']])).conflict).toBe(true);
  expect(compareFamilies('larva',null,[],new Map()).next).toBeUndefined();
});
it('discounts unrecorded states and uses only verified traits in proofs',()=>{
  expect(information(['a','b',undefined,undefined])).toBe(.5);
  expect(information([undefined,'x','x'])).toBe(0);
  const q=identify(key,'adult',[{feature:'wing:covers'},{feature:'mouth:chew'}]);
  expect(q.proof[0].evidence.map(c=>c.feature)).toEqual(['wing:covers','mouth:chew']);
  expect(identify(key,'adult',[{feature:'wing:covers'},{feature:'mouth:chew',quality:'uncertain'}]).proof).toEqual([]);
  const media=load('media');
  const incompatible=media.find((m:{order:string})=>m.order!=='Coleoptera');
  const compatible=media.find((m:{order:string})=>m.order==='Coleoptera');
  const rows=fuse(q,[{media:incompatible,similarity:1},{media:compatible,similarity:-1}]);
  expect(rows[0].media).toBe(compatible);
  expect(rows[1].conflict).toBe(true);
});
it('requires confirmed independent structures for alternative adult paths',()=>{
  const test=(...features:string[])=>identify(key,'adult',features.map(feature=>({feature})));
  expect(test('haltere','wing:membrane').decision).toBe('Diptera');
  expect(test('pairs:one','mouth:sponge').decision).toBe('Diptera');
  expect(test('coupling:hooks','body:waist').decision).toBe('Hymenoptera');
  expect(test('mouth:pierce','covers:cross','scutellum:triangle').decision).toBe('Hemiptera');
  expect(test('nodus','broad_base').decision).toBe('Odonata');
  expect(test('nodus','broad_base','pairs:one').decision).toBeNull();
  expect(test('mouth:pierce','covers:cross').decision).toBeNull();
});
