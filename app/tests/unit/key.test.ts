import { expect, it } from 'vitest';
import { candidates, type Answer } from '../../src/core/key';
import atlas from '../../public/data/atlas.json';

it('retains all unresolved alternatives and never defaults to a final order', ()=>{
  for (const a of ['unknown','hidden'] as Answer[]) {
    const result=candidates(atlas.key,atlas.key.map(()=>a));
    expect(result.unresolved).toEqual(atlas.key.map(k=>k.order));
    expect(result.supported).toEqual([]);
  }
  expect(candidates(atlas.key,atlas.key.map(()=>'no'))).toEqual({supported:[],unresolved:[],complete:true});
});
it('every order is reachable, conflicts stay visible and malformed paths fail', ()=>{
  for (const k of atlas.key) {
    const result=candidates(atlas.key,atlas.key.map(n=>n===k?'yes':'no'));
    expect(result.supported).toEqual([k.order]);
    expect(result.unresolved).toHaveLength(0);
  }
  expect(candidates(atlas.key,['yes','yes']).supported).toHaveLength(2);
  expect(()=>candidates([...atlas.key,atlas.key[0]],[])).toThrow();
  expect(()=>candidates([],['hidden'])).toThrow();
});
