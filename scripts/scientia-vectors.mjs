// Publish only pooled query descriptors, never cropped or original private frames.
import {execFileSync} from 'node:child_process';
import {writeFileSync,readFileSync} from 'node:fs';
import {describe,side} from '../app/src/core/vision.ts';
import {strict as assert} from 'node:assert';
const queries=JSON.parse(readFileSync('data/review/scientia-sample.json')).cases;
const raw=execFileSync(process.env.PYTHON||'python',['-m','pipeline.scientia_queries'],{maxBuffer:4000000});
const stride=side*side*3;
assert.equal(raw.length,queries.length*stride);
const descriptors=queries.map((q,i)=>{
  const v=describe(raw.subarray(i*stride,(i+1)*stride));
  return {case:q.case,thumb:q.thumb,vector:v?Buffer.from(v).toString('base64'):null};
});
const path='data/review/scientia-vectors.json';
const text=JSON.stringify(descriptors,null,2)+'\n';
if(process.argv.includes('--export'))writeFileSync(path,text,{flag:'wx'});
else assert.equal(readFileSync(path,'utf8').replaceAll('\r\n','\n'),text);
console.log(descriptors.length+' query descriptors verified');
