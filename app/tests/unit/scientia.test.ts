import {expect,it} from 'vitest';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {compileKey,identify,fuse,stageRelation} from '../../src/core/scientia';
import {photoType} from '../../src/core/photo';
import {applicable,compareStates,indexGraph} from '../../src/core/ontology';
import {describe,dimensions,similarity} from '../../src/core/vision';
const read=(path:string)=>JSON.parse(readFileSync(path,'utf8'));
const key=compileKey(read('public/data/atlas.json'),read('public/data/morphology.json'));
const adult=(...features:string[])=>identify(key,'adult',features.map(feature=>({feature})));
it('resolves declared stages without inferring adulthood from missing annotations',()=>{
  expect(stageRelation('adult','teneral')).toBe('match');
  expect(stageRelation('adult','subimago')).toBe('conflict');
  expect(stageRelation('immature','adult')).toBe('conflict');
  expect(stageRelation('larva','immature')).toBe('unknown');
  expect(stageRelation('adult',null)).toBe('unknown');
  expect(adult('antenna:long','taper','terminal').decision).toBeNull();
  expect(adult('antenna:long','taper','threeEqual').decision).toBe('Zygentoma');
  expect(adult('antenna:long','taper','threeEqual','pairs:two').decision).toBeNull();
  expect(adult('neck:long','wing:membrane','veins:net').decision).toBeNull();
  expect(identify(key,'adult',[{feature:'wing',quality:'hidden'}]).next?.axis).not.toBe('wing');
});
it('rejects excessive declared dimensions before decode',()=>{
  const frame=Uint8Array.from(readFileSync('public/assets/thumbs/med_777984524.webp'));
  expect(photoType(frame.buffer)).toBe('image/webp');
  expect(()=>photoType(new ArrayBuffer(2))).toThrow();
  const png=new DataView(new ArrayBuffer(45));
  png.setUint32(0,0x89504e47);png.setUint32(4,0x0d0a1a0a);png.setUint32(8,13);
  png.setUint32(12,0x49484452);png.setUint32(33,0);png.setUint32(37,0x49444154);
  png.setUint32(16,6000);png.setUint32(20,6000);
  expect(()=>photoType(png.buffer)).toThrow('Image dimensions');
});

it('binds graph endpoints and traverses composition separately from location and type',()=>{
  const graph=indexGraph(read('../data/morphology/knowledge.json')['@graph']);
  expect(graph.ancestors('ent:trait/pronotum','part-of').map(n=>n.trait)).toEqual(['prothorax','thorax']);
  expect(graph.ancestors('ent:trait/antenna','part-of')).toEqual([]);
  expect(graph.ancestors('ent:trait/elytra','is-a')[0].trait).toBe('forewing');
  expect(graph.reverse.get('ent:trait/elytra')?.get('depicts')?.length).toBeGreaterThan(0);
  expect(()=>indexGraph([{'@id':'A','@type':'test','part-of':['B']}])).toThrow();
});
it('keeps absent, uncertain, conflict, sex and scope distinct',()=>{
  expect(compareStates({kind:'unknown'},{kind:'absent'})).toBe('unknown');
  expect(compareStates({kind:'absent'},{kind:'observed',values:[true]})).toBe('conflicting');
  expect(compareStates({kind:'not-applicable'},{kind:'absent'})).toBe('not-applicable');
  expect(compareStates({kind:'variable',values:['a','b']},{kind:'observed',values:['a']})).toBe('possible');
  expect(compareStates({kind:'range',min:2,max:4,unit:'mm'},{kind:'range',min:3,max:5,unit:'mm'})).toBe('possible');
  expect(compareStates({kind:'range',min:2,max:4,unit:'cm'},{kind:'range',min:3,max:5,unit:'mm'})).toBe('unknown');
  expect(applicable({taxon:'A',exceptions:['B']},{stage:'adult',lineage:['A','B']})).toBe(false);
  expect(identify(key,'adult',[{feature:'fan'}],'female').supported).toEqual([]);
});
it('separates stage hypotheses, requires diagnostic conjunctions and abstains on contradictory facts',()=>{
  expect(identify(key,'unknown',[{feature:'wing:covers'}]).supported[0].stage).toBe('adult');
  for(const s of ['unknown','larva','egg','nymph','pupa'] as const){
    const result=identify(key,s,[{feature:'wing:covers'},{feature:'mouth:chew'}]);
    expect(result.decision).toBeNull();
    if(s!=='unknown')expect(result.supported).toEqual([]);
  }
  expect(identify(key,'nymph',[{feature:'gills'}]).supported[0].order).toBe('Ephemeroptera');
  expect(adult('eyes:large','antenna:short').decision).toBeNull();
  expect(adult('wing:covers','mouth:chew').decision).toBe('Coleopt