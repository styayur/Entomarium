import {describe,side} from '../app/src/core/vision.ts';
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const [raw,ids,output]=process.argv.slice(2);
const labels=JSON.parse(readFileSync(ids));
const bytes=readFileSync(raw);
const width=side*side*3;
if(bytes.length!==labels.length*width)throw Error('Missing visual samples');
const vectors=[],keys=[];
for(const [i,id] of labels.entries()){
  const v=describe(bytes.subarray(i*width,(i+1)*width));
  if(v){vectors.push(v);keys.push(id);}
}
const index=Buffer.concat(vectors);
writeFileSync(output,index);
writeFileSync('data/morphology/visual-index.json',JSON.stringify({
  schema:1,method:'rgb64-hog128-v1',sha256:createHash('sha256').update(index).digest('hex'),keys
})+'\n');
console.log({indexed:keys.length,excluded:labels.length-keys.length,bytes:index.length});
