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
it('distinguishes forewing clubs from posterior halteres and requires the male scope',()=>{
  const male=(...features:string[])=>identify(key,'adult',features.map(feature=>({feature})),'male');
  expect(male('fan','branch').decision).toBe('Strepsiptera');
  expect(adult('fan','branch').decision).toBeNull();
  expect(male('fan','branch','pairs:two').decision).toBeNull();
  expect(male('fan','branch','haltere').decision).toBeNull();
  expect(adult('haltere','mouth:sponge').decision).toBe('Diptera');
  expect(adult('haltere','pairs:one').decision).toBeNull();
});
it('keeps head shape, eye size and different aspects of venation independent',()=>{
  expect(adult('eyes:large','eyes:triangle','veins:net','veins:costal').conflicts).toEqual([]);
  expect(adult('pairs:one','pairs:two').conflicts).toEqual(['pairs']);
  const shared=adult('antenna:long','veins:costal').supported.find(s=>s.order==='Zygentoma');
  expect(shared?.tensions.map(r=>r.feature)).toContain('taper');
  const inspect=adult('pairs:one','wing:membrane').followUp;
  expect(inspect.some(f=>f.missing.some(m=>m.feature==='spurious_vein'&&m.cost>1))).toBe(true);
  expect(identify(key,'adult',[{feature:'pairs:one'},{feature:'wing:membrane'},
    {feature:'spurious_vein',quality:'hidden'}]).followUp.some(f=>f.family==='Syrphidae')).toBe(false);
});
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
  expect(adult('pairs:one','wing:membrane','coupling:hooks').decision).toBeNull();
  expect(adult('pairs:one','wing:membrane','broad_base').decision).toBeNull();
  expect(adult('hindleg:jump','wing:leather','foreleg_tympanum').family).toBeNull();
  expect(adult('hindleg:jump','wing:leather','abdominal_tympanum','fourTarsi').family).toBeNull();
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
  expect(adult('wing:covers','mouth:chew').decision).toBe('Coleoptera');
  expect(adult('wing:covers','mouth:chew','wing:membrane').decision).toBeNull();
  expect(adult('wing:covers','wing:covers').decision).toBeNull();
  expect(adult('wing:membrane').excluded).toEqual([]);
  expect(adult('wing:membrane','pairs:one','spurious_vein').family).toBe('Syrphidae');
  expect(adult('body:waist','elbow','petiole').family).toBe('Formicidae');
  expect(adult('wing:covers').next?.axis).toBe('mouth');
});
it('does not promote a photograph, background or locality into an identification',()=>{
  const m=read('public/data/media.json')[0],r=adult();
  const candidate={media:m,similarity:1};
  const hits=fuse(r,[candidate,candidate],new Set([m.taxon_id]));
  expect(hits).toHaveLength(1);
  expect(hits[0].documented).toBe(true);
  expect(r.decision).toBeNull();
  expect(fuse(adult('wing:covers','mouth:chew'),[candidate])[0].conflict).toBe(true);
});
it('checks the immutable search index, vector bounds and low contrast refusal',()=>{
  const data=readFileSync('public/visual.bin'),meta=read('../data/morphology/visual-index.json');
  expect(data.length).toBe(dimensions*meta.keys.length);
  expect(new Set(meta.keys).size).toBe(meta.keys.length);
  expect(createHash('sha256').update(data).digest('hex')).toBe(meta.sha256);
  expect(describe(new Uint8Array(64*64*3))).toBeNull();
  const v=data.subarray(0,dimensions);
  expect(similarity(v,v)).toBeCloseTo(1);
  expect(()=>similarity(v,new Uint8Array(2))).toThrow();
});
